#!/usr/bin/env python3
"""Run all crypto monitor searches and save results — adapted for Hermes venv."""
import json
import sys
from datetime import datetime, timezone

# Add Hermes to path - the venv has an editable install
sys.path.insert(0, "/Users/DylansTemple/.hermes/hermes-agent")

from tools.web_tools import web_search_tool

WEB_QUERIES = [
    "TAO Bittensor network activity development",
    "Bittensor TAO price analysis 2026",
    "AI crypto tokens gaining traction",
    "decentralized AI crypto projects momentum",
    "Artificial Superintelligence Alliance FET RENDER OCEAN news",
    "RWA tokenized real world assets crypto growth",
    "Bitcoin treasury institutional crypto adoption 2026",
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

print(f"🔍 Starting {len(WEB_QUERIES)} web searches...", flush=True)
all_results = {}

for i, q in enumerate(WEB_QUERIES, 1):
    print(f"  [{i}/{len(WEB_QUERIES)}] {q[:70]}...", flush=True)
    try:
        raw = web_search_tool(query=q, limit=5)
        data = json.loads(raw)
        items = data.get("data", {}).get("web", [])
        all_results[q] = items
        print(f"    → {len(items)} results", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)
        all_results[q] = []

print(f"\n🐦 Starting {len(TWITTER_QUERIES)} Twitter searches...", flush=True)
for i, q in enumerate(TWITTER_QUERIES, 1):
    print(f"  [{i}/{len(TWITTER_QUERIES)}] {q[:70]}...", flush=True)
    try:
        raw = web_search_tool(query=q, limit=5)
        data = json.loads(raw)
        items = data.get("data", {}).get("web", [])
        all_results[q] = items
        print(f"    → {len(items)} results", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)
        all_results[q] = []

print(f"\n✅ Searches complete: {len(all_results)} queries, {sum(len(v) for v in all_results.values())} total results")

output = {
    "timestamp": datetime.now(timezone.utc).isoformat(),
    "results": {k: v for k, v in all_results.items()}
}
path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/all_search_results.json"
with open(path, "w") as f:
    json.dump(output, f, indent=2, default=str)
print(f"Saved to {path}")
