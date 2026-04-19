/**
 * ResolveAddressLambda — Step Functions task handler
 *
 * Input:  { address: "<raw string>" }
 * Output: { valid, formatted_address, lat, lng, zip_code, city, state, neighborhood, place_id }
 *
 * Required env vars:
 *   ADDRESS_AGENT_ID
 *   ADDRESS_AGENT_ALIAS_ID
 */

import {
  BedrockAgentRuntimeClient,
  InvokeAgentCommand,
} from "@aws-sdk/client-bedrock-agent-runtime";
import { randomUUID } from "crypto";

const client = new BedrockAgentRuntimeClient({ region: "us-west-2" });

export const handler = async (event) => {
  const rawAddress = event.address;
  if (!rawAddress) throw new Error("Missing required field: address");

  const agentId = process.env.ADDRESS_AGENT_ID;
  const agentAliasId = process.env.ADDRESS_AGENT_ALIAS_ID;
  if (!agentId || !agentAliasId) {
    throw new Error("ADDRESS_AGENT_ID and ADDRESS_AGENT_ALIAS_ID must be set.");
  }

  const command = new InvokeAgentCommand({
    agentId,
    agentAliasId,
    sessionId: randomUUID(),
    inputText: rawAddress,
  });

  const response = await client.send(command);
  const rawText = await collectStream(response.completion);
  const result = extractJson(rawText, rawAddress);

  if (!result.valid) {
    throw new Error(`Address resolution failed: ${result.error}`);
  }

  return result;
};

async function collectStream(stream) {
  let text = "";
  for await (const event of stream) {
    if (event.chunk?.bytes) {
      text += Buffer.from(event.chunk.bytes).toString("utf8");
    }
  }
  return text;
}

function extractJson(text, originalInput) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    return { valid: false, error: `Agent returned no JSON. Raw: ${text.slice(0, 200)}` };
  }
  try {
    return JSON.parse(match[0]);
  } catch {
    return { valid: false, error: `JSON parse failed for "${originalInput}"` };
  }
}
