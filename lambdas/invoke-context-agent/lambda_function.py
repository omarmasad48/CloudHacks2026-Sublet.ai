import boto3
import json
import re

def extract_json(text):
    # Find the first complete JSON object in the response
    match = re.search(r'\{.*\}', text, re.DOTALL)
    if match:
        return json.loads(match.group(0))
    raise ValueError(f"No JSON found in response: {text}")

s3 = boto3.client('s3')
bedrock_agent = boto3.client('bedrock-agent-runtime', region_name='us-west-2')

BUCKET = 'zotlease-jobs'
AGENT_ID = 'EKKTHRG89Y'
AGENT_ALIAS_ID = '50D9IW7XIH'

def lambda_handler(event, context):
    job_id = event['jobId']
    address = event['address']

    # Read property profile from S3
    result = s3.get_object(Bucket=BUCKET, Key=f"{job_id}/property-profile.json")
    property_profile = json.loads(result['Body'].read())

    response = bedrock_agent.invoke_agent(
        agentId=AGENT_ID,
        agentAliasId=AGENT_ALIAS_ID,
        sessionId=job_id,
        inputText=f"""
        Address: {address}

        Property Profile:
        {json.dumps(property_profile, indent=2)}
        """
    )

    full_response = ""
    for chunk in response['completion']:
        if 'chunk' in chunk:
            full_response += chunk['chunk']['bytes'].decode('utf-8')

    context_result = extract_json(full_response)

    # Save final results to S3
    s3.put_object(
        Bucket=BUCKET,
        Key=f"{job_id}/results.json",
        Body=json.dumps({
            'propertyProfile': property_profile,
            'contextResult': context_result
        }),
        ContentType='application/json'
    )

    return { 'status': 'complete' }