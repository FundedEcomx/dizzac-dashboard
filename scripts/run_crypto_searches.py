#!/usr/bin/env python3
"""Run all crypto monitor searches and save results."""
import json
from datetime import datetime, timezone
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

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]
KOLS = ["cobie", "lookonchain", "MustStopMurad", "inversebrah", "APompliano", "WatcherGuru"]

all_results = []

print(f"🔍 Running {len(WEB_QUERIES)} web searches...", flush=True)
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

print(f"\n🐦 Running {len(TWITTER_QUERIES)} Twitter searches...", flush=True)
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

print(f"\n✅ All searches complete.")
print(f"Total result sets: {len(all_results)}")
print(f"Total items: {sum(len(r['items']) for r in all_results)}")

with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/raw_search_results.json", "w") as f:
    json.dump(all_results, f, indent=2, default=str)
print("Raw results saved to scripts/raw_search_results.json")
