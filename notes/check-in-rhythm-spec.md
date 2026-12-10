# Daily Check-In Rhythm — Specification

> Created: 18 September 2026 | Sir's direction: daily voice note check-in, perform & report alongside
> Status: SPEC — to be built

---

## What Sir wants

A daily check-in that:
- Comes as a **voice note** (not text)
- Checks in on Sir — "how's it going, are you on track?"
- **Performs** — if there's something to do or report, do it and tell Sir about it
- Runs automatically on a schedule

---

## Schedule

- **Daily at 8pm** — cron job created and running
- Cron job: `Daily Check-In (Voice Note)` — `0 20 * * 1,2,3,4,5,6,0`
- Runs once per day, every day
- If Sunday — daily check-in still runs (Sir to decide if weekly recap preferred)

---

## What the check-in covers

1. **Check-in on Sir** — quick "how are you, how was today?"
2. **Goals progress** — against the three long-term goals:
   - Financial: any overtime taken today? savings progress? trading activity?
   - Fitness/coaching: did Sir train today? PT course progress?
   - Skills: any coding, business, or trading learning today?
3. **Next-day reminder** — what's pending for tomorrow (e.g., shift start time, anything to prep)
4. **Alerts/reports** — if the crypto bot found anything during the day, relay it here
5. **Open floor** — anything else Sir wants to mention?

---

## Format

**Voice note preferred** — conversational, not robotic. Like a quick briefing from Hermes to Sir. TTS via Edge + en-GB-RyanNeural (British male, Jarvis-like).

**Text fallback** — if voice note isn't working, clean concise text.

Example structure:
> "Sir, daily check-in. How was today? On the goals — [progress]. Tomorrow — [reminders]. Any reports — [alerts]. Anything else, Sir?"

---

## Technical approach

**Cron job:** `Daily Check-In (Voice Note)` — created, runs at 8pm daily
- Cron triggers a Hermes agent task
- The task:
  1. Reads `milestones.md`, `plans/calendar.md`, `plans/long-term-goals.md` for progress
  2. Reads `plans/pt-course-tracker.md` for PT course progress
  3. Reads `plans/home-workout-log.md` for workout consistency
  4. Reads `scripts/alerts.log` for any crypto alerts today
  5. Generates a voice note (or text) summarizing everything
  6. Sends via Telegram gateway to Sir
- Depends on: laptop being on + gateway running at check-in time

**Script reference:** `scripts/daily_checkin.py` — contains the check-in logic

**Fallback:**
- If laptop's off, check-in misses — we note this and adjust (e.g., set check-in for a time when laptop's likely on)

---

## Open questions

1. **Voice note or text?** Sir said voice note preferred — using voice. Confirm all voice?
2. **Weekly recap on Sundays?** Or daily every day? Currently daily every day.
3. **What should the check-in *do* besides report?** Any actions it should take?

---

## Deliverables

1. ✅ **Cron job** — `Daily Check-In (Voice Note)` — created, scheduled 8pm daily
2. ✅ **Check-in script** — `scripts/daily_checkin.py` — defined, cron job reads files directly
3. ✅ **Spec updated** — this document, refined with implementation status

---

*Last updated: 19 Sept 2026*
