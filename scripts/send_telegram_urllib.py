#!/usr/bin/env python3
"""Send crypto scan to Telegram via urllib."""
import json
import urllib.request
import sys

# Load message
with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/telegram_message.txt") as f:
    message = f.read()

# Load token
with open("/Users/DylansTemple/.hermes/.env") as f:
    for line in f:
        line = line.strip()
        if line.startswith("TELEGRAM_BOT_TOKEN=") and not line.startswith("#"):
            token = line.split("=", 1)[1].strip()
            break

print(f"Token: {token}")
print(f"Token length: {len(token)}")
print(f"Message length: {len(message)} chars")

CHAT_ID = "996815240"
url = f"https://api.telegram.org/bot{token}/sendMessage"

payload = json.dumps({
    "chat_id": CHAT_ID,
    "text": message,
    "parse_mode": "Markdown",
    "disable_web_page_preview": True
}).encode("utf-8")

print(f"Sending to Telegram...")
print(f"URL: {url[:60]}...")

req = urllib.request.Request(
    url,
    data=payload,
    headers={"Content-Type": "application/json"},
    method="POST"
)

try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        body = resp.read().decode("utf-8")
        print(f"Response: {body[:500]}")
        data = json.loads(body)
        if data.get("ok"):
            msg_id = data["result"]["message_id"]
            print(f"✅ Sent! Message ID: {msg_id}")
            # Log it
            from datetime import datetime
            ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/alerts.log", "a") as f:
                f.write(f"[{ts}] Crypto scan sent: {len(message)} chars, 10 findings\n")
            print("Logged to alerts.log")
        else:
            print(f"❌ Failed: {data.get('description', 'unknown')}")
            sys.exit(1)
except Exception as e:
    print(f"❌ Error: {e}")
    sys.exit(1)
