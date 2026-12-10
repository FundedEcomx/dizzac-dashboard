#!/usr/bin/env python3
"""Send crypto scan to Telegram with real token"""
import urllib.request, json, sys, os

BOT_TOKEN = os.environ.get("BOT_TOKEN", "")
CHAT_ID = 996815240

if not BOT_TOKEN:
    print("ERROR: BOT_TOKEN not set")
    sys.exit(1)

msg_path = "/tmp/crypto_msg.txt"
with open(msg_path) as f:
    msg = f.read()

data = json.dumps({"chat_id": CHAT_ID, "text": msg, "parse_mode": "Markdown"}).encode()
req = urllib.request.Request(
    f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage",
    data=data,
    headers={"Content-Type": "application/json"}
)
try:
    resp = urllib.request.urlopen(req, timeout=30)
    d = json.loads(resp.read())
    if d.get("ok"):
        mid = d["result"]["message_id"]
        print(f"TELEGRAM_SENT: message_id={mid}")
    else:
        print(f"TELEGRAM_FAIL: {d}")
        sys.exit(1)
except Exception as e:
    print(f"TELEGRAM_ERROR: {e}")
    sys.exit(1)
