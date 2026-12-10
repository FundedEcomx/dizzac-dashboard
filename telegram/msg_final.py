#!/usr/bin/env python3
import urllib.request, json

BOT_TOKEN = "8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg"
CHAT_ID = 996815240

with open("/tmp/crypto_msg.txt") as f:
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
