import urllib.request, json

alert = open("/tmp/crypto_alert.txt").read()
data = json.dumps({"chat_id": 996815240, "text": alert, "parse_mode": "Markdown"}).encode()
req = urllib.request.Request(
    "https://api.telegram.org/bot8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg/sendMessage",
    data=data,
    headers={"Content-Type": "application/json"}
)
with urllib.request.urlopen(req, timeout=15) as resp:
    result = json.loads(resp.read().decode())
    if result.get("ok"):
        print(f"OK msg_id={result['result']['message_id']}")
    else:
        print(f"FAIL: {result.get('description', 'unknown')}")
