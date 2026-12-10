#!/usr/bin/env python3
"""Send the crypto scan message to Telegram."""
import urllib.request, json, os

with open("scripts/crypto_message.txt") as f:
    message = f.read().strip()

token = os.environ.get("TELEGRAM_BOT_TOKEN", "")
chat_id = "996815240"

if not token:
    print("NO TELEGRAM_BOT_TOKEN — skipping send")
    print(f"Message ready ({len(message)} chars):")
    print(message)
else:
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    data = json.dumps({
        "chat_id": chat_id,
        "text": message,
        "parse_mode": "Markdown",
    }).encode()
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            result = json.loads(resp.read().decode())
            if result.get("ok"):
                print(f"TELEGRAM SENT — msg_id: {result['result']['message_id']}")
            else:
                print(f"TELEGRAM ERROR: {result.get('description', 'unknown')}")
    except Exception as e:
        print(f"FAILED: {e}")
