import urllib.request, json

msg = "🏠 GM Dylan. Asda starts Tue 23 Sept (6am-2pm). Any updates to record — job prep, meal prep, gym, PT course progress? Or anything new to add?"

data = json.dumps({"chat_id": 996815240, "text": msg, "parse_mode": "Markdown"}).encode()
req = urllib.request.Request(
    "https://api.telegram.org/bot8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg/sendMessage",
    data=data,
    headers={"Content-Type": "application/json"}
)
with urllib.request.urlopen(req, timeout=15) as resp:
    result = json.loads(resp.read().decode())
    print(f"OK msg_id={result['result']['message_id']}" if result.get("ok") else f"FAIL: {result.get('description')}")
