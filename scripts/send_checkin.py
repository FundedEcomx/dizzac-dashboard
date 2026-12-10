#!/usr/bin/env python3
import urllib.request, json

# Read token from .env
token = None
with open('/Users/DylansTemple/.hermes/.env') as f:
    for line in f:
        if line.startswith('TELEGRAM_BOT_TOKEN=') and not line.startswith('#'):
            token = line.strip().split('=', 1)[1]
            break

if not token:
    print('FAIL: No TELEGRAM_BOT_TOKEN found')
    exit(1)

chat_id = '996815240'
url = f'https://api.telegram.org/bot{token}/sendMessage'

msg = 'Hey Dylan — quick check-in. Asda kicks off Tue 23 Sept (6am-2pm). Any updates on job prep, meal prep, gym routine, or the PT course? Also — your security course is 28 Sept-2 Oct (ends today). The draft to Aleks is in notes/aleks-message-draft.md, unsent. Anything new to add or progress to record?'

data = json.dumps({'chat_id': chat_id, 'text': msg, 'parse_mode': 'Markdown'}).encode()
req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'})
try:
    with urllib.request.urlopen(req, timeout=15) as resp:
        result = json.loads(resp.read().decode())
        if result.get('ok'):
            print(f'OK message_id={result["result"]["message_id"]}')
        else:
            print(f'FAIL: {result.get("description")}')
except Exception as e:
    print(f'FAIL: {e}')
