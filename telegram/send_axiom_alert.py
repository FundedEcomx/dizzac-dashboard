#!/usr/bin/env python3
"""Send the Axiom narrative alert via Telegram — standalone, reads token from .env."""

import os
import json
import subprocess
from datetime import datetime

WORKSPACE = "/Users/DylansTemple/Desktop/Dizzac-Workspace"
LOG_PATH = os.path.join(WORKSPACE, "scripts", "alerts.log")
ENV_PATH = os.path.expanduser("~/.hermes/.env")

def get_token():
    with open(ENV_PATH) as f:
        for line in f:
            line = line.strip()
            if line.startswith("TELEGRAM_BOT_TOKEN=") and not line.startswith("#"):
                return line.split("=", 1)[1]
    return None

TOKEN = get_token()
CHAT_ID = "996815240"

TIMESTAMP = datetime.now().strftime("%Y-%m-%d %H:%M")

ALERT_TEXT = (
    "🔍 *Crypto Narrative Alert — Sat 19 Sept 2026, " + TIMESTAMP[11:] + "*"
    "\n\n"
    "*_ZachXBT exposes Axiom insider trading scandal_*"
    "\n\n"
    "Blockchain investigator ZachXBT has published a detailed report accusing employees at _Axiom_ — "
    "the YC-backed Solana trading terminal that's pulled in $390M+ in revenue — of abusing internal tools "
    "to spy on user wallet data and conduct insider trades."
    "\n\n"
    "• Named suspect: Broox Bauer (@WheresBroox), senior BD employee based in NY"
    "\n"
    "• Audio recordings: Bauer claiming he could track _any_ Axiom user via ref code, wallet, or UID, "
    "and outlining a plan to help a friend make $200K off the access"
    "\n"
    "• Shared spreadsheets mapping wallets of KOLs and high-profile memecoin traders — multiple named "
    "individuals independently confirmed the wallet data was accurate"
    "\n"
    "• Axiom's response: \"shocked and disappointed,\" removed tool access, investigating"
    "\n\n"
    "*Why it matters:* This isn't a thin allegation — ZachXBT is one of the most respected investigators "
    "in crypto, and the evidence (recordings, on-chain analysis, corroborating wallet lookups) is substantial. "
    "It raises serious questions about platform oversight in crypto trading. Polymarket traders already bet "
    "$38.1M on the outcome, with some walking away with $400K+ profits hours before the public reveal — "
    "including suspicious wallet activity that suggests the leak may have been broader than one employee."
    "\n\n"
    "Watchlist relevance: Axiom is a Solana-native platform — the drama could have knock-on effects for "
    "Solana memecoin trading infrastructure and KOL credibility."
    "\n\n"
    "— Hermes"
)

def send():
    if not TOKEN:
        print(f"[{TIMESTAMP}] [ALERT] ERROR: No Telegram bot token found in {ENV_PATH}")
        return False
    url = f"https://api.telegram.org/bot{TOKEN}/sendMessage"
    payload = {
        "chat_id": CHAT_ID,
        "text": ALERT_TEXT,
        "parse_mode": "Markdown"
    }
    result = subprocess.run(
        ["curl", "-s", "-X", "POST", url,
         "-H", "Content-Type: application/json",
         "-d", json.dumps(payload)],
        capture_output=True, text=True
    )
    success = result.returncode == 0
    print(f"[{TIMESTAMP}] [ALERT] {'SENT' if success else 'FAILED'}: {result.stdout[:200]}")
    return success

def log_to_file(success):
    entry = f"{TIMESTAMP} | Axiom/ZachXBT insider trading alert | {'SENT' if success else 'FAILED'} | {ALERT_TEXT[:120]}...\n"
    with open(LOG_PATH, "a") as f:
        f.write(entry)
    print(f"[{TIMESTAMP}] [ALERT] Logged to {LOG_PATH}")

if __name__ == "__main__":
    ok = send()
    log_to_file(ok)
