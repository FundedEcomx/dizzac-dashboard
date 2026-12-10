#!/usr/bin/env python3
import os

# Read the .env file to get the token
env_path = "/Users/DylansTemple/.hermes/.env"
with open(env_path) as f:
    for line in f:
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.strip().split("=", 1)[1]
            print(f"Found token, length: {len(token)}")
            # Export it
            os.environ["TELEGRAM_BOT_TOKEN"] = token
            break
    else:
        print("Token not found")
        exit(1)

# Now import and run the greeting sender
import sys
sys.path.insert(0, "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts")

# Build the greeting message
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

import json
import urllib.request

TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
CHAT_ID = "996815240"

data = json.dumps({
    "chat_id": CHAT_ID,
    "text": msg,
    "parse_mode": "Markdown",
}).encode()

url = f"https://api.telegram.org/bot{TOKEN}/sendMessage"
req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})

try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        result = json.loads(resp.read().decode())
        if result.get("ok"):
            print(f"Sent OK — message_id: {result['result']['message_id']}")
        else:
            print(f"Error: {result.get('description')}")
except Exception as e:
    print(f"Failed: {e}")
