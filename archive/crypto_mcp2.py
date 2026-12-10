#!/usr/bin/env python3
"""Crypto Monitor - proper MCP client v2"""
import json
import subprocess
import sys
from datetime import datetime, timezone

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]

ALL_QUERIES = [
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

class MCPSession:
    def __init__(self):
        self.proc = None
        self.next_id = 1
        self._start()
    
    def _start(self):
        self.proc = subprocess.Popen(
            [
                "/Users/DylansTemple/.hermes/hermes-agent/venv/bin/python",
                "-m", "agent.transports.hermes_tools_mcp_server",
                "--verbose"
            ],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        # Send initialize
        self._send({
            "jsonrpc": "2.0",
            "id": self.next_id,
            "method": "initialize",
            "params": {
                "protocolVersion": "2024-10-07",
                "capabilities": {},
                "clientInfo": {"name": "crypto-monitor", "version": "1.0"}
            }
        })
        self.next_id += 1
        
        # Read response
        resp = self._read()
        print(f"Init response: {resp is not None}", file=sys.stderr)
        
        # Send initialized notification
        self._send({
            "jsonrpc": "2.0",
            "method": "notifications/initialized",
            "params": {}
        })
    
    def _send(self, msg):
        self.proc.stdin.write(json.dumps(msg) + "\n")
        self.proc.stdin.flush()
    
    def _read(self):
        line = self.proc.stdout.readline()
        if not line:
            return None
        try:
            return json.loads(line)
        except:
            return None
    
    def call_tool(self, tool_name, arguments):
        msg = {
            "jsonrpc": "2.0",
            "id": self.next_id,
            "method": "tools/call",
            "params": {
                "name": tool_name,
                "arguments": arguments
            }
        }
        self.next_id += 1
        self._send(msg)
        return self._read()
    
    def close(self):
        if self.proc:
            self.proc.terminate()
            self.proc.wait()

print("🚀 Crypto Monitor starting", flush=True)
print(f"Time: {datetime.now(timezone.utc).strftime('%H:%M UTC')}", flush=True)
print(f"Watchlist: {WATCHLIST}", flush=True)
print(f"Total queries: {len(ALL_QUERIES)}", flush=True)
print()

session = MCPSession()
all_findings = []

for i, (qtype, q) in enumerate(ALL_QUERIES, 1):
    print(f"[{i}/{len(ALL_QUERIES)}] ({qtype}) {q[:70]}...", flush=True)
    try:
        result = session.call_tool("web_search", {"query": q, "limit": 5})
        
        if result and "result" in result:
            # result["result"] is already a string from the tool handler
            result_str = result["result"]
            if isinstance(result_str, str):
                try:
                    data = json.loads(result_str)
                    items = data.get("data", {}).get("web", [])
                    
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
                                "type": qtype
                            }
                            all_findings.append(finding)
                            print(f"    → SCORE {score}: {title[:60]}", flush=True)
                except json.JSONDecodeError as e:
                    print(f"    ⚠ JSON error: {e} | result: {result_str[:100]}", flush=True)
            else:
                print(f"    ⚠ Unexpected result type: {type(result_str)}", flush=True)
                print(f"    Result: {result_str}", flush=True)
    except Exception as e:
        print(f"    ⚠ Error: {e}", flush=True)

session.close()

# Deduplicate
seen = set()
unique = []
for f in all_findings:
    key = f"${f['title'].lower()}$"
    if key not in seen:
        seen.add(key)
        unique.append(f)

print(f"\n📊 Found {len(unique)} potential findings", flush=True)
unique.sort(key=lambda x: x["score"], reverse=True)

print("\n=== TOP FINDINGS ===", flush=True)
for f in unique[:25]:
    coin_tag = f" [{f['coin']}]" if f.get("coin") else ""
    print(f"  [{f['score']}] {f['type']} — {f['title'][:70]}{coin_tag}", flush=True)
    print(f"       {f['desc'][:150]}", flush=True)
    print(f"       Source: {f['source']}", flush=True)
    print(flush=True)

meaningful = [f for f in unique if f["score"] >= 40 or f.get("coin")]

if not meaningful:
    print("\n[SILENT]", flush=True)
    print("No significant findings to report.", flush=True)
    sys.exit(0)

now = datetime.now(timezone.utc)
date_str = now.strftime("%A %d %B %Y")
time_str = now.strftime("%H:%M UTC")

print("\n" + "="*60, flush=True)
print("FINAL MESSAGE:", flush=True)
print("="*60, flush=True)
print(f"\nCrypto scan — {date_str}, {time_str}\n", flush=True)

emojis = ["🔍", "📊", "⚡", "🪙", "📈"]
for i, f in enumerate(meaningful, 1):
    emoji = emojis[(i-1) % len(emojis)]
    coin_tag = f" {f['coin']}" if f.get("coin") else ""
    print(f"{i}. {emoji} **{f['title'][:75]}{coin_tag}**", flush=True)
    print(f"   What: {f['desc'][:200]}", flush=True)
    print(f"   Why it's running: Score {f['score']} — significant market narrative/move", flush=True)
    print(f"   Source: {f['source']}", flush=True)
    print(flush=True)

print("\nBack in 30 minutes.\n— Hermes", flush=True)
print(f"\n📱 TOTAL FINDINGS: {len(meaningful)}", flush=True)
