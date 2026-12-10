#!/usr/bin/env python3
"""Send today's crypto narrative alert to Sir via Telegram."""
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
ts = datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")

alert = f"""🔍 *Crypto Narrative Scan — {ts}*

ZEC *volume spike* — $1.8B 24h volume, +6.6% to $1,576. Privacy/ZK narrative clearly heating up; XMR also +7.2% confirming the rotation. *Watchlist coin.*

TAO holding firm — +6.0% on $315M volume. AI×Crypto narrative steady; no fresh break but strength holding.

Broad market: BTC +4%, ETH +5%, SOL +5% — risk-on day, Senate CLARITY Act vote in play as potential catalyst. BR +21% on $95M across 10 exchanges (DeFi pulse).

— Hermes"""

url = f"https://api.telegram.org/bot{token}/sendMessage"
payload = {"chat_id": CHAT_ID, "text": alert, "parse_mode": "Markdown"}
r = subprocess.run(
    ["curl", "-s", "-X", "POST", url, "-H", "Content-Type: application/json",
     "-d", json.dumps(payload)],
    capture_output=True, text=True
)
print(f"Status: {r.returncode}")
print(f"Response: {r.stdout[:300]}")

log_path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/alerts.log"
with open(log_path, "a") as f:
    f.write(f"\n[{ts}] Narrative scan alert sent: ZEC $1.8B volume +6.6% (privacy/ZK narrative), TAO +6% $315M (AIxCrypto steady), broad market BTC+4%/ETH+5%/SOL+5%, BR +21% $95M.\n")
print(f"Logged to {log_path}")
