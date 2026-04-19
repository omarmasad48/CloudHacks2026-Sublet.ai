import boto3
import json

sf = boto3.client('stepfunctions')
STATE_MACHINE_ARN = 'arn:aws:states:us-west-2:678771069187:stateMachine:ZotLeasePipeline'

def lambda_handler(event, context):
    body = json.loads(event['body'])
    # body = { jobId, address, subleaseStart, subleaseEnd, photos: [{room, s3Key}] }
    
    sf.start_execution(
        stateMachineArn=STATE_MACHINE_ARN,
        name=body['jobId'],
        input=json.dumps(body)
    )
    
    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Allow-Methods': 'GET,OPTIONS'
        },
        'body': json.dumps({ 'jobId': body['jobId'], 'status': 'started' })
    }
