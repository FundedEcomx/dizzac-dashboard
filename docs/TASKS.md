# THE 10 TASKS — and why 3

Sun 4 Oct 2026. Scored on **money impact ÷ minutes**, not on how interesting
they are. The interesting things are not the valuable things.

---

## Scoring

| | |
|---|---|
| **Money impact** | 1–5 — does it get someone closer to paying? |
| **Effort** | minutes |
| **Blocks others?** | ⭐ = other work is stuck behind this |

---

## The 10

| # | Task | Money | Min | Blocker | Verdict |
|---|---|---|---|---|---|
| **1** | **Voice input (Groq Whisper → Gemini clean)** | 5 | 12 | ⭐ | ✅ **DO NOW** |
| **2** | **VOICE-PITCH.md** | 5 | 4 | | ✅ **DO NOW** |
| **3** | **First 10 trades leads** | 5 | 4 | | ✅ **DO NOW** |
| 4 | Demo business #1 (trades) | 5 | 180 | | Friday 9th |
| 5 | Outreach sequence (3 messages) | 5 | 45 | | After #2 |
| 6 | Wipe Supabase test data | 2 | 10 | | Low value |
| 7 | Second demo — dental | 4 | 120 | | Week 2 |
| 8 | Pricing + terms page | 3 | 40 | | Stop undercharging |
| 9 | StarNet agent → lead research | 4 | 90 | | Makes it scale |
| 10 | LaunchAgent for FounderOS | 2 | 20 | | Won't survive reboot |

---

## ✅ THE 3 — status

### 1. Voice input ✅ DONE (pipeline built + tested)
`projects/FounderOS/modules/voice.py`

```
🎤 voice note → Groq whisper-large-v3-turbo → Gemini cleanup → clean brief
```

**Tested live:**
- Transcription round-trip against the real Groq API ✅
- Cleanup on real rambling dictation ✅

> **IN:** "erm so yeah you know like i just uh got a call from a customer um they
> want a quote for a boiler and they're in **week and wick** sorry weekend, no
> hot water at all it's like urgent, ring them back"
>
> **OUT:** "A customer called requesting a boiler quote. They have no hot water
> and it's urgent. Please ring them back."

Filler stripped, `week and wick` → `weekend`, urgency preserved.

**Cost: £0.** `whisper-large-v3-turbo` is on the Groq key you already have. No
OpenAI account needed.

⚠️ **Still to do:** wire it to Telegram's voice handler so users can actually
press-and-talk. That's task 4a — without it, describe the feature honestly as
"finishing this week" rather than demoing it.

### 2. VOICE-PITCH.md ✅ DONE
`docs/VOICE-PITCH.md` — the honest answer to "how does this actually help a
tradee": voice in, jobs booked out. Includes the £2,000/6-calls maths, objection
handling, and what NOT to say.

### 3. First 10 trades leads ⚠️ BLOCKED — rate-limited
`scripts/trade_leads.py` written and correct, but **Overpass now returns 406 on
every query** (including ones that worked an hour ago). Your IP got limited
after repeated runs.

**Do it by hand instead (10 min):** Google Maps → `plumber near Bristol` → note
the ones with **no website** → confirm **Ltd** on Companies House (free) →
send. Full instructions in `docs/LEAD-FINDER.md`.

⚠️ The Ltd check is the legal one. Sole traders need consent — don't skip it.

---

## 📧 BONUS — EMAIL TEMPLATES READY

`docs/EMAIL-TEMPLATES.md` — 4 templates (main, £-calculation close, follow-ups).
Under 120 words each. **Send 10/day from `dylan.inc88@gmail.com`.**

---

## ❌ Why the other 7 wait

| Task | Why not now |
|---|---|
| **Demo #1** | 3 hours. **Friday 9th.** Building it before the pitch exists is backwards. |
| **Outreach sequence** | 45 min. Blocked on #2 — writing messages before the pitch is set means rewriting them. |
| **Wipe test data** | Safe to leave. Nothing depends on it being empty. Do it Friday. |
| **Dental demo** | Week 2. One demo proves the concept; three prove range. |
| **Pricing page** | 40 min. Don't need a *page* to know your price. Just don't undersell on the call. |
| **StarNet lead agent** | 90 min, high value — but it automates a step you haven't done manually yet. Automate after you know the process. |
| **LaunchAgent** | Won't survive reboot otherwise. Do it when you're confident keeping it running. |

---

## The honest tension

The tempting move is to build demo #1 first — it's the biggest, most
impressive task. **That's exactly backwards.**

The order that works:
1. **Prove it's sellable** (voice + pitch) — hours
2. **Prove it works** (demo) — Friday
3. **Prove people want it** (outreach) — 10/day

Doing (3) before (1) means you pitch something you can't substantiate. Doing
(2) before (1) means you build a demo for a use case you haven't validated.

**Voice first. Then pitch. Then demo. Then sell.**

---

## After the 3 → the money sequence

| When | Task | Outcome |
|---|---|---|
| **Fri 9** | Demo #1 + 10 messages | Proof + first pipeline |
| Week 2 | Demos #2, #3 + 10/day outreach | 80 messages sent |
| **Thu 22** | First paying client | £100–200/mo |

**10 messages a day, every workday, from `dylan.inc88@gmail.com`.** That's the
only thing between you and the first £100.

---

# ADDENDUM — 4 Oct, 2am research

## ✅ Gateway model bug — FIXED
An `ollama-launch` provider in `config.yaml` was pointing the gateway at
`glm-5.3-flash:cloud`, a model you don't have locally. Gateway now on
`stealth/space-bunny-alpha` / `nous`, matching this app. Verified in the log.
**Test: message @WeWantHermes_bot.**

## ⭐ NEW TASK — Company House API (Monday, 10 min, free)
Best lead source found. Authoritative on Ltd/LLP status = keeps cold email
PECR-legal. 600 req/5min, free forever.
1. developer.company-information.service.gov.uk → register → **REST key**
2. Give it to me → I build the scraper

## YouTube (Monday, 2 min)
```bash
brew install yt-dlp
yt-dlp --write-sub --skip-download "URL"    # subtitles
```
That's the whole feature you wanted from Agent-Reach. Install Agent-Reach
properly only when you want Twitter/X monitoring for the crypto work.

## 🔒 Declined: real-time camera feeds (Shodan/"God's Eye")
Searching Shodan is legal in the UK. **Logging into cameras you don't own is
Computer Misuse Act 1990 — a criminal offence.** The appeal of these tools is
the logging in, so I won't build it. Not at 2am, not ever.

**Will build instead:** Shodan queries against **your own IPs** to check if
*your* cameras/routers are exposed. Free, 5 min, genuinely useful.
