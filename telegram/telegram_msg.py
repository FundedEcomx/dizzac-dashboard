#!/usr/bin/env python3
"""Send crypto scan to Telegram"""
import urllib.request, json, os, sys

CHAT_ID = 996815240
BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "8749417922:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg")

msg_path = sys.argv[1] if len(sys.argv) > 1 else "/tmp/crypto_msg.txt"

with open(msg_path) as f:
    msg = f.read()

data = json.dumps({"chat_id": CHAT_ID, "text": msg, "parse_mode": "Markdown"}).encode()

req = urllib.request.Request(
    f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage",
    data=data,
    headers={"Content-Type": "application/json"}
)
resp = urllib.request.urlopen(req, timeout=15)
d = json.loads(resp.read())
if d.get("ok"):
    mid = d.get("result", {}).get("message_id")
    print(f"TELEGRAM_SENT: ok message_id={mid}")
else:
    print(f"TELEGRAM_FAIL: {d.get('error_code')}: {d.get('description')}")
