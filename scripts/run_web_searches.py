#!/usr/bin/env python3
"""Run crypto web searches using Hermes's web_search tool directly."""
import json
from datetime import datetime, timezone

# Import the web_search tool from Hermes's toolset
from hermes_agent.tools.web_tools import web_search_tool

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

print(f"\n✅ Web searches complete: {len(all_results)} queries, {sum(len(v) for v in all_results.values())} total results")

output = {
    "timestamp": datetime.now(timezone.utc).isoformat(),
    "type": "web",
    "results": {k: v for k, v in all_results.items()}
}
path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/web_results.json"
with open(path, "w") as f:
    json.dump(output, f, indent=2, default=str)
print(f"Saved to {path}")
