import urllib.request, json

with open("/tmp/crypto_alert.txt", "r") as f:
    alert = f.read()

LIMIT = 4000  # safe margin under 4096
chunks = []
remaining = alert
while len(remaining) > LIMIT:
    split = remaining.rfind("\n", 0, LIMIT)
    if split < 100:
        split = LIMIT
    chunks.append(remaining[:split])
    remaining = remaining[split:].lstrip("\n")
chunks.append(remaining)

print(f"Splitting {len(alert)} chars into {len(chunks)} chunks")
for i, c in enumerate(chunks):
    print(f"  Chunk {i+1}: {len(c)} chars")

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
                print(f"✅ Chunk {i+1}/{len(chunks)} sent — msg_id={result['result']['message_id']}")
            else:
                print(f"❌ Chunk {i+1}: {result.get('description')}")
    except Exception as e:
        print(f"❌ Chunk {i+1} error: {e}")

print(f"\n🏁 Sent {len(chunks)} chunks to Telegram")
