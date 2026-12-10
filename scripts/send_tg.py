import urllib.request, urllib.parse, json, ssl

text = open('/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/crypto_scan_20260930_1035.txt').read()

with open('/Users/DylansTemple/.hermes/profiles/crypto/.env') as f:
    env = f.read()

token = None
for line in env.split('\n'):
    if line.startswith('TELEGRAM_BOT_TOKEN='):
        token = line.split('=')[1].strip()
        break

chat_id = '996815240'
url = 'https://api.telegram.org/bot' + token + '/sendMessage'
data = urllib.parse.urlencode({'chat_id': chat_id, 'text': text, 'disable_web_page_preview': '1'}).encode()
req = urllib.request.Request(url, data=data)

ctx = ssl.create_default_context()
resp = json.loads(urllib.request.urlopen(req, timeout=15, context=ctx).read())
print(json.dumps(resp, indent=2))
