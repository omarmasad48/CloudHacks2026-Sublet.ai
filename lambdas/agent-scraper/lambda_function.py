import json
import requests
from bs4 import BeautifulSoup

def lambda_handler(event, context):
    url = event['url']
    
    try:
        response = requests.get(url, timeout=5, headers={
            'User-Agent': 'Mozilla/5.0'
        })
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Remove noise
        for tag in soup(['script', 'style', 'nav', 'footer', 'header']):
            tag.decompose()
        
        # Get clean text, truncated so it fits in Bedrock context
        text = soup.get_text(separator=' ', strip=True)
        return { 'url': url, 'content': text[:3000] }
    
    except Exception as e:
        return { 'url': url, 'content': f'Could not scrape: {str(e)}' }