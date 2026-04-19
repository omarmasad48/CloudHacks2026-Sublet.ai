import json
import os
import logging
import boto3
from botocore.exceptions import ClientError

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

s3 = boto3.client("s3")
agent_runtime = boto3.client(
    "bedrock-agent-runtime",
    region_name=os.environ.get("AWS_REGION", "us-east-1"),
)

BUCKET = os.environ["S3_BUCKET"]
AGENT_ID = os.environ["BEDROCK_AGENT_ID"]
AGENT_ALIAS_ID = os.environ["BEDROCK_AGENT_ALIAS_ID"]


def lambda_handler(event, context):
    job_id = event["jobId"]
    address = event["address"]
    sublease_start = event["subleaseStart"]
    sublease_end = event["subleaseEnd"]
    monthly_price = event.get("monthlyPrice")

    logger.info("Starting listing generation for jobId=%s", job_id)

    property_profile = _read_s3_json(job_id, "property-profile.json")
    uci_context = _read_s3_json(job_id, "uci-context.json")

    listings = _generate_listings(
        job_id, address, sublease_start, sublease_end,
        monthly_price, property_profile, uci_context,
    )

    _write_s3_json(job_id, "listings.json", listings)
    logger.info("Listings saved for jobId=%s", job_id)

    return {"jobId": job_id, "listings": listings}


def _generate_listings(job_id, address, sublease_start, sublease_end,
                       monthly_price, property_profile, uci_context):
    if monthly_price:
        price_display = f"${monthly_price:,}/mo"
    else:
        suggested = uci_context["pricing"]["suggestedPrice"]
        price_display = f"${suggested:,}/mo"

    input_text = f"""Generate three sublease listings using the data below.
Return a JSON object with keys: "reddit", "zillow", "findmyplace".

ADDRESS: {address}
SUBLEASE PERIOD: {sublease_start} to {sublease_end}
MONTHLY RENT: {price_display}

PROPERTY PROFILE:
{json.dumps(property_profile, indent=2)}

UCI CONTEXT:
{json.dumps(uci_context, indent=2)}"""

    response = agent_runtime.invoke_agent(
        agentId=AGENT_ID,
        agentAliasId=AGENT_ALIAS_ID,
        sessionId=job_id,
        inputText=input_text,
    )

    raw = ""
    for chunk_event in response["completion"]:
        if "chunk" in chunk_event:
            raw += chunk_event["chunk"]["bytes"].decode("utf-8")

    raw = raw.strip()
    logger.info("Agent raw response: %s", raw[:200])

    try:
        listings = json.loads(raw)
    except json.JSONDecodeError as e:
        logger.error("Agent returned non-JSON: %s", raw)
        raise ValueError(f"Agent returned malformed JSON: {e}") from e

    _validate_listings(listings)
    return listings


def _validate_listings(listings):
    required = {"reddit", "zillow", "findmyplace"}
    missing = required - set(listings.keys())
    if missing:
        raise ValueError(f"Agent response missing platform keys: {missing}")
    for platform, text in listings.items():
        if not isinstance(text, str) or not text.strip():
            raise ValueError(f"Empty or non-string listing for platform: {platform}")


def _read_s3_json(job_id, filename):
    key = f"{job_id}/{filename}"
    try:
        obj = s3.get_object(Bucket=BUCKET, Key=key)
        return json.loads(obj["Body"].read())
    except ClientError as e:
        if e.response["Error"]["Code"] == "NoSuchKey":
            raise FileNotFoundError(
                f"Upstream artifact not found: s3://{BUCKET}/{key}. "
                "Ensure the vision and context pipelines have completed."
            ) from e
        raise


def _write_s3_json(job_id, filename, data):
    key = f"{job_id}/{filename}"
    s3.put_object(
        Bucket=BUCKET,
        Key=key,
        Body=json.dumps(data, indent=2),
        ContentType="application/json",
    )
