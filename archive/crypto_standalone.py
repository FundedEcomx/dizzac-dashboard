#!/usr/bin/env python3
"""Crypto Narrative Monitor - standalone version without hermes_tools"""
import json
import subprocess
import sys
from datetime import datetime, timezone
from urllib.request import urlopen, Request
from urllib.parse import urlencode

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]

WEB_QUERIES = [
    "Bittensor TAO network activity development 2026",
    "TAO price prediction analysis 2026",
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
    "STONK crypto project news 2026",
    "BOBO crypto narrative 2026",
    "Axiom crypto token news development 2026",
    "dogwifhat wif PEPE bonk memecoin price action 2026",
]

TWITTER_QUERIES = [
    "TAO Bittensor trending crypto twitter",
    "ZEC Zcash privacy narrative crypto twitter",
    "memecoin pump narrative crypto twitter 2026",
    "TON Telegram crypto ecosystem twitter",
    "Bitcoin breakout crypto twitter 2026",
    "crypto market analysis March 2026",
    "AI crypto altcoins rally 2026",
    "RWA tokenization crypto trends 2026",
    "solana memecoins pumping 2026",
    "Bitcoin institutional adoption 2026",
    "crypto major moves March 2026",
]

def web_search(query, limit=5):
    """Call Hermes web_search via MCP stdio"""
    payload = json.dumps({
        "name": "web_search",
        "arguments": {"query": query, "limit": limit}
    }).encode()
    
    proc = subprocess.run(
        [
            "/Users/DylansTemple/.hermes/hermes-agent/venv/bin/python",
            "-m", "agent.transports.hermes_tools_mcp_server"
        ],
        input=payload,
        capture_output=True,
        timeout=30
    )
    
    if proc.returncode != 0:
        return {"data": {"web": []}}
    
    try:
        result = json.loads(proc.stdout)
        if isinstance(result, dict) and "content" in result:
            content = result["content"]
            if isinstance(content, list):
                for item in content:
                    if item.get("type") == "text":
                        return json.loads(item["text"])
        return result
    except:
        return {"data": {"web": []}}

print("🚀 Crypto Monitor starting")
print(f"Time: {datetime.now(timezone.utc).strftime('%H:%M UTC')}")
print(f"Watchlist: {WATCHLIST}")
print()

all_findings = []

print(f"🔍 Running {len(WEB_QUERIES)} web searches...")
for i, q in enumerate(WEB_QUERIES, 1):
    print(f"  [{i}/{len(WEB_QUERIES)}] {q[:70]}...", flush=True)
    try:
        result = web_search(q, limit=5)
        items = result.get("data", {}).get("web", [])
        for item in items:
            title = item.get("title", "")
            desc = item.get("description", "")
            url = item.get("url", "")
            combined = f"{title} {desc}".lower()
            
            sig_kw = [
                "surge", "pump", "dump", "breakout", "moon", "crash",
                "narrative", "gaining", "momentum", "institutional", "adoption",
                "major", "record", "all-time", "funding", "listing",
                "partnership", "upgrade", "halving", "regulation",
                "hack", "exploit", "drama", "investigation", "fraud",
                "rally", "boom", "surging", "skyrocketing"
            ]
            if any(kw in combined for kw in sig_kw):
                score = 50
                if any(kw in combined for kw in ["surge", "pump", "breakout", "moon", "rally", "skyrocketing"]):
                    score += 15
                if any(kw in combined for kw in ["drama", "investigation", "fraud", "hack", "exploit"]):
                    score += 20
                if any(kw in combined for kw in ["institutional", "adoption", "partnership", "funding", "listing"]):
                    score += 10
                if any(coin in combined.upper() for coin in WATCHLIST):
                    score += 10
                
                score = min(score, 100)
                
                coin_match = None
                for c in WATCHLIST:
                    if c.upper() in combined.upper():
                        coin_match = c
                        break
                
                finding = {
                    "title": title[:80],
                    "score": score,
                    "desc": desc[:300] if desc else "No description",
                    "coin": coin_match,
                    "source": url,
                    "type": "web"
                }
                all_findings.append(finding)
                print(f"    → SCORE {score}: {title[:60]}")
    except Exception as e:
        print(f"    ⚠ Error: {e}")

print(f"\n🐦 Running {len(TWITTER_QUERIES)} Twitter searches...")
for i, q in enumerate(TWITTER_QUERIES, 1):
    print(f"  [{i}/{len(TWITTER_QUERIES)}] {q[:70]}...", flush=True)
    try:
        result = web_search(q, limit=5)
        items = result.get("data", {}).get("web", [])
        for item in items:
            title = item.get("title", "")
            desc = item.get("description", "")
            url = item.get("url", "")
            combined = f"{title} {desc}".lower()
            
            sig_kw = [
                "surge", "pump", "dump", "breakout", "moon", "crash",
                "narrative", "gaining", "momentum", "institutional", "adoption",
                "major", "record", "all-time", "funding", "listing",
                "partnership", "upgrade", "hack", "exploit", "drama",
                "rally", "boom", "surging", "skyrocketing"
            ]
            if any(kw in combined for kw in sig_kw):
                score = 50
                if any(kw in combined for kw in ["surge", "pump", "breakout", "moon", "rally", "skyrocketing"]):
                    score += 15
                if any(kw in combined for kw in ["drama", "investigation", "fraud", "hack", "exploit"]):
                    score += 20
                if any(coin in combined.upper() for coin in WATCHLIST):
                    score += 10
                
                score = min(score, 100)
                
                coin_match = None
                for c in WATCHLIST:
                    if c.upper() in combined.upper():
                        coin_match = c
                        break
                
                finding = {
                    "title": title[:80],
                    "score": score,
                    "desc": desc[:300] if desc else "No description",
                    "coin": coin_match,
                    "source": url,
                    "type": "twitter"
                }
                all_findings.append(finding)
                print(f"    → SCORE {score}: {title[:60]}")
    except Exception as e:
        print(f"    ⚠ Error: {e}")

# Deduplicate
seen = set()
unique = []
for f in all_findings:
    key = f"${f['title'].lower()}$"
    if key not in seen:
        seen.add(key)
        unique.append(f)

print(f"\n📊 Found {len(unique)} potential findings")

unique.sort(key=lambda x: x["score"], reverse=True)

print("\n=== TOP FINDINGS ===")
for f in unique[:20]:
    coin_tag = f" [{f['coin']}]" if f.get("coin") else ""
    print(f"  [{f['score']}] {f['type']} — {f['title'][:70]}{coin_tag}")
    print(f"       {f['desc'][:150]}")
    print(f"       Source: {f['source']}")
    print()

meaningful = [f for f in unique if f["score"] >= 40 or f.get("coin")]

if not meaningful:
    print("\n[SILENT]")
    print("No significant findings to report.")
    sys.exit(0)

now = datetime.now(timezone.utc)
date_str = now.strftime("%A %d %B %Y")
time_str = now.strftime("%H:%M UTC")

print("\n" + "="*60)
print("FINAL MESSAGE:")
print("="*60)
print(f"\nCrypto scan — {date_str}, {time_str}\n")

emojis = ["🔍", "📊", "⚡", "🪙", "📈"]
for i, f in enumerate(meaningful, 1):
    emoji = emojis[(i-1) % len(emojis)]
    coin_tag = f" {f['coin']}" if f.get("coin") else ""
    print(f"{i}. {emoji} **{f['title'][:75]}{coin_tag}**")
    print(f"   What: {f['desc'][:200]}")
    print(f"   Why it's running: Score {f['score']} — significant market narrative/move")
    print(f"   Source: {f['source']}")
    print()

print("\nBack in 30 minutes.\n— Hermes")
print(f"\n📱 TOTAL FINDINGS: {len(meaningful)}")
