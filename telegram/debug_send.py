import urllib.request, json

alert = open("/tmp/crypto_alert.txt").read()
print(f"Alert length: {len(alert)}")

# Try a minimal send first
data = json.dumps({"chat_id": 996815240, "text": "test plain"}).encode()
req = urllib.request.Request(
    "https://api.telegram.org/bot8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg/sendMessage",
    data=data,
    headers={"Content-Type": "application/json"}
)
with urllib.request.urlopen(req, timeout=15) as resp:
    print(f"Test send: {json.loads(resp.read().decode()).get('ok')}")

# Now try with actual alert
data2 = json.dumps({"chat_id": 996815240, "text": alert}).encode()
req2 = urllib.request.Request(
    "https://api.telegram.org/bot8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg/sendMessage",
    data=data2,
    headers={"Content-Type": "application/json"}
)
try:
    with urllib.request.urlopen(req2, timeout=15) as resp:
        result = json.loads(resp.read().decode())
        print(f"Alert send: {result.get('ok')} — msg_id={result['result']['message_id']}")
except urllib.error.HTTPError as e:
    body = e.read().decode()
    print(f"HTTP 400 body: {body[:500]}")
except Exception as e:
    print(f"Error: {e}")
