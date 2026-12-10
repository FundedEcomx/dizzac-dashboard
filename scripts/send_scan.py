#!/usr/bin/env python3
import os, json, urllib.request, sys

TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '')
TELEGRAM_CHAT_ID = '996815240'

with open('scripts/crypto_scan_20260930_0945.txt', 'r') as f:
    text = f.read()

url = f'https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage'
data = json.dumps({
    'chat_id': TELEGRAM_CHAT_ID,
    'text': text,
    'parse_mode': 'Markdown',
}).encode()

req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'})
with urllib.request.urlopen(req, timeout=15) as resp:
    result = json.loads(resp.read().decode())
    if result.get('ok'):
        print(f'Sent OK — msg_id: {result["result"]["message_id"]}')
    else:
        print(f'Error: {result.get("description")}')
