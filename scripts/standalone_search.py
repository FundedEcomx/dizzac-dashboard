#!/usr/bin/env python3
"""
Standalone crypto search runner — uses urllib to call a web search API directly.
Falls back to fetching search results via available endpoints.
"""
import json
import os
import sys
import urllib.request
import urllib.parse
from datetime import datetime, timezone

# Try to get API key from environment
API_KEY = os.environ.get("OPENAI_API_KEY") or os.environ.get("ANTHROPIC_API_KEY")

WEB_QUERIES = [
    "TAO Bittensor network activity development March 2026",
    "Bittensor TAO price prediction analysis 2026",
    "AI crypto tokens gaining traction 2026 narrative",
    "decentralized AI crypto projects gaining momentum 2026",
    "Artificial Superintelligence Alliance FET RENDER OCEAN news 2026",
    "RWA tokenized real world assets crypto growth 2026",
    "onchain Treasury BlackRock BTC ETF news 2026",
    "tokenized treasury bills crypto adoption 2026",
    "DePIN decentralized physical infrastructure crypto 2026",
    "Render RNDR GPU computing crypto news 2026",
    "top memecoins gaining momentum 2026",
    "memecoin market sentiment narrative 2026",
    "new memecoin narrative categories 2026",
    "TON Telegram crypto ecosystem news 2026",
    "Telegram Web3 wallet TON adoption 2026",
    "Bitcoin price prediction March 2026 analysis",
    "crypto market outlook March 2026 institutional",
    "Bitcoin halving aftermath price action 2026",
    "crypto regulation news United States March 2026",
    "Zcash ZEC privacy narrative surge 2026",
    "STONK coin crypto project news 2026",
    "BOBO coin crypto narrative 2026",
    "Axiom crypto token news development 2026",
    "dogwifhat wif PEPE bonk memecoin price action 2026",
]

TWITTER_QUERIES = [
    "from:cobie crypto market narrative",
    "from:lookonchain large crypto transactions",
    "from:MustStopMurad meme coins solana",
    "from:inversebrah crypto analysis",
    "from:APompliano bitcoin crypto news",
    "from:WatcherGuru crypto prices alerts",
    "TAO Bittensor trending crypto twitter",
    "ZEC Zcash privacy narrative crypto twitter",
    "memecoin pump narrative crypto twitter March 2026",
    "TON Telegram crypto ecosystem twitter",
    "Bitcoin breakout crypto twitter March 2026",
]

all_results = []

# Try using web_search via the Hermes tool if accessible through a known endpoint
# For now, let's try the simplest approach - use Python's urllib to do searches
# and parse results manually. This won't be as good as the real web_search tool
# but will get us some results.

def search_via_google(query, limit=5):
    """Try to get search results via a simple approach."""
    results = []
    # We'll use a duckduckgo HTML search as a fallback
    url = f"https://html.duckduckgo.com/html/?q={urllib.parse.quote(query)}"
    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
        })
        with urllib.request.urlopen(req, timeout=15) as resp:
            html = resp.read().decode("utf-8", errors="replace")
            # Parse results from DDG HTML
            import re
            # DDG result links are in udm- href="..." 
            pattern = r'class="result__snippet"[^>]*>(.*?)</a>'
            snippets = re.findall(pattern, html, re.DOTALL)
            # Also try to get result links
            link_pattern = r'class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)</a>'
            links = re.findall(link_pattern, html, re.DOTALL)
            title_pattern = r'class="result__snippet"[^>]*>(.*?)</a>'
            titles = re.findall(title_pattern, html, re.DOTALL)
            
            for i, (link, title) in enumerate(links[:limit]):
                title_clean = re.sub(r'<[^>]+>', '', title).strip()
                snip = ""
                if i < len(snippets):
                    snip = re.sub(r'<[^>]+>', '', snippets[i]).strip()
                results.append({
                    "url": link,
                    "title": title_clean[:200],
                    "description": snip[:300]
                })
    except Exception as e:
        results.append({"url": "", "title": f"Error: {e}", "description": ""})
    return results

print(f"🔍 Starting {len(WEB_QUERIES)} web searches via DuckDuckGo...", flush=True)
for i, q in enumerate(WEB_QUERIES, 1):
    print(f"  [{i}/{len(WEB_QUERIES)}] {q[:70]}...", flush=True)
    try:
        items = search_via_google(q, limit=5)
        all_results.append({"type": "web", "query": q, "items": items})
        print(f"    → {len(items)} results", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)
        all_results.append({"type": "web", "query": q, "items": [], "error": str(e)})

print(f"\n🐦 Starting {len(TWITTER_QUERIES)} Twitter searches...", flush=True)
for i, q in enumerate(TWITTER_QUERIES, 1):
    print(f"  [{i}/{len(TWITTER_QUERIES)}] {q[:70]}...", flush=True)
    try:
        items = search_via_google(q, limit=5)
        all_results.append({"type": "twitter", "query": q, "items": items})
        print(f"    → {len(items)} results", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)
        all_results.append({"type": "twitter", "query": q, "items": [], "error": str(e)})

print(f"\n✅ All searches complete.")
print(f"Total result sets: {len(all_results)}")
print(f"Total items: {sum(len(r['items']) for r in all_results)}")

output = {
    "timestamp": datetime.now(timezone.utc).isoformat(),
    "results": {k: v for k, v in all_results.items()} if isinstance(all_results, dict) else all_results
}

# Save in the format expected by the classifier
with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/raw_search_results.json", "w") as f:
    json.dump(all_results, f, indent=2, default=str)
print("Raw results saved to scripts/raw_search_results.json")
