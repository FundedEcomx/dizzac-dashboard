#!/usr/bin/env python3
"""
Crypto Alert Sender — sends via the crypto bot (8961689006) to the crypto chat.
Standalone. Reads alert from stdin or /tmp/crypto_alert.txt.
"""
import json
import os
import sys
import urllib.request

BOT_TOKEN = "8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg"
CHAT_ID = 996815240

def send(text):
    data = json.dumps({"chat_id": CHAT_ID, "text": text, "parse_mode": "Markdown"}).encode()
    req = urllib.request.Request(
        f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage",
        data=data,
        headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            result = json.loads(resp.read().decode())
            if result.get("ok"):
                print(f"OK msg_id={result['result']['message_id']}")
                return True
            else:
                print(f"FAIL: {result.get('description', 'unknown')}")
                return False
    except Exception as e:
        print(f"Error: {e}")
        return False

if __name__ == "__main__":
    if len(sys.argv) > 1:
        alert = " ".join(sys.argv[1:])
    elif not sys.stdin.isatty():
        alert = sys.stdin.read()
    else:
        with open("/tmp/crypto_alert.txt") as f:
            alert = f.read()
    send(alert)
