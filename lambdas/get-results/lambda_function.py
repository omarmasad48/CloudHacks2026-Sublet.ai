import boto3
import json

s3 = boto3.client('s3')
BUCKET = 'zotlease-jobs'

def lambda_handler(event, context):
    job_id = event['queryStringParameters']['jobId']
    try:
        result = s3.get_object(Bucket=BUCKET, Key=f"{job_id}/results.json")
        data = json.loads(result['Body'].read())
        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'GET,OPTIONS'
            },
            'body': json.dumps({ 'status': 'complete', 'data': data })
        }
    except s3.exceptions.NoSuchKey:
        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'GET,OPTIONS'
            },
            'body': json.dumps({ 'status': 'processing' })
        }
