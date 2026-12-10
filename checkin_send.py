#!/usr/bin/env python3
import os, urllib.request, json

token = os.environ.get('TELEGRAM_BOT_TOKEN', '')
if not token or token == '***':
    print('FAIL: TELEGRAM_BOT_TOKEN not set or masked')
    exit(1)

chat_id = '996815240'
msg = 'Hey Dylan 👋 Quick check-in. Asda kicks off Tuesday 23 Sept (6am–2pm). Any updates on job prep, meal prep, gym routine, or the PT course? Anything new to add or progress to record?'

data = json.dumps({'chat_id': chat_id, 'text': msg, 'parse_mode': 'Markdown'}).encode()
req = urllib.request.Request(f'https://api.telegram.org/bot{token}/sendMessage', data=data, headers={'Content-Type': 'application/json'})
try:
    with urllib.request.urlopen(req, timeout=15) as resp:
        result = json.loads(resp.read().decode())
        if result.get('ok'):
            print(f'OK message_id={result["result"]["message_id"]}')
        else:
            print(f'FAIL: {result.get("description")}')
except Exception as e:
    print(f'FAIL: {e}')
