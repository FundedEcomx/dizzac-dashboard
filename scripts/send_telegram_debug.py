#!/usr/bin/env python3
"""Send crypto scan to Telegram with debug output."""
import json
import subprocess
import sys

# Load message
with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/telegram_message.txt") as f:
    message = f.read()

# Load token
with open("/Users/DylansTemple/.hermes/.env") as f:
    for line in f:
        line = line.strip()
        if line.startswith("TELEGRAM_BOT_TOKEN=") and not line.startswith("#"):
            token = line.split("=", 1)[1].strip()
            break

print(f"Token: {token}")
print(f"Token length: {len(token)}")
print(f"Message length: {len(message)} chars")

CHAT_ID = "996815240"
url = f"https://api.telegram.org/bot{token}/sendMessage"
print(f"URL: {url[:50]}...")

# Build payload as file to avoid shell escaping issues
payload = json.dumps({
    "chat_id": CHAT_ID,
    "text": message,
    "parse_mode": "Markdown",
    "disable_web_page_preview": True
})

# Write payload to temp file
with open("/tmp/tg_payload.json", "w") as f:
    f.write(payload)

# Use curl with --data-binary from file
result = subprocess.run(
    ["curl", "-s", "-X", "POST", url,
     "-H", "Content-Type: application/json",
     "--data-binary", "@/tmp/tg_payload.json"],
    capture_output=True, text=True, timeout=30
)

print(f"Curl exit code: {result.returncode}")
print(f"Curl stdout: {result.stdout[:500]}")
print(f"Curl stderr: {result.stderr[:500]}")
print(f"Curl returncode: {result.returncode}")
