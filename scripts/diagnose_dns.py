#!/usr/bin/env python3
"""Try to send greeting using system resolver explicitly."""
import ctypes
import ctypes.util
import json
import os

# Try to load resolver library
print("Attempting DNS resolution via ctypes...")
try:
    # Load libc
    libc = ctypes.CDLL(ctypes.util.find_library("c"), use_errno=True)
    
    # Try getaddrinfo via ctypes
    import socket
    print(f"socket.AF_INET = {socket.AF_INET}")
    print(f"socket.SOCK_STREAM = {socket.SOCK_STREAM}")
    
    # Simple test - try to resolve via subprocess
    import subprocess
    result = subprocess.run(["scutil", "--dns"], capture_output=True, text=True)
    print("scutil --dns (first 500 chars):")
    print(result.stdout[:500])
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()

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

print(f"\nToken loaded: {len(token)} chars")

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

# Write message to file for curl to use
with open("/tmp/greeting_msg.txt", "w") as f:
    f.write(msg)

print("Message written to /tmp/greeting_msg.txt")
print(f"Token starts with: {token[:10]}...")
