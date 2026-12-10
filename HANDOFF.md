# SESSION HANDOFF — read this first

Written Sun 4 Oct 2026. **Pick up here.**

---

## 🎯 THE ONE INSIGHT THAT CHANGES THE PRODUCT

You said:

> "A tradee who wakes up early and grafts all day doesn't want to be messing
> around with a Telegram bot. It could use voice — like Whisper Flow
> dictation."

**This is the whole pitch.** Not a feature — the reason the product works.

A plumber is on a roof at 11am with wet hands. They will not tap through a
menu. **They will talk.** Voice-first turns FounderOS from "another app to
learn" into "press one button, say what you want, done."

### The truth about FounderOS's voice today

I checked the source:

| Finding | Detail |
|---|---|
| `VOICE_INPUT` | **False match** — it's `INVOICE_INPUT`, a conversation state. No dictation. |
| Real voice input | ❌ **Does not exist** |
| TTS (bot speaks) | ✅ Exists (`voice_id`, `voice_regen`) |
| Whisper / STT | ❌ Nothing |

**So the bot currently only talks; it cannot listen.** That's the single
biggest missing piece — and the single biggest differentiator.

### Why it's buildable cheaply

- **Groq hosts Whisper** (`whisper-large-v3`) on your existing free key —
  **no OpenAI key needed.** Your account already has it.
- Hermes already has free local STT working, so we know the plumbing.
- Telegram already accepts voice notes — the bot just doesn't handle them.

**Target flow:** 🎤 hold button → speak → transcribed → Gemini cleans it into a
proper brief → FounderOS acts on it → replies by voice.

That is a genuinely differentiated product, and tradespeople are the ideal
first customer.

---

## 📍 WHERE THINGS ARE

| Thing | Location |
|---|---|
| **FounderOS** | `~/Desktop/projects/FounderOS` — **RUNNING** |
| Bot | **@founder_os_2026_bot** |
| Dashboard | http://localhost:5001 (password in `.env`) |
| Backup | `Dizzac-Workspace/backups/founderos-20261004-010333/` (238 rows) |
| Docs | `Dizzac-Workspace/docs/` |
| Lead scraper | `Dizzac-Workspace/scripts/lead_finder.py` |
| Backup tool | `Dizzac-Workspace/scripts/founderos_backup.py` |
| Status cmd | `~/bin/ai-status` |

---

## 🔑 CREDENTIALS — all stored, all tested

| Key | Status |
|---|---|
| Gemini 2.5 Flash | ✅ works |
| Groq (`qwen3.8-27b`, `gpt-oss-120b`) | ✅ works |
| Tavily | ✅ works — **this is the research** |
| Supabase (secret key) | ✅ 21 tables |
| Telegram (@founder_os_2026_bot) | ✅ polling |
| OpenAI | ❌ **not needed** — Groq does Whisper |

⚠️ **Rotate Supabase secret + Telegram token** — both were pasted in chat.
⚠️ **Revoke the Gmail OAuth** at myaccount.google.com/permissions.

---

## 🐛 BUGS ALREADY FIXED (don't reintroduce)

1. **Bot died on boot without Groq key** — `AsyncOpenAI(api_key=None)` raises at
   construction. Now optional, degrades gracefully.
2. **Three retired Groq models hardcoded** — `llama-3.3-70b-versatile`,
   `llama-3.1-8b-instant`, `llama-4-scout`. All 404 → blacklisted → silently
   burned 3 fallback tiers per request. Now `qwen3.8-27b` / `gpt-oss-120b`.
3. **Groq + Cloudflare 403 (code 1010)** — not a key problem. Add a browser
   User-Agent.

**Lesson: always verify a model exists before trusting a fallback chain.**

---

## 💰 THE MONEY PICTURE

| | |
|---|---|
| Asda 40h/wk net | £1,990/mo |
| Gap to £3,000 | £1,010/mo |
| Gap to £5,000 | £3,010/mo |

**£5k is Q1 2027, not October.** £200–600/mo from FounderOS by 31 Oct is the
real target — that's Asda + £2,200–2,600/mo and, more importantly, a *proven
model*.

---

## 📅 YOUR TIME

**You work 6am–2pm. Days off: Fri 9 · Mon 12 · Sat 17 · Sun 18 · Thu 22 · Tue 27 · Wed 28**

⭐ **Sat 17 + Sun 18 is your only 2-day block.** Protect it.

**Week 1 = 48 work hours, ONE day off (Fri 9).** That's the week that matters.

---

## ✅ THE 3 TASKS FOR NOW

Chosen for money-impact per minute. Full list of 10 in `TASKS.md`.

### 1. Voice input into FounderOS — ~12 min ⭐ THE BIG ONE
Groq Whisper → Gemini cleanup → act. This is what makes it sellable to trades.
**Unblocks the entire niche.**

### 2. `VOICE-PITCH.md` — ~4 min
The answer to "why would a tradee use this?" — written so you can paste it into
an email or say it on a call. **No pitch, no sale.**

### 3. First 10 real trades leads — ~4 min
Bristol plumbers/electricians with real contact details. **Outreach without
targets is procrastination.**

---

## 🚀 AFTER THOSE

| # | Task | Why |
|---|---|---|
| 4 | Demo business #1 (trades) | The proof you'll sell |
| 5 | Outreach sequence (3 messages) | Sends at £0 |
| 6 | Supabase test-data wipe | Clean slate (backup done) |
| 7 | Second voice demo: dental | Proves range |
| 8 | Pricing page + terms | Stops you undercharging |
| 9 | StarNet agent → does lead research | Frees your evenings |
| 10 | LaunchAgent for FounderOS | Survives reboot |

**Tasks 4 and 5 are the money. 9 makes it scale.**

---

## ▶️ START HERE

1. Read `TASKS.md` (the 10 and why 3)
2. Do tasks 1–3
3. **Friday 9 Oct** = build demo #1 properly, send 10 messages

**The rule: ship one thing per day off. Send 10 messages every workday.**

---

## 🧠 WHAT NOT TO DO

- ❌ Don't add another local model (RAM ceiling already hit)
- ❌ Don't rebuild systems that work
- ❌ Don't build FreeLLMAPI yet — 3 working keys beat one router
- ❌ Don't do view farming (fraud, unbankable)
- ❌ Don't perfect the demo before sending anything
