#!/usr/bin/env python3
import urllib.request, json

with open("/Users/DylansTemple/.hermes/.env") as f:
    for line in f:
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.strip().split("=", 1)[1]
            break

chat_id = "996815240"
url = f"https://api.telegram.org/bot{token}/sendMessage"
msg = "Hey Dylan — quick 4h check-in. Asda starts Tue 23 Sept, 6am-2pm. Anything new to add or progress to record? Job prep, meal prep, gym routine, PT course — let me know."

data = json.dumps({"chat_id": chat_id, "text": msg, "parse_mode": "Markdown"}).encode()
req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
with urllib.request.urlopen(req, timeout=15) as resp:
    result = json.loads(resp.read().decode())
    print("SENT" if result.get("ok") else f"ERROR: {result.get('description')}")
