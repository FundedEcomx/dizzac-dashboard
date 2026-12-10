#!/usr/bin/env python3
"""Send crypto scan alerts (split into parts if needed)."""
import os, sys, json, subprocess
from datetime import datetime

env_path = os.path.expanduser("~/.hermes/.env")
token = None
with open(env_path) as f:
    for line in f:
        line = line.strip()
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.split("=", 1)[1].strip()
            break

if not token:
    print("ERROR: No Telegram bot token found")
    sys.exit(1)

CHAT_ID = "996815240"

with open("/tmp/crypto_alert.txt") as f:
    text = f.read()

# Split into parts (Telegram limit ~4096 chars, but safer at ~3500)
max_len = 3500
parts = []
while len(text) > max_len:
    # Find a good split point near max_len
    split_at = text.rfind("\n", 0, max_len)
    if split_at == -1:
        split_at = max_len
    parts.append(text[:split_at])
    text = text[split_at:].lstrip("\n")
parts.append(text)

print(f"Splitting into {len(parts)} parts...")

for i, part in enumerate(parts, 1):
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {"chat_id": CHAT_ID, "text": part, "parse_mode": "Markdown"}
    r = subprocess.run(
        ["curl", "-s", "-X", "POST", url, "-H", "Content-Type: application/json",
         "-d", json.dumps(payload)],
        capture_output=True, text=True,
    )
    ok = r.returncode == 0
    print(f"Part {i}/{len(parts)}: [{'OK' if ok else 'FAIL'}] {r.stdout[:200]}")
