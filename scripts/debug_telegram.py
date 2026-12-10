#!/usr/bin/env python3
"""Debug Telegram send."""
import urllib.request, json, os

with open("scripts/crypto_message.txt") as f:
    message = f.read().strip()

token = "8749417922...hog8"
chat_id = "996815240"
url = f"https://api.telegram.org/bot{token}/sendMessage"

# Try with parse_mode removed first
data = json.dumps({
    "chat_id": chat_id,
    "text": message,
}).encode()
req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        result = json.loads(resp.read().decode())
        print("RESULT:", json.dumps(result, indent=2))
except Exception as e:
    print(f"FAILED: {e}")
