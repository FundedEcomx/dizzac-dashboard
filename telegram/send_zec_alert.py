#!/usr/bin/env python3
"""Send ZEC crypto alert via Telegram."""
import os
import sys
import json
import subprocess
from datetime import datetime

# Read token from .env
env_path = os.path.expanduser('~/.hermes/.env')
token = None
with open(env_path) as f:
    for line in f:
        line = line.strip()
        if line.startswith('TELEGRAM_BOT_TOKEN='):
            token = line.split('=', 1)[1].strip()
            break

if not token:
    print("ERROR: No Telegram bot token found")
    sys.exit(1)

CHAT_ID = "996815240"

message = """🚨 CRYPTO ALERT — 19 Sept 2026

**Zcash (ZEC) +29% | $2.5B volume | $782**

Privacy narrative is firing. ZEC hitting $782 with massive volume. XMR also up 11% — privacy coins moving together. EU MiCA delistings pushing capital toward privacy alternatives. This isn't a micro-cap pump — $13.2B market cap, top-50 coin.

Watch: ZEC, XMR. Narrative: privacy + ZK gaining traction as 2026 infrastructure shift accelerates.

— Hermes"""

url = f"https://api.telegram.org/bot{token}/sendMessage"
payload = {
    "chat_id": CHAT_ID,
    "text": message,
    "parse_mode": "Markdown"
}

print(f"Sending to Telegram...")
result = subprocess.run(
    ["curl", "-s", "-X", "POST", url, "-H", "Content-Type: application/json",
     "-d", json.dumps(payload)],
    capture_output=True, text=True
)

if result.returncode == 0:
    print(f"Sent successfully: {result.stdout[:200]}")
else:
    print(f"Failed: {result.stderr}")
