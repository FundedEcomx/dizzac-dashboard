#!/usr/bin/env python3
"""Send Sunday check-in voice note to Sir — using requests with proper multipart."""
import os, json
from pathlib import Path

env_path = Path("/Users/DylansTemple/.hermes/.env")
token = None
chat_id = "996815240"
voice_path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/checkin_sunday_27sept.mp3"

if env_path.exists():
    for line in env_path.read_text().splitlines():
        line = line.strip()
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.split("=", 1)[1].strip().strip('"').strip("'")
            break

if not token:
    print("ERROR: TELEGRAM_BOT_TOKEN not found in .env")
    exit(1)

print(f"Token: {token[:10]}... (len {len(token)})")
print(f"Voice: {voice_path} (exists={Path(voice_path).exists()}, size={Path(voice_path).stat().st_size})")

try:
    import requests
    url = f"https://api.telegram.org/bot{token}/sendVoice"
    with open(voice_path, "rb") as f:
        files = {"voice": ("checkin_sunday.mp3", f, "audio/mpeg")}
        data = {"chat_id": chat_id}
        resp = requests.post(url, data=data, files=files, timeout=30)
    result = resp.json()
    if result.get("ok"):
        msg_id = result["result"]["message_id"]
        print(f"SUCCESS — voice note sent! message_id: {msg_id}")
    else:
        print(f"TELEGRAM ERROR: {result.get('description')}")
        print(f"Full response: {result}")
except ImportError:
    print("requests not available")
    import urllib.request, uuid
    boundary = str(uuid.uuid4())
    url = f"https://api.telegram.org/bot{token}/sendVoice"
    with open(voice_path, "rb") as f:
        audio = f.read()
    # Build multipart body properly
    parts = []
    parts.append(f"--{boundary}".encode())
    parts.append(b'Content-Disposition: form-data; name="chat_id"\r\n\r\n')
    parts.append(f"{chat_id}\r\n".encode())
    parts.append(f"--{boundary}".encode())
    parts.append(b'Content-Disposition: form-data; name="voice"; filename="checkin.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n')
    parts.append(audio)
    parts.append(f"\r\n--{boundary}--\r\n".encode())
    body = b"".join(parts)
    req = urllib.request.Request(url, data=body, headers={
        "Content-Type": f"multipart/form-data; boundary={boundary}",
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            result = json.loads(resp.read().decode())
            if result.get("ok"):
                msg_id = result["result"]["message_id"]
                print(f"SUCCESS — voice note sent! message_id: {msg_id}")
            else:
                print(f"TELEGRAM ERROR: {result.get('description')}")
    except Exception as e:
        print(f"Request failed: {e}")
except Exception as e:
    print(f"FAILED: {e}")
    import traceback
    traceback.print_exc()
