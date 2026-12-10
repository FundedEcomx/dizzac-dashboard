#!/usr/bin/env python3
"""Send the crypto scan message to Telegram."""
import json, subprocess, sys

# Load the message
with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/telegram_message.txt") as f:
    message = f.read()

# Load bot token from .env
env_path = "/Users/DylansTemple/.hermes/.env"
token = None
with open(env_path) as f:
    for line in f:
        line = line.strip()
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.split("=", 1)[1].strip()
            break

if not token:
    print("ERROR: No TELEGRAM_BOT_TOKEN found in .env")
    sys.exit(1)

print(f"Token found: {token[:20]}...")
print(f"Message length: {len(message)} chars")

CHAT_ID = "996815240"
url = f"https://api.telegram.org/bot{token}/sendMessage"

payload = json.dumps({
    "chat_id": CHAT_ID,
    "text": message,
    "parse_mode": "Markdown",
    "disable_web_page_preview": True
})

result = subprocess.run(
    ["curl", "-s", "-X", "POST", url,
     "-H", "Content-Type: application/json",
     "-d", payload],
    capture_output=True, text=True, timeout=15
)

response = json.loads(result.stdout)
if response.get("ok"):
    msg_id = response["result"]["message_id"]
    print(f"✅ Sent to Telegram! Message ID: {msg_id}")
    print(f"Chat: {CHAT_ID}")
else:
    print(f"❌ Failed: {response.get('description', 'unknown')}")
    sys.exit(1)

# Log it
log_path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/alerts.log"
from datetime import datetime
ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
with open(log_path, "a") as f:
    f.write(f"[{ts}] Crypto scan sent: {len(message)} chars, 6 findings — ZEC, STONK, TAO, Memecoins, TON, BTC ETFs\n")
print(f"Logged to {log_path}")
