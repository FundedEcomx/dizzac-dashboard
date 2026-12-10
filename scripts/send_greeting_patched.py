#!/usr/bin/env python3
"""Try to send greeting using patched DNS resolver."""
import socket
import json
import subprocess
import urllib.request

# Monkey-patch getaddrinfo to use 'host' command as fallback
original_getaddrinfo = socket.getaddrinfo

def patched_getaddrinfo(host, port, *args, **kwargs):
    try:
        result = subprocess.run(['host', host], capture_output=True, text=True, timeout=5)
        if result.returncode == 0:
            for line in result.stdout.split('\n'):
                if 'has address' in line:
                    ip = line.split('has address')[1].strip()
                    return [(socket.AF_INET, socket.SOCK_STREAM, 6, '', (ip, port))]
    except:
        pass
    return original_getaddrinfo(host, port, *args, **kwargs)

socket.getaddrinfo = patched_getaddrinfo

# Test DNS
print("Testing patched DNS...")
try:
    info = socket.getaddrinfo('api.telegram.org', 443)
    print(f"Resolved: {info}")
except Exception as e:
    print(f"DNS still failed: {e}")
    exit(1)

# Read token
with open("/Users/DylansTemple/.hermes/.env") as f:
    token = None
    for line in f:
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.strip().split("=", 1)[1]
            break

if not token:
    print("No token")
    exit(1)

print(f"Token: {len(token)} chars")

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

data = json.dumps({"chat_id": "996815240", "text": msg, "parse_mode": "Markdown"}).encode()

try:
    req = urllib.request.Request(
        f"https://api.telegram.org/bot{token}/sendMessage",
        data=data,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        result = json.loads(resp.read().decode())
        if result.get("ok"):
            print(f"SUCCESS: message_id={result['result']['message_id']}")
        else:
            print(f"TELEGRAM ERROR: {result.get('description')}")
except Exception as e:
    print(f"FAILED: {e}")
    import traceback
    traceback.print_exc()
