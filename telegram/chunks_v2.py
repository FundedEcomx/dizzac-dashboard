#!/usr/bin/env python3
"""Send crypto message in chunks to Telegram."""
import urllib.request, json

BOT_TOKEN = "8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg"
CHAT_ID = 996815240
LIMIT = 4000

with open("/tmp/crypto_msg.txt") as f:
    msg = f.read()

chunks = []
remaining = msg
while len(remaining) > LIMIT:
    split = remaining.rfind("\n", 0, LIMIT)
    if split < 100:
        split = LIMIT
    chunks.append(remaining[:split])
    remaining = remaining[split:].lstrip("\n")
chunks.append(remaining)

print(f"Splitting {len(msg)} chars into {len(chunks)} chunks")
for i, c in enumerate(chunks):
    print(f"  Chunk {i+1}: {len(c)} chars")

for i, chunk in enumerate(chunks):
    data = json.dumps({"chat_id": CHAT_ID, "text": chunk, "parse_mode": "Markdown"}).encode()
    req = urllib.request.Request(
        f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage",
        data=data,
        headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            result = json.loads(resp.read().decode())
            if result.get("ok"):
                print(f"OK Chunk {i+1}/{len(chunks)} sent — msg_id={result['result']['message_id']}")
            else:
                print(f"FAIL Chunk {i+1}: {result.get('description')}")
    except Exception as e:
        print(f"ERROR Chunk {i+1}: {e}")

print(f"\nDone. Sent {len(chunks)} chunks.")
