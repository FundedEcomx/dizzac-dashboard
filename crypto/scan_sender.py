#!/usr/bin/env python3
"""
Crypto Scan Sender — watches crypto_scan_latest.txt and pushes to Telegram bots.
Runs as a background process. Sends full scan to crypto bot, brief ping to main chat.
"""
import os
import time
import hashlib
import subprocess
import tempfile

CRYPTO_BOT = "8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg"
CRYPTO_CHAT = "996815240"
MAIN_BOT = "8749417922:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg"
MAIN_CHAT = "996815240"
SCAN_FILE = "/Users/DylansTemple/Desktop/Dizzac-Workspace/crypto_scan_latest.txt"

CHECK_INTERVAL = 15  # seconds between file checks


def file_hash(path):
    if not os.path.exists(path):
        return None
    with open(path, "rb") as f:
        return hashlib.md5(f.read()).hexdigest()


def send_telegram(bot_token, chat_id, text, parse_mode="Markdown"):
    """Send a message via curl. Returns True if successful."""
    # Build the JSON payload — escape the text properly
    import json
    payload = {
        "chat_id": chat_id,
        "text": text,
        "parse_mode": parse_mode
    }
    data = json.dumps(payload)
    
    cmd = [
        "curl", "-s", "-X", "POST",
        f"https://api.telegram.org/bot{bot_token}/sendMessage",
        "-H", "Content-Type: application/json",
        "-d", data
    ]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        if result.returncode == 0 and '"ok":true' in result.stdout:
            return True
        else:
            print(f"  ⚠ Telegram send failed: {result.stdout[:200]}")
            return False
    except Exception as e:
        print(f"  ⚠ Telegram send error: {e}")
        return False


def read_scan_file(path):
    """Read the scan file and return its content."""
    if not os.path.exists(path):
        return None
    with open(path, "r") as f:
        return f.read()


def main():
    print(f"🔌 Crypto Scan Sender starting")
    print(f"   Crypto bot: {CRYPTO_BOT}")
    print(f"   Main bot:   {MAIN_BOT}")
    print(f"   Scan file:  {SCAN_FILE}")
    print(f"   Check interval: {CHECK_INTERVAL}s")
    print()

    last_hash = file_hash(SCAN_FILE)
    print(f"   Initial file hash: {last_hash}")
    print()

    while True:
        try:
            current_hash = file_hash(SCAN_FILE)
            
            if current_hash is not None and current_hash != last_hash:
                # File changed — send the scan
                print(f"📡 New scan detected (hash: {current_hash[:8]}...)")
                
                scan_content = read_scan_file(SCAN_FILE)
                if scan_content:
                    # Send full scan to crypto bot
                    print(f"   Sending to crypto bot...")
                    success = send_telegram(CRYPTO_BOT, CRYPTO_CHAT, scan_content)
                    
                    if success:
                        # Send brief ping to main chat
                        ping = f"🔍 *Crypto scan ready* — full report sent to the crypto bot chat."
                        print(f"   Sending ping to main chat...")
                        send_telegram(MAIN_BOT, MAIN_CHAT, ping)
                        print(f"   ✅ Done")
                    else:
                        print(f"   ⚠️ Crypto bot send failed, will retry next loop")
                    
                    print()
                else:
                    print(f"   ⚠️ Could not read scan file")
                    print()
                
                last_hash = current_hash
            
            time.sleep(CHECK_INTERVAL)
        except KeyboardInterrupt:
            print("\n⏹ Shutting down...")
            break
        except Exception as e:
            print(f"⚠ Error in main loop: {e}")
            time.sleep(CHECK_INTERVAL)


if __name__ == "__main__":
    main()
