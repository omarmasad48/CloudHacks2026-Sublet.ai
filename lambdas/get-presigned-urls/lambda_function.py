import boto3
import json

s3 = boto3.client('s3')
BUCKET = 'zotlease-jobs'

def lambda_handler(event, context):
    job_id = event['queryStringParameters']['jobId']
    rooms = event['queryStringParameters']['rooms'].split(',')
    
    urls = {}
    for room in rooms:
        key = f"{job_id}/photos/{room}.jpg"
        urls[room] = s3.generate_presigned_url(
            'put_object',
            Params={'Bucket': BUCKET, 'Key': key, 'ContentType': 'image/jpeg'},
            ExpiresIn=300
        )
    
    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Allow-Methods': 'GET,OPTIONS'
        },
        'body': json.dumps({ 'jobId': job_id, 'urls': urls })
    }