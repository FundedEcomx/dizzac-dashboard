#!/usr/bin/env python3
"""Send today's crypto narrative alerts to Sir via Telegram."""
import os, sys, json, subprocess
from datetime import datetime

env_path = os.path.expanduser("~/.hermes/.env")
token = None
with open(env_path) as f:
    for line in f:
        line = line.strip()
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.split("=", 1)[1].strip()
            break

if not token:
    print("ERROR: No Telegram bot token found")
    sys.exit(1)

CHAT_ID = "996815240"
ts = datetime.now().strftime("%a %d %b %H:%M")

def send(text):
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {"chat_id": CHAT_ID, "text": text, "parse_mode": "Markdown"}
    r = subprocess.run(
        ["curl", "-s", "-X", "POST", url, "-H", "Content-Type: application/json",
         "-d", json.dumps(payload)],
        capture_output=True, text=True,
    )
    ok = r.returncode == 0
    print(f"[{'OK' if ok else 'FAIL'}] {r.stdout[:200]}")
    return ok

# Alert 1: ZEC volume spike
zec = f"""🔍 *ZEC Volume Spike — Privacy Narrative Firing*

Zcash hitting $1.64B 24h volume (#8 globally), +12.6% to $1,121.83. Privacy/ZK narrative clearly heating up — XMR also +11% confirming the rotation. Derivative ZECFORGE did +2,673% on $715M volume.

*Watchlist coin.* Privacy coins rotating back into focus — worth tracking if ZEC holds $1,100+.

— Hermes"""

# Alert 2: Axiom / ZachXBT insider trading
axiom = f"""🔍 *ZachXBT Exposes Axiom Insider Trading — Story-Driven Event*

ZachXBT dropped a thread exposing Axiom Exchange (Solana trading platform, YC W25, $390M+ revenue) — employees abused internal wallet-tracking tools for insider trading. Senior BD employee Broox Bauer (@WheresBroox) recorded claiming he could track ANY user via ref code/wallet/UID. Shared Google Sheets mapping targeted trader wallets. Axiom removed tool access, investigating.

*Polymarket drama:* $38.1M volume on the "which firm will ZachXBT expose" contract. Insiders bet on Axiom hours before the reveal — one wallet turned $59.8K into $109K in 3 hours. Another netted $411K on $65.8K at 13.8% odds.

Story-driven event — ZachXBT + insider trading + Solana ecosystem + Polymarket insider betting. Watch impact on Solana memecoin trading confidence. Watchlist: Axiom.

— Hermes"""

print(f"--- Crypto alerts — {ts} ---\n")
print("Sending ZEC alert...")
send(zec)
print("\nSending Axiom/ZachXBT alert...")
send(axiom)

# Log to alerts.log
log_path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/alerts.log"
with open(log_path, "a") as f:
    f.write(f"\n[{ts}] ZEC alert sent: $1.64B volume, +12.6% to $1,121.83 — privacy/ZK narrative firing, XMR +11% confirming, ZECFORGE +2,673%.\n")
    f.write(f"[{ts}] Axiom/ZachXBT alert sent: insider trading expose — Broox Bauer, Solana platform $390M+ rev, Polymarket $38.1M volume, insiders betting before reveal.\n")
print(f"\nLogged to {log_path}")
