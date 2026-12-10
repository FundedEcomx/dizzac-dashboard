#!/usr/bin/env python3
"""
End-to-end voice test for FounderOS — sends a real voice note and reads the
bot's own log for the result.

DOES NOT call getUpdates. Telegram only allows one getUpdates consumer per bot
(409 Conflict otherwise), and the running bot owns that. Reading its log is the
non-destructive way to observe what it did.

    python3 test_voice_e2e.py
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

FOUNDEROS = os.path.expanduser("~/Desktop/projects/FounderOS")
ENV = os.path.join(FOUNDEROS, ".env")
LOG = os.path.join(FOUNDEROS, "founderos.log")
SCRATCH = os.path.expanduser("~/.hermes/cache/scratch")

TEXT = ("erm so yeah you know like i just uh got a call from a customer "
        "they want a quote for a boiler and they're in week and wick "
        "sorry weekend, no hot water at all it's like urgent, ring them back")

CHAT = "996815240"


def load_env():
    env = {}
    for line in open(ENV):
        if "=" in line and not line.startswith("#"):
            k, _, v = line.strip().partition("=")
            env[k] = v
    return env


def make_ogg():
    os.makedirs(SCRATCH, exist_ok=True)
    aiff = os.path.join(SCRATCH, "voice_test.aiff")
    ogg = os.path.join(SCRATCH, "voice_test.ogg")
    subprocess.run(["say", "-o", aiff, TEXT], check=True)
    subprocess.run(
        ["ffmpeg", "-y", "-i", aiff, "-c:a", "libopus", "-b:a", "32k", ogg],
        check=True, capture_output=True)
    return ogg


def send_voice(token, ogg):
    boundary = "----hermesvoice%d" % int(time.time())
    with open(ogg, "rb") as f:
        audio = f.read()
    body = b"".join([
        ("--%s\r\nContent-Disposition: form-data; name=\"chat_id\"\r\n\r\n%s\r\n"
         % (boundary, CHAT)).encode(),
        ("--%s\r\nContent-Disposition: form-data; name=\"voice\"; "
         "filename=\"note.ogg\"\r\nContent-Type: audio/ogg\r\n\r\n"
         % boundary).encode(),
        audio,
        ("\r\n--%s--\r\n" % boundary).encode(),
    ])
    req = urllib.request.Request(
        "https://api.telegram.org/bot%s/sendVoice" % token,
        data=body, method="POST",
        headers={"Content-Type": "multipart/form-data; boundary=%s" % boundary})
    return json.load(urllib.request.urlopen(req, timeout=60))


def log_size():
    try:
        return os.path.getsize(LOG)
    except OSError:
        return 0


def log_since(offset, limit=60):
    try:
        with open(LOG, "r", errors="replace") as f:
            f.seek(offset)
            return f.read()[-8000:]
    except OSError:
        return ""


def main():
    env = load_env()
    token = env.get("TELEGRAM_TOKEN")
    if not token:
        print("No TELEGRAM_TOKEN in FounderOS/.env")
        return 2

    start = log_size()
    ogg = make_ogg()
    print("real speech generated: %d bytes / %d words"
          % (os.path.getsize(ogg), len(TEXT.split())))
    print("log baseline at byte %d\n" % start)

    sent = send_voice(token, ogg)
    if not sent.get("ok"):
        print("send failed:", sent)
        return 1
    print("voice note sent to chat %s\n" % CHAT)

    print("watching the bot's log for 90s (no getUpdates - that would kill "
          "the bot's polling)...")
    deadline = time.time() + 90
    buf = ""
    while time.time() < deadline:
        time.sleep(5)
        buf = log_since(start)
        low = buf.lower()
        if "lead" in low and ("logged" in low or "voice" in low):
            break
        if "voice input isn't working" in low or "didn't catch any speech" in low:
            break

    lines = [l for l in buf.splitlines()
             if re.search(r"voice|whisper|transcri|lead|listening|error", l, re.I)]
    if lines:
        print("\n--- bot log ---")
        for l in lines[-15:]:
            print("  " + l[:170])
    else:
        print("\n(no matching log lines yet — check founderos.log manually)")

    print("\n*** CHECK YOUR TELEGRAM ***")
    print("You should see, in order:")
    print("  1. 'Listening...'")
    print("  2. 'Heard:' (raw transcript, messy)")
    print("  3. 'Cleaned up:' (tidy brief)")
    print("  4. Two buttons: [Log as lead] [Not this]")
    print("Then tap 'Log as lead' and it should appear in the pipeline.")
    return 0


if __name__ == "__main__":
    sys.exit(main())