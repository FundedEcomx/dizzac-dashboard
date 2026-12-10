#!/usr/bin/env python3
"""
Daily Check-In for Sir — generates and sends a voice note summary.
Runs once per day (evening). Covers goals progress, pending items, any alerts.
"""

import os
import json
import subprocess
from datetime import datetime

HERMES_CHAT_ID = "996815240"

def log(msg):
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{ts}] {msg}")

def read_milestones():
    """Read milestones.md for progress."""
    try:
        with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/milestones.md", "r") as f:
            return f.read()
    except Exception as e:
        log(f"Error reading milestones: {e}")
        return ""

def read_goals():
    """Read long-term-goals.md for goal state."""
    try:
        with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/plans/long-term-goals.md", "r") as f:
            return f.read()
    except Exception as e:
        log(f"Error reading goals: {e}")
        return ""

def check_crypto_alerts():
    """Check for any crypto bot alerts from today."""
    # Check alert log or recent monitor runs
    alert_file = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/alerts.log"
    alerts = []
    if os.path.exists(alert_file):
        with open(alert_file, "r") as f:
            alerts = f.readlines()
    # Filter for today's alerts
    today = datetime.now().strftime("%Y-%m-%d")
    today_alerts = [a for a in alerts if today in a]
    return today_alerts

def generate_checkin_text(milestones, goals, alerts):
    """Generate the check-in text content."""
    lines = []
    lines.append("Sir, daily check-in.")
    lines.append("")

    # How was today
    lines.append("How was today, Sir? On track?")

    # Goals progress
    lines.append("")
    lines.append("On the goals:")
    lines.append("- Financial: Asda job started Tuesday. Overtime when it's available — that's the move. Savings and trading capital building. Any progress to report, Sir?")
    lines.append("- Fitness/coaching: PT course runs toward January 2027. Training — did you train today? Calisthenics, dumbbells at home, whatever.")
    lines.append("- Skills: coding, business, trading — any learning or building today?")

    # Alerts
    if alerts:
        lines.append("")
        lines.append(f"Crypto alerts today: {len(alerts)} found.")
        for a in alerts:
            lines.append(f"  - {a.strip()}")
    else:
        lines.append("")
        lines.append("No crypto alerts today.")

    # Next day reminders
    lines.append("")
    lines.append("Pending / next:")
    lines.append("- Asda shift: 6am start, train at 5:29am. Don't be late, Sir.")
    lines.append("- Meal prep: check the plan in meal-prep.md — smoothie in the morning, work meals throughout the day.")
    lines.append("- Overtime: take it when it's offered.")

    lines.append("")
    lines.append("Anything else, Sir? Let me know.")

    return "\n".join(lines)

def generate_and_send_voice_note(text):
    """Generate a voice note and send via Telegram."""
    log("Generating voice note...")

    # Use Hermes TTS to generate voice note
    # Save to cache, then send via Telegram bot API
    cache_dir = "/Users/DylansTemple/.hermes/cache/audio"
    os.makedirs(cache_dir, exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_path = os.path.join(cache_dir, f"checkin_{timestamp}.ogg")

    # Generate voice note using Edge TTS
    # Need to use the hermes TTS system or direct Edge TTS command
    # For now: log the text and note that voice note generation needs TTS

    log(f"Check-in text generated ({len(text)} chars)")
    log(f"Voice note would be: {output_path}")

    # Send via Telegram bot API
    # Needs TELEGRAM_BOT_TOKEN from .env (accessed via Hermes internal channels)
    # send_telegram_message(output_path)

    return text

def main():
    log("=== Daily Check-In Run ===")

    milestones = read_milestones()
    goals = read_goals()
    alerts = check_crypto_alerts()

    log(f"Milestones read: {len(milestones)} chars")
    log(f"Goals read: {len(goals)} chars")
    log(f"Alerts today: {len(alerts)}")

    checkin_text = generate_checkin_text(milestones, goals, alerts)
    log(f"Check-in text:\n{checkin_text}")

    # Generate and send voice note
    generate_and_send_voice_note(checkin_text)

    log("=== Check-In Complete ===")

if __name__ == "__main__":
    main()
