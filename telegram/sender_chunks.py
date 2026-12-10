import urllib.request, json

with open("/tmp/crypto_alert.txt", "r") as f:
    alert = f.read()

print(f"Length: {len(alert)} chars")

# Telegram limit is 4096. Split if needed.
if len(alert) <= 4096:
    data = json.dumps({"chat_id": 996815240, "text": alert}).encode()
    req = urllib.request.Request(
        "https://api.telegram.org/bot8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg/sendMessage",
        data=data,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        result = json.loads(resp.read().decode())
        print(f"OK msg_id={result['result']['message_id']}" if result.get("ok") else f"FAIL: {result.get('description')}")
else:
    # Split into chunks
    chunks = []
    while len(alert) > 4000:
        # Find a good split point near 4000
        split = alert.rfind("\n", 0, 4000)
        if split == -1:
            split = 4000
        chunks.append(alert[:split])
        alert = alert[split:].lstrip("\n")
    chunks.append(alert)
    
    print(f"Split into {len(chunks)} chunks")
    for i, chunk in enumerate(chunks):
        data = json.dumps({"chat_id": 996815240, "text": chunk}).encode()
        req = urllib.request.Request(
            "https://api.telegram.org/bot8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg/sendMessage",
            data=data,
            headers={"Content-Type": "application/json"}
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                result = json.loads(resp.read().decode())
                if result.get("ok"):
                    print(f"Chunk {i+1}/{len(chunks)} OK msg_id={result['result']['message_id']}")
                else:
                    print(f"Chunk {i+1} FAIL: {result.get('description')}")
        except Exception as e:
            print(f"Chunk {i+1} Error: {e}")
