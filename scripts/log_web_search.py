#!/usr/bin/env python3
"""Run all 31 crypto search queries and collect results."""

from hermes_tools import web_search
from datetime import datetime, timezone
import json, sys

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]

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

print(f"Starting scan — {datetime.now(timezone.utc).strftime('%H:%M UTC')}", flush=True)

for i, q in enumerate(WEB_QUERIES, 1):
    print(f"  WEB [{i}/{len(WEB_QUERIES)}] {q[:70]}...", flush=True)
    try:
        result = web_search(q, limit=5)
        data = json.loads(result)
        items = data.get("data", {}).get("web", [])
        for item in items:
            all_results.append({
                "query": q, "source": "web",
                "title": item.get("title", ""),
                "desc": item.get("description", ""),
                "url": item.get("url", "")
            })
    except Exception as e:
        print(f"    ERROR: {e}", flush=True)

print(f"\nWeb done: {len([r for r in all_results if r['source']=='web'])} results", flush=True)

for i, q in enumerate(TWITTER_QUERIES, 1):
    print(f"  TWITTER [{i}/{len(TWITTER_QUERIES)}] {q[:70]}...", flush=True)
    try:
        result = web_search(q, limit=5)
        data = json.loads(result)
        items = data.get("data", {}).get("web", [])
        for item in items:
            all_results.append({
                "query": q, "source": "twitter",
                "title": item.get("title", ""),
                "desc": item.get("description", ""),
                "url": item.get("url", "")
            })
    except Exception as e:
        print(f"    ERROR: {e}", flush=True)

print(f"\nTotal raw: {len(all_results)}", flush=True)

with open("/tmp/crypto_raw_results.json", "w") as f:
    json.dump(all_results, f, indent=2)

print("Saved to /tmp/crypto_raw_results.json", flush=True)
print("DONE", flush=True)
