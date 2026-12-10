#!/usr/bin/env python3
"""Send the Saturday check-in voice note via Telegram."""
import os
import subprocess
import json

# Read token from .env
env_path = os.path.expanduser("~/.hermes/.env")
token = None
with open(env_path) as f:
    for line in f:
        line = line.strip()
        if line.startswith("TELEGRAM_BOT_TOKEN=") and not line.startswith("#"):
            token = line.split("=", 1)[1].strip()
            break

if not token:
    print("FAIL: No TELEGRAM_BOT_TOKEN found in .env")
    exit(1)

voice_path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/voice-notes/checkin_saturday_19sept.mp3"
chat_id = "996815240"

cmd = [
    "curl", "-s", "-X", "POST",
    f"https://api.telegram.org/bot{token}/sendVoice",
    "-F", f"chat_id={chat_id}",
    "-F", f"voice=@{voice_path}",
    "-F", "caption=Daily check-in — Saturday 19 Sept"
]

print(f"Sending voice note to Telegram chat {chat_id}...")
result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)

try:
    resp = json.loads(result.stdout)
    if resp.get("ok"):
        print(f"SUCCESS: Voice note sent. Telegram update_id={resp.get('result',{}).get('update_id')}")
    else:
        print(f"FAIL: Telegram API error {resp.get('error_code')}: {resp.get('description')}")
        exit(1)
except json.JSONDecodeError:
    print(f"FAIL: Unexpected response: {result.stdout[:200]}")
    exit(1)
