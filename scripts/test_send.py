#!/usr/bin/env python3
import os, json, urllib.request

os.environ["TELEGRAM_BOT_TOKEN"] = "874941...hog8"
token = os.environ.get("TELEGRAM_BOT_TOKEN", "")
chat_id = "996815240"

msg = """Crypto scan — Sun 27 Sep 2026, 17:13 UTC

Nothing notable this scan.

Back in 30 minutes.

— Hermes"""

url = f"https://api.telegram.org/bot{token}/sendMessage"
data = json.dumps({"chat_id": chat_id, "text": msg, "parse_mode": "Markdown"}).encode()
req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        result = json.loads(resp.read().decode())
        print("SENT:", result.get("ok"), result.get("result", {}).get("message_id"))
except Exception as e:
    print("ERROR:", e)
