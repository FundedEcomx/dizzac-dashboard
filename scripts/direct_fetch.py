#!/usr/bin/env python3
"""
Crypto search via direct URL fetches — fetch known crypto news sites directly.
"""
import json
import re
import urllib.request
import urllib.parse
from datetime import datetime, timezone

def fetch_url(url, char_limit=15000):
    """Fetch a URL and return its text content."""
    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        })
        with urllib.request.urlopen(req, timeout=15) as resp:
            text = resp.read().decode("utf-8", errors="replace")
            if len(text) > char_limit:
                text = text[:char_limit//2] + "\n[...truncated...]\n" + text[-char_limit//2:]
            return text
    except Exception as e:
        return f"ERROR: {e}"

def clean_html(text):
    """Strip HTML tags, get text."""
    text = re.sub(r'<script[^>]*>.*?</script>', '', text, flags=re.DOTALL|re.IGNORECASE)
    text = re.sub(r'<style[^>]*>.*?</style>', '', text, flags=re.DOTALL|re.IGNORECASE)
    text = re.sub(r'<[^>]+>', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def extract_headlines(text, max_items=10):
    """Try to extract article headlines from HTML text."""
    results = []
    # Look for h1-h4 tags, article titles
    headings = re.findall(r'<(h[1-4])[^>]*>(.*?)</\1>', text, re.DOTALL|re.IGNORECASE)
    for tag, content in headings[:max_items]:
        clean = re.sub(r'<[^>]+>', '', content).strip()
        if len(clean) > 20 and len(clean) < 200:
            results.append(clean)
    if not results:
        # Fall back to meta description
        meta = re.findall(r'<meta\s+name="description"\s+content="([^"]+)"', text, re.IGNORECASE)
        for m in meta[:max_items]:
            results.append(m)
    return results[:max_items]

# Key crypto news URLs to fetch
urls_to_fetch = [
    # General crypto news
    "https://coinmarketcap.com",
    "https://coindesk.com",
    "https://cointelegraph.com",
    "https://news.bitcoin.com",
    "https://cryptopotato.com",
    # AI crypto
    "https://www.capitainaltcoin.com",
    # RWA
    "https://www.stobox.io",
    # Privacy
    "https://www.z.cash",
    # Memecoins
    "https://www.coingecko.com",
    # Bitcoin
    "https://bitcoinc.com",
]

print("Fetching crypto news sites...", flush=True)
all_content = []

for url in urls_to_fetch:
    print(f"  Fetching: {url}", flush=True)
    try:
        raw = fetch_url(url)
        cleaned = clean_html(raw)
        headlines = extract_headlines(raw)
        snippet = cleaned[:500] if cleaned else ""
        all_content.append({
            "url": url,
            "headlines": headlines,
            "snippet": snippet,
            "raw_length": len(raw),
        })
        print(f"    → {len(headlines)} headlines, {len(cleaned)} chars cleaned", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)
        all_content.append({"url": url, "error": str(e)})

# Save
output = {
    "timestamp": datetime.now(timezone.utc).isoformat(),
    "sources": all_content
}

with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/direct_fetch_results.json", "w") as f:
    json.dump(output, f, indent=2, default=str)
print(f"\nSaved to scripts/direct_fetch_results.json")
