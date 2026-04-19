"""
AWS Lambda function — POST endpoint
Receives a sublease text blob, extracts listing details,
then uses Browser Use to post to r/TestLeases on Reddit.

NO external dependencies — uses Python stdlib only (urllib, json).

Expected JSON body:
{
    "listing_data": "Full text blob with address, price, beds/baths, description..."
}

Required environment variables:
    BROWSER_USE_API_KEY    — your Browser Use API key
    BROWSER_USE_PROFILE_ID — your saved Browser Use profile ID (logged-in Reddit session)
"""

import json
import os
import re
import logging
import urllib.request
import urllib.error
from time import sleep

logger = logging.getLogger()
logger.setLevel(logging.INFO)

BROWSER_USE_API_KEY = "REDACTED_API_KEY"
PROFILE_ID = "726bc5cd-13e2-489a-9283-73530ef88ccc"
BASE_URL = "https://api.browser-use.com/api/v3"

HEADERS = {
    "X-Browser-Use-API-Key": BROWSER_USE_API_KEY,
    "Content-Type": "application/json",
}


# ---------------------------------------------------------------------------
# Minimal HTTP helper — stdlib only, no pip installs needed
# ---------------------------------------------------------------------------

def http_request(method: str, url: str, payload: dict = None) -> dict:
    """Make a JSON HTTP request using stdlib urllib. Returns parsed JSON."""
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=HEADERS, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        raise RuntimeError(f"HTTP {e.code} from {url}: {body}")


# ---------------------------------------------------------------------------
# Helpers: parse price, beds, baths from the raw text blob
# ---------------------------------------------------------------------------

def extract_price(text: str) -> str:
    match = re.search(r"\$[\d,]+(?:/mo(?:nth)?)?", text, re.IGNORECASE)
    return match.group(0) if match else "Price TBD"


def extract_beds(text: str) -> str:
    match = re.search(r"(\d+)\s*(?:bed(?:room)?s?|BR|bd)", text, re.IGNORECASE)
    return f"{match.group(1)} bed" if match else None


def extract_baths(text: str) -> str:
    match = re.search(r"(\d+(?:\.\d)?)\s*(?:bath(?:room)?s?|BA|ba)", text, re.IGNORECASE)
    return f"{match.group(1)} bath" if match else None


def build_title(listing_data: str) -> str:
    price = extract_price(listing_data)
    beds  = extract_beds(listing_data)
    baths = extract_baths(listing_data)

    parts = [price]
    if beds:
        parts.append(beds)
    if baths:
        parts.append(baths)

    return f"Student Subleasing, {' / '.join(parts)}"


# ---------------------------------------------------------------------------
# Browser Use: POST task in session creation, poll session, then stop
# ---------------------------------------------------------------------------

def post_to_reddit(listing_data: str) -> dict:
    title = build_title(listing_data)
    logger.info("Composed Reddit title: %s", title)

    task = f"""
    Go to https://www.reddit.com/r/TestLeases/
    Then go to the create post button 
    Set the title to: {title}
    Set the body to: {listing_data}
    Click Post. Return the URL of the new post.
    """
    # 1. Create session WITH the task included — this is the correct v3 pattern
    logger.info("Creating Browser Use session with profile %s", PROFILE_ID)
    session = http_request("POST", f"{BASE_URL}/sessions", {
        "task": task,
        "profile_id": PROFILE_ID,
        "model": "claude-sonnet-4.6",
    })
    session_id = session["id"]
    logger.info("Session created: %s", session_id)

    try:
        # 2. Poll the session until it reaches a terminal state
        output = poll_until_done(session_id)
    finally:
        # 3. Always stop so profile cookies are saved
        logger.info("Stopping session %s", session_id)
        try:
            http_request("POST", f"{BASE_URL}/sessions/{session_id}/stop", {
                "strategy": "session",
            })
        except Exception as e:
            logger.warning("Failed to stop session cleanly: %s", e)

    return {"title": title, "agent_output": output}


def poll_until_done(
    session_id: str,
    poll_interval: float = 5.0,
    max_wait: float = 600.0,
) -> str:
    """Poll GET /sessions/{id} until status is terminal."""
    terminal = {"idle", "stopped", "error", "timed_out"}
    elapsed = 0.0

    while elapsed < max_wait:
        sleep(poll_interval)
        elapsed += poll_interval

        data = http_request("GET", f"{BASE_URL}/sessions/{session_id}")
        status = data.get("status", "")
        logger.info("Session status: %s  (elapsed %.0fs)", status, elapsed)

        if status in terminal:
            if status == "error":
                raise RuntimeError(f"Browser Use session failed: {data.get('output', 'no details')}")
            return data.get("output", "")

    raise TimeoutError(f"Session did not complete within {max_wait}s")


# ---------------------------------------------------------------------------
# Lambda entrypoint
# ---------------------------------------------------------------------------

def lambda_handler(event, context):
    # API Gateway wraps the body as a JSON string
    if "body" in event:
        try:
            body = json.loads(event["body"]) if isinstance(event["body"], str) else event["body"]
        except (json.JSONDecodeError, TypeError):
            return _response(400, {"error": "Request body is not valid JSON"})
    else:
        body = event  # direct Lambda invocation / testing

    listing_data = body.get("listing_data", "").strip()
    if not listing_data:
        return _response(400, {"error": "Missing required field: listing_data"})

    try:
        result = post_to_reddit(listing_data)
    except TimeoutError as e:
        logger.error("Timeout: %s", e)
        return _response(504, {"error": str(e)})
    except RuntimeError as e:
        logger.error("Agent error: %s", e)
        return _response(500, {"error": str(e)})
    except Exception as e:
        logger.exception("Unexpected error")
        return _response(500, {"error": str(e)})

    return _response(200, {
        "message": "Post submitted successfully",
        "post_title": result["title"],
        "agent_output": result["agent_output"],
    })


def _response(status_code: int, body: dict) -> dict:
    return {
        "statusCode": status_code,
        'headers': {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Allow-Methods': 'GET,OPTIONS'
        },
        "body": json.dumps(body),
    }

        # 'headers': {
        #     'Access-Control-Allow-Origin': '*',
        #     'Access-Control-Allow-Headers': 'Content-Type',
        #     'Access-Control-Allow-Methods': 'GET,OPTIONS'
        # },