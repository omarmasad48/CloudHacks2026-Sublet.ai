import boto3
import json

s3 = boto3.client('s3')
BUCKET = 'zotlease-jobs'

def lambda_handler(event, context):
    job_id = event['jobId']
    rooms = event['roomResults']  # array of per-room JSONs from Map state
    
    # Count bedrooms and bathrooms
    bedrooms = sum(r.get('bedCount', 0) for r in rooms)
    bathrooms = sum(r.get('bathroomCount', 0) for r in rooms)
    
    # Flatten all features
    all_features = []
    standout = []
    for room in rooms:
        all_features.extend(room.get('features', []))
        standout.extend(room.get('standoutFeatures', []))
    
    # Infer furnished status
    furniture_keywords = ['bed', 'couch', 'sofa', 'desk', 'dresser', 'table']
    furnished = any(k in f.lower() for f in all_features for k in furniture_keywords)
    
    profile = {
        "jobId": job_id,
        "bedrooms": bedrooms,
        "bathrooms": bathrooms,
        "furnished": furnished,
        "amenities": all_features,
        "standoutFeatures": list(set(standout)),
        "rooms": rooms  # keep raw room data for listing generator
    }
    
    # Save to S3
    s3.put_object(
        Bucket=BUCKET,
        Key=f"{job_id}/property-profile.json",
        Body=json.dumps(profile),
        ContentType='application/json'
    )
    
    return profile
