import json, urllib.request
from pathlib import Path

WORKSPACE = Path("/Users/DylansTemple/Desktop/Dizzac-Workspace")
msg_path = WORKSPACE / "scripts" / "crypto_scan_20260930_0600.txt"
text = msg_path.read_text()

env_path = Path.home() / ".hermes" / ".env"
token = ""
if env_path.exists():
    for line in env_path.read_text().splitlines():
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.split("=", 1)[1].strip().strip('"')
            break

if not token:
    print("No TELEGRAM_BOT_TOKEN found; in cron context Hermes handles delivery.")
    print("Message ready at:", msg_path)
    exit(0)

url = f"https://api.telegram.org/bot{token}/sendMessage"
data = json.dumps({
    "chat_id": "996815240",
    "text": text,
    "parse_mode": "Markdown",
}).encode()

req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        result = json.loads(resp.read().decode())
        if result.get("ok"):
            print(f"Sent to Telegram (msg_id: {result['result']['message_id']})")
        else:
            print(f"Telegram error: {result.get('description', 'unknown')}")
except Exception as e:
    print(f"Failed to send: {e}")
