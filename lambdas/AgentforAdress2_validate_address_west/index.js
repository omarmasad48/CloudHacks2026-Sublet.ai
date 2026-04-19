/**
 * Address Intelligence Agent — Lambda Tools
 * Tools: validate_and_enrich_address, find_nearby_places
 *
 * Bedrock passes the action group event; we extract parameters,
 * call Google Maps APIs, and return structured JSON.
 */

import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";

const secretsClient = new SecretsManagerClient({});
const SECRET_NAME = "greenlens/google-maps-key";

// Cache the API key in the Lambda execution context so we only hit
// Secrets Manager once per cold start.
let cachedApiKey = null;

async function getApiKey() {
  if (cachedApiKey) return cachedApiKey;

  const cmd = new GetSecretValueCommand({ SecretId: SECRET_NAME });
  const response = await secretsClient.send(cmd);

  // The secret can be stored as a plain string or as JSON {"api_key":"..."}
  const raw = response.SecretString;
  try {
    const parsed = JSON.parse(raw);
    cachedApiKey = parsed.api_key ?? parsed.GOOGLE_MAPS_API_KEY ?? raw;
  } catch {
    cachedApiKey = raw.trim();
  }

  return cachedApiKey;
}

/**
 * Geocode a raw address via the Google Maps Geocoding API.
 * Returns the structured JSON the agent pipeline expects.
 */
async function validateAndEnrichAddress(rawAddress) {
  const apiKey = await getApiKey();

  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", rawAddress);
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Geocoding API HTTP error: ${res.status}`);
  }

  const data = await res.json();

  if (data.status === "ZERO_RESULTS" || !data.results?.length) {
    return { valid: false, error: "Address not found" };
  }

  if (data.status !== "OK") {
    // e.g. REQUEST_DENIED, OVER_DAILY_LIMIT, INVALID_REQUEST
    return { valid: false, error: `Geocoding error: ${data.status}` };
  }

  const result = data.results[0];
  const components = result.address_components;

  // Helper: pull a specific type out of address_components
  const get = (type, useShort = false) => {
    const c = components.find((x) => x.types.includes(type));
    return c ? (useShort ? c.short_name : c.long_name) : null;
  };

  // Neighborhood — try several component types in priority order
  const neighborhood =
    get("neighborhood") ??
    get("sublocality_level_1") ??
    get("sublocality") ??
    null;

  return {
    valid: true,
    formatted_address: result.formatted_address,
    lat: result.geometry.location.lat,
    lng: result.geometry.location.lng,
    zip_code: get("postal_code") ?? null,
    city:
      get("locality") ??
      get("administrative_area_level_2") ??
      null,
    state: get("administrative_area_level_1", true) ?? null, // short = "CA"
    neighborhood,
    place_id: result.place_id,
  };
}

/**
 * Find nearby places via Google Maps Places Nearby Search API.
 * lat/lng come from a prior validate_and_enrich_address call.
 */
async function findNearbyPlaces(lat, lng, radius = 500, type = null) {
  const apiKey = await getApiKey();

  const url = new URL("https://maps.googleapis.com/maps/api/place/nearbysearch/json");
  url.searchParams.set("location", `${lat},${lng}`);
  url.searchParams.set("radius", String(radius));
  url.searchParams.set("key", apiKey);
  if (type) url.searchParams.set("type", type);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Places API HTTP error: ${res.status}`);

  const data = await res.json();

  if (data.status === "ZERO_RESULTS") return { places: [] };

  if (data.status !== "OK") {
    return { error: `Places API error: ${data.status}`, places: [] };
  }

  const places = data.results.slice(0, 10).map((p) => ({
    name: p.name,
    type: p.types?.[0] ?? null,
    rating: p.rating ?? null,
    vicinity: p.vicinity,
    place_id: p.place_id,
    open_now: p.opening_hours?.open_now ?? null,
  }));

  return { places };
}

// ─── Bedrock Action Group handler ────────────────────────────────────────────

export const handler = async (event) => {
  console.log("Event:", JSON.stringify(event, null, 2));

  const actionGroup = event.actionGroup;
  const functionName = event.function;
  const parameters = event.parameters ?? [];

  const param = (name) => parameters.find((p) => p.name === name)?.value ?? null;

  try {
    if (functionName === "validate_and_enrich_address") {
      const rawAddress = param("raw_address");
      if (!rawAddress) {
        return buildResponse(actionGroup, functionName, {
          valid: false,
          error: "Missing required parameter: raw_address",
        });
      }
      const result = await validateAndEnrichAddress(rawAddress);
      return buildResponse(actionGroup, functionName, result);

    } else if (functionName === "find_nearby_places") {
      const lat = parseFloat(param("lat"));
      const lng = parseFloat(param("lng"));
      if (isNaN(lat) || isNaN(lng)) {
        return buildResponse(actionGroup, functionName, {
          error: "Missing required parameters: lat and lng",
          places: [],
        });
      }
      const radius = parseInt(param("radius") ?? "500", 10);
      const type = param("type");
      const result = await findNearbyPlaces(lat, lng, radius, type);
      return buildResponse(actionGroup, functionName, result);

    } else if (functionName === "agent_near_search") {
      const address = param("raw_address");
      if (!address) {
        return buildResponse(actionGroup, functionName, {
          error: "Missing required parameter: address",
        });
      }
    
      const { LambdaClient, InvokeCommand } = await import("@aws-sdk/client-lambda");
      const lambdaClient = new LambdaClient({});
      
      const response = await lambdaClient.send(new InvokeCommand({
        FunctionName: "agent-near-search",
        Payload: JSON.stringify({ raw_address: address }),
      }));
    
      const result = JSON.parse(Buffer.from(response.Payload).toString());
      return buildResponse(actionGroup, functionName, result);    

    }
    else {
      return buildResponse(actionGroup, functionName, {
        error: `Unknown function: ${functionName}`,
      });
    }
  } catch (err) {
    console.error(`Error in ${functionName}:`, err);
    return buildResponse(actionGroup, functionName, {
      error: `Internal error: ${err.message}`,
    });
  }
};

/**
 * Formats the response in the shape Bedrock Action Groups expect.
 * https://docs.aws.amazon.com/bedrock/latest/userguide/agents-lambda.html
 */
function buildResponse(actionGroup, functionName, body) {
  return {
    messageVersion: "1.0",
    response: {
      actionGroup,
      function: functionName,
      functionResponse: {
        responseBody: {
          TEXT: {
            body: JSON.stringify(body),
          },
        },
      },
    },
  };
}
