#!/usr/bin/env python3
"""Send morning greeting to Telegram via direct API call with proper DNS."""
import json
import socket
import urllib.request
import urllib.parse

# Read token from .env
with open("/Users/DylansTemple/.hermes/.env") as f:
    token = None
    for line in f:
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.strip().split("=", 1)[1]
            break

if not token:
    print("ERROR: No TELEGRAM_BOT_TOKEN found")
    exit(1)

print(f"Token loaded ({len(token)} chars)")

# Message
msg = """GM
Wednesday 30 Sep 2026

HIGH ROI TODAY
• **Shift day — 6am at Asda.** Train 5:29am, boots + high-vis + gloves + hat + 2L water. Smoothie 1500 cal. OT if offered. Post-shift gym if energy holds.
• **PT course — Module 4 tonight.** Unit 1, 3 of 9 done, 6 to go. End of September target is tight. One module this evening after shift = 1-2 hrs. Knock it out and you're at 4/9.
• **Crypto — overnight scan landed 10 findings at 23:31.** TAO AI infrastructure narrative + ETF pending is the one to watch. ZEC privacy re-igniting. TON Telegram integration. RWA tokenized treasuries. Skim the alerts.log when you wake up properly — TAO is the flag to follow today.

MEDIUM ROI
• **Meal prep check.** Batch cook was Sunday/Monday. If it's done, pack tonight for Thursday shift. If not, sort it now — beef + rice + cheese + veg, 3-4 days.
• **Pack food tonight for tomorrow (Thursday).** Same routine as Tuesday night.

LOW ROI
• Bike lock check, gear ready by the door. Bed by midnight.

First move: Pack tonight's food for Thursday shift, then crack open Module 4 after you get back from the shift at 3pm."""

chat_id = "996815240"

# Force DNS resolution via system resolver
socket.setdefaulttimeout(10)

data = json.dumps({
    "chat_id": chat_id,
    "text": msg,
    "parse_mode": "Markdown",
}).encode("utf-8")

# Try with explicit socket creation
import http.client

# Create connection with explicit DNS
conn = http.client.HTTPSConnection("api.telegram.org", timeout=10)
url_path = f"/bot{token}/sendMessage"
headers = {"Content-Type": "application/json"}

try:
    conn.request("POST", url_path, body=data, headers=headers)
    response = conn.getresponse()
    body = response.read().decode("utf-8")
    result = json.loads(body)
    if result.get("ok"):
        print(f"SUCCESS: message_id={result['result']['message_id']}")
    else:
        print(f"TELEGRAM ERROR: {result.get('description', 'unknown')}")
    conn.close()
except Exception as e:
    print(f"FAILED: {e}")
    import traceback
    traceback.print_exc()
