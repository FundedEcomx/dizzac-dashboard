#!/usr/bin/env python3
import json, urllib.request, os

BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg")
message = "Hey Dylan 👋 Quick check-in — Asda starts Tue 23 Sept (6am-2pm). Anything to update or work on? Job prep, meal prep, gym, PT course — let me know if there's progress to record or anything new to add."

url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage"
data = json.dumps({"chat_id": CHAT_ID, "text": message, "parse_mode": "Markdown"}).encode()
req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        result = json.loads(resp.read().decode())
        print("OK" if result.get("ok") else f"Error: {result.get('description')}")
except Exception as e:
    print(f"Failed: {e}")
