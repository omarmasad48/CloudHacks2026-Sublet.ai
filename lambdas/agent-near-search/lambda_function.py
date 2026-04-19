import json
import os
import requests
from bs4 import BeautifulSoup
from concurrent.futures import ThreadPoolExecutor

SERPER_API_KEY = os.environ['serper']

def search_serper(address):
    queries = [
        f"grocery stores near {address}",
        f"gyms near {address}",
        f"restaurants near {address}",
        f"public transit options near {address}",
        f"parking near {address}",
        f"neighborhood safety {address} "
    ]
    
    all_results = []
    for query in queries:
        response = requests.post(
            'https://google.serper.dev/search',
            headers={ 'X-API-KEY': SERPER_API_KEY, 'Content-Type': 'application/json' },
            json={ 'q': query, 'num': 3 }
        )
        data = response.json()
        for result in data.get('organic', []):
            all_results.append({
                'query': query,
                'title': result.get('title'),
                'url': result.get('link'),
                'snippet': result.get('snippet')
            })
    
    return all_results

def scrape_url(result):
    try:
        response = requests.get(result['url'], timeout=5, headers={
            'User-Agent': 'Mozilla/5.0'
        })
        soup = BeautifulSoup(response.text, 'html.parser')
        for tag in soup(['script', 'style', 'nav', 'footer', 'header']):
            tag.decompose()
        text = soup.get_text(separator=' ', strip=True)
        return {
            'query': result['query'],
            'url': result['url'],
            'content': text[:2000]
        }
    except:
        return {
            'query': result['query'],
            'url': result['url'],
            'content': result['snippet']
        }

def lambda_handler(event, context):
    address = event['raw_address']
    
    # Step 1 - Search
    results = search_serper(address)
    
    # Step 2 - Scrape all URLs in parallel
    with ThreadPoolExecutor(max_workers=10) as executor:
        scraped = list(executor.map(scrape_url, results))
    
    return { 'scrapedData': scraped }