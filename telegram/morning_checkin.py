#!/usr/bin/env python3
"""Send morning check-in to Dylan via Telegram."""
import os
import json
import urllib.request

token = os.environ.get("TELEGRAM_BOT_TOKEN", "")
chat_id = "996815240"

if not token:
    print("ERROR: No TELEGRAM_BOT_TOKEN in environment")
    exit(1)

message = (
    "Mornin' Sir ☕\n\n"
    "Just checking in — your Asda shift starts Tuesday 23 Sept (6am, train at 5:29am).\n"
    "Meal prep, gym routine, PT course on the go. Anything new to add, "
    "any progress to record, or any decisions to make before Tuesday?"
)

data = json.dumps({
    "chat_id": chat_id,
    "text": message,
    "parse_mode": "Markdown"
}).encode()

url = f"https://api.telegram.org/bot{token}/sendMessage"
req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})

try:
    with urllib.request.urlopen(req, timeout=15) as resp:
        result = json.loads(resp.read().decode())
        if result.get("ok"):
            msg_id = result["result"].get("message_id", "?")
            print(f"SUCCESS: Message sent. Telegram msg_id={msg_id}")
        else:
            print(f"FAIL: {result.get('description', 'unknown error')}")
            exit(1)
except Exception as e:
    print(f"ERROR: {e}")
    exit(1)
