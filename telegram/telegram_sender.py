#!/usr/bin/env python3
"""
Telegram Alert Sender — sends messages and voice notes to Sir via Telegram Bot API.
Used by crypto monitor and daily check-in scripts.

One message, clean, timestamped.
"""

import os
import json
import subprocess
from datetime import datetime
from pathlib import Path

TELEGRAM_BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
TELEGRAM_CHAT_ID = "996815240"

SCRIPTS_DIR = Path("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts")
ALERTS_LOG = SCRIPTS_DIR / "alerts.log"


def log(msg: str) -> None:
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{ts}] [telegram] {msg}")


def send_text(message: str) -> bool:
    """
    Send a text message to Sir.
    One message, clean. Timestamp should be included in the message text.
    """
    if not TELEGRAM_BOT_TOKEN:
        log("No TELEGRAM_BOT_TOKEN — cannot send. In cron context, Hermes handles delivery.")
        return False

    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    data = json.dumps({
        "chat_id": TELEGRAM_CHAT_ID,
        "text": message,
        "parse_mode": "Markdown",
    }).encode()

    req = urllib_request.Request(url, data=data, headers={
        "Content-Type": "application/json",
    })

    try:
        with urllib_request.urlopen(req, timeout=10) as resp:
            result = json.loads(resp.read().decode())
            if result.get("ok"):
                log(f"Sent to Telegram (msg_id: {result['result']['message_id']}, {len(message)} chars)")
                return True
            else:
                log(f"Telegram error: {result.get('description', 'unknown')}")
                return False
    except Exception as e:
        log(f"Failed to send: {e}")
        return False


def send_alert(message_text: str) -> bool:
    """
    Send a crypto alert as a text message.
    The message should already include the timestamp and be formatted.
    """
    log(f"Sending alert ({len(message_text)} chars)")
    return send_text(message_text)


def send_voice_note(voice_path: str, caption: str = "") -> bool:
    """Send a voice note (audio file) to Sir."""
    if not TELEGRAM_BOT_TOKEN:
        log("No TELEGRAM_BOT_TOKEN — cannot send.")
        return False

    if not os.path.exists(voice_path):
        log(f"Voice file not found: {voice_path}")
        return False

    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendVoice"
    import subprocess

    cmd = [
        "curl", "-s", "-X", "POST", url,
        "-F", f"chat_id={TELEGRAM_CHAT_ID}",
    ]
    if caption:
        cmd.extend(["-F", f"caption={caption}"])
    cmd.extend(["-F", f"audio@{voice_path}"])

    result = subprocess.run(cmd, capture_output=True, text=True)

    if result.returncode == 0:
        log(f"Voice note sent: {voice_path}")
        return True
    else:
        log(f"Failed to send voice note: {result.stderr}")
        return False


if __name__ == "__main__":
    log("Telegram alert sender module loaded.")
    log(f"Chat ID: {TELEGRAM_CHAT_ID}")
    log(f"Bot token available: {bool(TELEGRAM_BOT_TOKEN)}")
