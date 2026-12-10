#!/usr/bin/env python3
"""Send crypto alert to Telegram"""
import urllib.request
import urllib.parse
import json

# Read the alert file
with open("/tmp/crypto_alert.txt", "r") as f:
    text = f.read()

# Use the actual bot token from the crypto_monitor.py script
# The script shows: TELEGRAM_BOT = "8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg"
# But we need the real token - let's check config
import os
bot_token = os.environ.get("TELEGRAM_BOT_TOKEN", "8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg")

# Build the URL with proper token
url = f"https://api.telegram.org/bot{bot_token}/sendMessage"

data = json.dumps({
    "chat_id": 996815240,
    "text": text.replace("\n", "\\n"),
    "parse_mode": "Markdown"
}).encode()

req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})

try:
    with urllib.request.urlopen(req, timeout=30) as response:
        result = json.loads(response.read().decode())
        if result.get("ok"):
            print("✅ Telegram message sent successfully")
            print(f"Message ID: {result.get('result', {}).get('message_id')}")
        else:
            print(f"❌ Failed: {result.get('description', 'Unknown error')}")
except urllib.error.HTTPError as e:
    print(f"❌ HTTP Error: {e.code} - {e.reason}")
    print(f"Response: {e.read().decode()[:200]}")
except Exception as e:
    print(f"❌ Error: {e}")
