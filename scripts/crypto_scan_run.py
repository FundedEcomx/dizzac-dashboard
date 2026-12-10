#!/usr/bin/env python3
"""
Crypto Narrative Monitor — run all 31 searches, evaluate, format ONE clean message.
Uses Hermes agent's web_search_tool directly.
"""
import sys, json
sys.path.insert(0, "/Users/DylansTemple/.hermes/hermes-agent")

from tools.web_tools import web_search_tool
from datetime import datetime, timezone

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]

WEB_QUERIES = [
    # AI × Crypto
    "TAO Bittensor network activity development",
    "Bittensor TAO price analysis 2026",
    "AI crypto tokens gaining traction",
    "decentralized AI crypto projects momentum",
    "Artificial Superintelligence Alliance FET RENDER OCEAN news",
    # RWA
    "RWA tokenized real world assets crypto growth",
    "Bitcoin treasury institutional crypto adoption 2026",
    "tokenized treasury bills crypto",
    # DePIN
    "DePIN decentralized physical infrastructure crypto 2026",
    "Render RNDR GPU computing crypto news",
    # Memecoins
    "top memecoins momentum 2026",
    "memecoin market narrative 2026",
    "new memecoin narrative categories",
    # TON
    "TON Telegram crypto ecosystem news",
    "Telegram Web3 wallet TON adoption",
    # BTC / Macro
    "Bitcoin outlook 2026 institutional",
    "crypto market outlook 2026",
    "Bitcoin post-halving price action",
    "crypto regulation United States 2026",
    "Zcash ZEC privacy narrative surge",
    # Watchlist specific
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

all_results = []

# --- WEB QUERIES ---
print(f"🔍 Running {len(WEB_QUERIES)} web queries...", flush=True)
for i, q in enumerate(WEB_QUERIES, 1):
    print(f"  [{i}/{len(WEB_QUERIES)}] {q}", flush=True)
    try:
        result_json = web_search_tool(q, limit=5)
        data = json.loads(result_json)
        items = data.get("data", {}).get("web", [])
        for item in items:
            all_results.append({
                "query": q,
                "source": "web",
                "title": item.get("title", ""),
                "desc": item.get("description", ""),
                "url": item.get("url", ""),
            })
    except Exception as e:
        print(f"    ERROR: {e}", flush=True)

web_count = len([r for r in all_results if r["source"] == "web"])
print(f"\nWeb done: {web_count} results", flush=True)

# --- TWITTER QUERIES ---
print(f"\n🐦 Running {len(TWITTER_QUERIES)} Twitter queries...", flush=True)
for i, q in enumerate(TWITTER_QUERIES, 1):
    print(f"  [{i}/{len(TWITTER_QUERIES)}] {q}", flush=True)
    try:
        result_json = web_search_tool(q, limit=5)
        data = json.loads(result_json)
        items = data.get("data", {}).get("web", [])
        for item in items:
            all_results.append({
                "query": q,
                "source": "twitter",
                "title": item.get("title", ""),
                "desc": item.get("description", ""),
                "url": item.get("url", ""),
            })
    except Exception as e:
        print(f"    ERROR: {e}", flush=True)

tw_count = len([r for r in all_results if r["source"] == "twitter"])
print(f"\nTwitter done: {tw_count} results", flush=True)
print(f"\nTotal raw: {len(all_results)}", flush=True)

with open("/tmp/crypto_raw_results.json", "w") as f:
    json.dump(all_results, f, indent=2)

print("\nSaved to /tmp/crypto_raw_results.json", flush=True)
print(f"RAW_COUNT: {len(all_results)}", flush=True)
