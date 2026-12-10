#!/usr/bin/env python3
"""Crypto scan — run web_search queries directly via the Hermes web_search tool."""
import json
import sys
from datetime import datetime, timezone

# The web_search tool is directly available in this Hermes session
# We'll call it via the tool interface

WEB_QUERIES = [
    "TAO Bittensor network activity development",
    "Bittensor TAO price analysis 2026",
    "AI crypto tokens gaining traction",
    "decentralized AI crypto projects momentum",
    "Artificial Superintelligence Alliance FET RENDER OCEAN news",
    "RWA tokenized real world assets crypto growth",
    "tokenized treasury bills crypto",
    "DePIN decentralized physical infrastructure crypto 2026",
    "Render RNDR GPU computing crypto news",
    "top memecoins momentum 2026",
    "memecoin market narrative 2026",
    "new memecoin narrative categories",
    "TON Telegram crypto ecosystem news",
    "Telegram Web3 wallet TON adoption",
    "Bitcoin outlook 2026 institutional",
    "crypto market outlook 2026",
    "Bitcoin post-halving price action",
    "crypto regulation United States 2026",
    "Zcash ZEC privacy narrative surge",
    "STONK coin crypto project",
    "BOBO coin crypto narrative",
    "Axiom crypto token news development",
    "dogwifhat WIF PEPE BONK memecoin price action",
    "Bitcoin holds 83000 ZEC drops oil climbs September 2026",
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
    "memecoin pump narrative crypto twitter",
    "TON Telegram crypto ecosystem twitter",
    "Bitcoin breakout crypto twitter",
]

print(f"Starting {len(WEB_QUERIES)} web + {len(TWITTER_QUERIES)} Twitter queries via Hermes web_search tool...", flush=True)

all_results = []

# Web queries
for i, q in enumerate(WEB_QUERIES, 1):
    print(f"  [{i}/{len(WEB_QUERIES)}] {q}", flush=True)
    try:
        from hermes_tools import web_search
        result = web_search(q, limit=5)
        items = result.get("data", {}).get("web", [])
        for item in items:
            all_results.append({
                "query": q,
                "source": "web",
                "title": item.get("title", ""),
                "desc": item.get("description", ""),
                "url": item.get("url", ""),
            })
        print(f"    → {len(items)} results", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)

# Twitter queries  
for i, q in enumerate(TWITTER_QUERIES, 1):
    print(f"  [{i}/{len(TWITTER_QUERIES)}] {q}", flush=True)
    try:
        from hermes_tools import web_search
        result = web_search(q, limit=5)
        items = result.get("data", {}).get("web", [])
        for item in items:
            all_results.append({
                "query": q,
                "source": "twitter",
                "title": item.get("title", ""),
                "desc": item.get("description", ""),
                "url": item.get("url", ""),
            })
        print(f"    → {len(items)} results", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)

print(f"\nTotal raw results: {len(all_results)}", flush=True)

# Save
with open("/tmp/crypto_raw_results.json", "w") as f:
    json.dump(all_results, f, indent=2)

print("Saved to /tmp/crypto_raw_results.json")
