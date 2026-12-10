#!/usr/bin/env python3
"""Standalone crypto monitor runner for cron jobs."""
import json
import subprocess
import sys
from datetime import datetime, timezone

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]
NARRATIVES = ["AI×Crypto", "RWA", "DePIN", "Memecoins", "TON", "BTC/Macro"]
KOLS = ["cobie", "lookonchain", "MustStopMurad", "inversebrah", "APompliano", "WatcherGuru"]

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

def web_search(query, limit=5):
    """Call Hermes web_search tool via direct Python import."""
    try:
        from hermes_tools import web_search as ws
        result = ws(query, limit)
        return result
    except ImportError:
        # Fallback: try running hermes CLI
        try:
            cmd = ["hermes", "chat", "-q", f"Search: {query}"]
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
            return {"data": {"web": []}}
        except:
            return {"data": {"web": []}}

def main():
    print(f"🚀 Crypto Monitor starting — {datetime.now(timezone.utc).strftime('%H:%M UTC')}")
    all_results = []
    
    # Run web searches
    print(f"\n--- WEB SEARCHES ({len(WEB_QUERIES)}) ---")
    for i, q in enumerate(WEB_QUERIES, 1):
        print(f"[{i}/{len(WEB_QUERIES)}] {q[:60]}...", end=" ", flush=True)
        try:
            result = web_search(q, limit=5)
            items = result.get("data", {}).get("web", [])
            print(f"✓ {len(items)} results")
            for item in items:
                all_results.append({
                    "type": "web",
                    "query": q,
                    "title": item.get("title", ""),
                    "desc": item.get("description", ""),
                    "url": item.get("url", "")
                })
        except Exception as e:
            print(f"✗ Error: {e}")
    
    # Run Twitter searches
    print(f"\n--- TWITTER SEARCHES ({len(TWITTER_QUERIES)}) ---")
    for i, q in enumerate(TWITTER_QUERIES, 1):
        print(f"[{i}/{len(TWITTER_QUERIES)}] {q[:60]}...", end=" ", flush=True)
        try:
            result = web_search(q, limit=5)
            items = result.get("data", {}).get("web", [])
            print(f"✓ {len(items)} results")
            for item in items:
                all_results.append({
                    "type": "twitter",
                    "query": q,
                    "title": item.get("title", ""),
                    "desc": item.get("description", ""),
                    "url": item.get("url", "")
                })
        except Exception as e:
            print(f"✗ Error: {e}")
    
    print(f"\n📊 Total raw results: {len(all_results)}")
    
    # Save raw results
    with open("/tmp/crypto_raw_results.json", "w") as f:
        json.dump(all_results, f, indent=2)
    
    print("Saved to /tmp/crypto_raw_results.json")
    return all_results

if __name__ == "__main__":
    main()
