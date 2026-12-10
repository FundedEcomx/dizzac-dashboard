#!/usr/bin/env python3
"""Crypto narrative alert sender — reads token from ~/.hermes/.env."""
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

# Alert 1: ZEC
zec = f"""🔍 *ZEC Record Run — Paradigm Endorsement*

Zcash hit an all-time high of ~$1,369, up 23% in 24h. Paradigm co-founder Matt Huang publicly disclosed the firm owns ZEC, calling it 'a private complement to Bitcoin.'

ZEC holders just voted for faster transactions + Bitcoin-style halvings. A November upgrade targets 3x faster private payments.

*Why it matters:* Top-tier VC validation for a privacy coin. ZEC is on your watchlist — narrative + catalyst combo opening moves.

— Hermes"""

# Alert 2: SEC tokenized stocks / RWA
sec = f"""🔍 *SEC Opens Door to Tokenized Stocks*

The SEC just issued a 5-year 'innovation exemption' — qualifying platforms can now offer onchain trading of tokenized U.S. stocks without registering as securities exchanges. Circle's Arc (BlackRock, Visa, Mastercard, DTCC as validators) went live Wednesday.

*Why it matters:* Real stocks on blockchain is the RWA narrative's biggest infrastructure play. Both SEC and CFTC are shipping rules under existing authority after the Clarity Act stalled — the regulatory pathway is open, not closed.

— Hermes"""

print(f"--- Crypto alerts — {ts} ---")
print()
print("Sending ZEC alert...")
send(zec)
print()
print("Sending SEC/RWA alert...")
send(sec)

# Log to alerts.log
log_path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/alerts.log"
with open(log_path, "a") as f:
    f.write(f"\n[{ts}] ZEC alert sent: Paradigm endorsement, ATH $1,369 (+23%)\n")
    f.write(f"[{ts}] SEC/RWA alert sent: tokenized stocks innovation exemption, Circle Arc launch\n")
print(f"\nLogged to {log_path}")
