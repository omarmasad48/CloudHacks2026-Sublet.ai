import json
import os
import logging
import re
import boto3
from botocore.exceptions import ClientError

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

s3_client = boto3.client("s3")
BUCKET = "zotlease-jobs"
SUBREDDITS = ["TestLeases"]
DEMO_MODE = False

def lambda_handler(event, context):
    job_id = event["jobId"]
    address = event["address"]
    sublease_start = event["subleaseStart"]
    sublease_end = event["subleaseEnd"]
    creds = event["credentials"]["reddit"]

    if DEMO_MODE:
        mock_urls = [
            f"https://www.reddit.com/r/{sr}/comments/demo_zotleasing"
            for sr in SUBREDDITS
        ]
        return {
            "jobId": job_id,
            "platform": "reddit",
            "urls": mock_urls,
            "primaryUrl": mock_urls[0],
        }

    results = _read_s3_json(job_id, "results.json")
    title = f"[Sublease] {address} — {sublease_start} to {sublease_end}"

    urls = []
    for subreddit in SUBREDDITS:
        url = _post_via_browser(creds, subreddit, title, results, address, sublease_start, sublease_end)
        urls.append(url)
        logger.info("Posted to r/%s -> %s", subreddit, url)

    return {
        "jobId": job_id,
        "platform": "reddit",
        "urls": urls,
        "primaryUrl": urls[0],
    }


def _post_via_browser(creds, subreddit, title, results, address, sublease_start, sublease_end):
    agentcore = boto3.client("bedrock-agentcore", region_name="us-west-2")
    bedrock = boto3.client("bedrock-runtime", region_name="us-west-2")

    # Start browser session
    session = agentcore.start_browser_session(
        browserIdentifier="aws.browser.v1"
    )
    session_id = session["sessionId"]

    task = f"""Post a sublease listing on Reddit using the following property data:

{json.dumps(results, indent=2)}

Address: {address}
Available: {sublease_start} to {sublease_end}

Write a natural friendly Reddit post in the style of a UCI student subleasing.
Then:
1. Navigate to https://www.reddit.com/login
2. Log in with username "{creds['username']}" and password "{creds['password']}"
3. Go to https://www.reddit.com/r/{subreddit}/submit
4. Set the title to: {title}
5. Select Text post type
6. Paste your listing into the body field
7. Click Post
8. Return the full URL of the submitted post"""

    # Call Claude with browser tool
    response = bedrock.invoke_model(
        modelId="us.anthropic.claude-sonnet-4-5-20250929-v1:0",
        body=json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 4096,
            "tools": [{
                "type": "computer_use",
                "name": "computer",
                "display_width_px": 1280,
                "display_height_px": 720
            }],
            "messages": [{"role": "user", "content": task}]
        })
    )

    result = json.loads(response['body'].read())
    result_text = ""
    for block in result.get("content", []):
        if block.get("type") == "text":
            result_text += block.get("text", "")

    # Stop session
    try:
        agentcore.stop_browser_session(
            browserIdentifier="aws.browser.v1",
            sessionId=session_id
        )
    except Exception as e:
        logger.warning("Could not stop browser session: %s", e)

    url = _extract_reddit_url(result_text, subreddit)
    if not url:
        raise RuntimeError(f"No Reddit URL found in response: {result_text}")
    return url


def _extract_reddit_url(text, subreddit):
    pattern = rf"https://www\.reddit\.com/r/{subreddit}/comments/\S+"
    match = re.search(pattern, text, re.IGNORECASE)
    return match.group(0).rstrip(".,)\"'") if match else None


def _read_s3_json(job_id, filename):
    key = f"{job_id}/{filename}"
    try:
        obj = s3_client.get_object(Bucket=BUCKET, Key=key)
        return json.loads(obj["Body"].read())
    except ClientError as e:
        if e.response["Error"]["Code"] == "NoSuchKey":
            raise FileNotFoundError(f"s3://{BUCKET}/{key} not found") from e
        raise