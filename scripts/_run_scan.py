#!/usr/bin/env python3
import json
import sys

# Add Hermes to path
sys.path.insert(0, "/Users/DylansTemple/.hermes/hermes-agent")

from hermes_tools import web_search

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

print(f"🔍 Starting {len(WEB_QUERIES)} web searches...", flush=True)
for i, q in enumerate(WEB_QUERIES, 1):
    print(f"  [{i}/{len(WEB_QUERIES)}] {q[:70]}...", flush=True)
    try:
        result = web_search(q, limit=5)
        items = result.get("data", {}).get("web", [])
        all_results.append({"type": "web", "query": q, "items": items})
        print(f"    → {len(items)} results", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)
        all_results.append({"type": "web", "query": q, "items": [], "error": str(e)})

print(f"\n🐦 Starting {len(TWITTER_QUERIES)} Twitter searches...", flush=True)
for i, q in enumerate(TWITTER_QUERIES, 1):
    print(f"  [{i}/{len(TWITTER_QUERIES)}] {q[:70]}...", flush=True)
    try:
        result = web_search(q, limit=5)
        items = result.get("data", {}).get("web", [])
        all_results.append({"type": "twitter", "query": q, "items": items})
        print(f"    → {len(items)} results", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)
        all_results.append({"type": "twitter", "query": q, "items": [], "error": str(e)})

print(f"\n✅ Searches complete: {len(all_results)} queries, {sum(len(v['items']) for v in all_results)} total results")

path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/raw_search_results.json"
with open(path, "w") as f:
    json.dump(all_results, f, indent=2, default=str)
print(f"Saved to {path}")
