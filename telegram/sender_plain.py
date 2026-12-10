import urllib.request, json

with open("/tmp/crypto_alert.txt", "r") as f:
    alert = f.read()

# Try HTML parse mode instead — far fewer escaping issues
html = alert.replace("*", "<b>").replace("*", "</b>")  # won't work cleanly

# Actually, just use plain text — no parse_mode
data = json.dumps({"chat_id": 996815240, "text": alert}).encode()
req = urllib.request.Request(
    "https://api.telegram.org/bot8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg/sendMessage",
    data=data,
    headers={"Content-Type": "application/json"}
)
try:
    with urllib.request.urlopen(req, timeout=15) as resp:
        result = json.loads(resp.read().decode())
        if result.get("ok"):
            print(f"OK msg_id={result['result']['message_id']}")
        else:
            print(f"FAIL: {result.get('description', 'unknown')}")
except Exception as e:
    print(f"Error: {e}")
