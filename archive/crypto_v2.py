#!/usr/bin/env python3
"""Crypto Narrative Monitor v2 - uses web_search tool directly via subprocess"""
import json
import subprocess
import sys
from datetime import datetime, timezone

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]

# All queries - web + twitter combined
ALL_QUERIES = [
    # Web queries
    ("web", "Bittensor TAO network activity development 2026"),
    ("web", "TAO price prediction analysis 2026"),
    ("web", "AI crypto tokens gaining traction 2026 narrative"),
    ("web", "decentralized AI crypto projects gaining momentum 2026"),
    ("web", "Artificial Superintelligence Alliance FET RENDER OCEAN news 2026"),
    ("web", "RWA tokenized real world assets crypto growth 2026"),
    ("web", "onchain Treasury BlackRock BTC ETF news 2026"),
    ("web", "tokenized treasury bills crypto adoption 2026"),
    ("web", "DePIN decentralized physical infrastructure crypto 2026"),
    ("web", "Render RNDR GPU computing crypto news 2026"),
    ("web", "top memecoins gaining momentum 2026"),
    ("web", "memecoin market sentiment narrative 2026"),
    ("web", "new memecoin narrative categories 2026"),
    ("web", "TON Telegram crypto ecosystem news 2026"),
    ("web", "Telegram Web3 wallet TON adoption 2026"),
    ("web", "Bitcoin price prediction March 2026 analysis"),
    ("web", "crypto market outlook March 2026 institutional"),
    ("web", "Bitcoin halving aftermath price action 2026"),
    ("web", "crypto regulation news United States March 2026"),
    ("web", "Zcash ZEC privacy narrative surge 2026"),
    ("web", "STONK crypto project news 2026"),
    ("web", "BOBO crypto narrative 2026"),
    ("web", "Axiom crypto token news development 2026"),
    ("web", "dogwifhat wif PEPE bonk memecoin price action 2026"),
    # Twitter queries
    ("twitter", "TAO Bittensor trending crypto twitter"),
    ("twitter", "ZEC Zcash privacy narrative crypto twitter"),
    ("twitter", "memecoin pump narrative crypto twitter 2026"),
    ("twitter", "TON Telegram crypto ecosystem twitter"),
    ("twitter", "Bitcoin breakout crypto twitter 2026"),
    ("twitter", "crypto market analysis March 2026"),
    ("twitter", "AI crypto altcoins rally 2026"),
    ("twitter", "RWA tokenization crypto trends 2026"),
    ("twitter", "solana memecoins pumping 2026"),
    ("twitter", "Bitcoin institutional adoption 2026"),
    ("twitter", "crypto major moves March 2026"),
]

def web_search(query, limit=5):
    """Call web_search via Hermes MCP server"""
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
    except Exception as e:
        return {"data": {"web": []}}

print("🚀 Crypto Monitor starting")
print(f"Time: {datetime.now(timezone.utc).strftime('%H:%M UTC')}")
print(f"Watchlist: {WATCHLIST}")
print(f"Total queries: {len(ALL_QUERIES)}")
print()

all_findings = []
total_queries = len(ALL_QUERIES)

for i, (qtype, q) in enumerate(ALL_QUERIES, 1):
    print(f"[{i}/{total_queries}] ({qtype}) {q[:70]}...", flush=True)
    try:
        result = web_search(q, limit=5)
        items = result.get("data", {}).get("web", [])
        
        for item in items:
            title = item.get("title", "")
            desc = item.get("description", "")
            url = item.get("url", "")
            combined = f"{title} {desc}".lower()
            
            # Keywords that indicate significant findings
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
                
                # Boost for strong price action words
                if any(kw in combined for kw in ["surge", "pump", "breakout", "moon", "rally", "skyrocketing"]):
                    score += 15
                # Boost for drama/negative events
                if any(kw in combined for kw in ["drama", "investigation", "fraud", "hack", "exploit"]):
                    score += 20
                # Boost for institutional/positive news
                if any(kw in combined for kw in ["institutional", "adoption", "partnership", "funding", "listing"]):
                    score += 10
                # Boost for watchlist coins
                if any(coin in combined.upper() for coin in WATCHLIST):
                    score += 10
                
                score = min(score, 100)
                
                # Determine coin match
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
                    "type": qtype
                }
                all_findings.append(finding)
                print(f"    → SCORE {score}: {title[:60]}")
    except Exception as e:
        print(f"    ⚠ Error: {e}")

# Deduplicate by title
seen = set()
unique = []
for f in all_findings:
    key = f"${f['title'].lower()}$"
    if key not in seen:
        seen.add(key)
        unique.append(f)

print(f"\n📊 Found {len(unique)} potential findings")

# Sort by score
unique.sort(key=lambda x: x["score"], reverse=True)

# Show findings
print("\n=== TOP FINDINGS ===")
for f in unique[:25]:
    coin_tag = f" [{f['coin']}]" if f.get("coin") else ""
    print(f"  [{f['score']}] {f['type']} — {f['title'][:70]}{coin_tag}")
    print(f"       {f['desc'][:150]}")
    print(f"       Source: {f['source']}")
    print()

# Filter for meaningful
meaningful = [f for f in unique if f["score"] >= 40 or f.get("coin")]

if not meaningful:
    print("\n[SILENT]")
    print("No significant findings to report.")
    sys.exit(0)

# Build final message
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
