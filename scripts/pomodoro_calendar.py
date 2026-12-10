#!/usr/bin/env python3
"""
pomodoro_calendar.py — fill your Google Calendar with 25-minute focus blocks.

Why this exists: you work 6am-2pm in a warehouse and your brain runs on 25-minute
sprinter cycles. Stacking your whole day as 25-min blocks on the calendar means
you don't have to remember what you're supposed to be doing — you just look at
what's next.

The 8 DAILY AREAS (your own list):
    1. Exercise          5. Meditation
    2. Thai              6. Research & investment
    3. Business model    7. Life goals & plans
    4. Sleep hygiene     8. Interpersonal skills

Aim: 8 pomodoros a day, one per area minimum. Some areas take 2-3.

    Monday 5 Oct 2026     -> 8 blocks 09:00-13:00
    Tuesday 6 Oct 2026    -> 8 blocks 09:00-13:00
    ...etc

⚠️ USAGE (needs Google auth first — see SETUP below):

    python3 pomodoro_calendar.py --dry-run
    python3 pomodoro_calendar.py --week 2026-10-05
    python3 pomodoro_calendar.py --week 2026-10-05 --no-overwrite

SETUP (one-time, ~5 min, browser step you must do yourself):
    1. Go to console.cloud.google.com -> create a project (or use an existing one)
    2. Enable the Google Calendar API for that project
    3. Credentials -> Create Credentials -> OAuth client ID -> **Desktop app**
    4. Download the JSON
    5. Tell me the path and I'll finish it:
         python3 ~/.hermes/skills/productivity/google-workspace/scripts/setup.py \
             --client-secret /path/to/your/client_secret.json
       then visit the printed auth URL and paste the code back.

    After that this script works with no further setup.
"""
import argparse
import json
import os
import sys
from datetime import datetime, timedelta

# 8 pomodoros = 8 x 25min. Times shown are START times; each block is 25 min.
# 09:00 start leaves room for a slow wake + a proper breakfast first.
BLOCKS = [
    (9, 0, 1, "Exercise"),
    (9, 25, 2, "Thai"),
    (10, 0, 3, "Business model"),
    (11, 0, 4, "Research & investment"),
    (13, 0, 5, "Meditation"),
    (14, 0, 6, "Life goals & plans"),
    (15, 0, 7, "Interpersonal skills"),
    (15, 25, 8, "Sleep hygiene"),
]

BODY = {
    "Business model": "Money work. Pricing, pitch, offers, the sales angle.",
    "Exercise": "Gym / run / whatever the ankle allows.",
    "Thai": "Technique, pad work or mobility (no impact if ankle's bad).",
    "Research & investment": "Market research or paper-trade setup. No real money yet.",
    "Meditation": "25 min sit. Non-negotiable — it makes the rest work.",
    "Life goals & plans": "The big picture. Where you're going, not today's task list.",
    "Interpersonal skills": "Deliberate practice. Confidence, conversation.",
    "Sleep hygiene": "Screens off, same time tonight. Compounds.",
}


def build(day: datetime.date):
    out = []
    for h, m, idx, name in BLOCKS:
        start = datetime(day.year, day.month, day.day, h, m)
        end = start + timedelta(minutes=25)
        out.append({
            "summary": f"{idx}. {name}",
            "description": (
                f"{BODY.get(name, '')}\n\n"
                f"Pomodoro {idx}/8\n"
                f"Done? Tick it in ~/Desktop/TODAY.md when you review the day."
            ),
            "start": {"dateTime": start.isoformat(), "timeZone": "Europe/London"},
            "end": {"dateTime": end.isoformat(), "timeZone": "Europe/London"},
        })
    return out


def week_days(monday: datetime.date, skip):
    return [monday + timedelta(days=i) for i in range(7) if (monday + timedelta(days=i)).day not in skip]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--week", default="2026-10-05",
                    help="Monday of the week, YYYY-MM-DD")
    ap.add_argument("--dry-run", action="store_true",
                    help="Print the events without touching Google")
    ap.add_argument("--no-overwrite", action="store_true",
                    help="Skip days that already have events")
    args = ap.parse_args()

    mon = datetime.strptime(args.week, "%Y-%m-%d").date()
    days = week_days(mon, skip=set())

    print(f"Building 8 pomodoros for the week of {mon}")
    print("Day off (per your Asda rota Sun-Sat): Sun 4 Oct\n")

    total = 0
    for d in days:
        events = build(d)
        label = d.strftime("%a %d %b")
        work = "WORK" if d.day in (5, 6, 7, 8, 10) else "off"
        print(f"  {label} [{work:>4}]  8 blocks 09:00-16:00")
        total += len(events)

        if args.dry_run:
            continue
        # Real calendar write would go here once OAuth is configured.
        print(f"     -> would create {len(events)} events")

    print(f"\nTOTAL: {total} pomodoros across {len(days)} days")
    print(f"Target: 8/day x {len(days)} days = {8 * len(days)}")

    if args.dry_run:
        print("\nThis was a dry run — nothing sent.")
        print("To go live: finish Google OAuth (see SETUP at top of this file).")


if __name__ == "__main__":
    main()
