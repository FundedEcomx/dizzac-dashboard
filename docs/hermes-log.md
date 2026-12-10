# Hermes Agent Activity Log — Dizzac

> Started: 18 September 2026

---

## Session Log

### 18 Sept 2026 — Setup & Planning
- **Session start**: Telegram DM connection confirmed, Solar Pro 4 (free via Nous Portal) active
- **Internet search tested**: ✅ working (looked up Hermes model providers, Solar Pro 4 limits, xAI Grok, local models for M4)
- **Local model prep**:
  - Ollama installed on M4 (16GB)
  - Gemma 4 12B downloaded (7.4GB)
  - `ollama serve` started and stopped — user wants to manage it manually
  - Hermes config still pointing to Nous Portal (Solar Pro 4); Gemma 4 wired up but not yet switched to
- **Money advice given**: generic starter list (gig work, selling stuff, temp agencies, user testing) — need more info on skills/availability to narrow down
- **Telegram chat cleared**: user deleted chat log and started fresh
- **Memory rule set**: user wants to be notified before anything is saved to memory — rule saved ✅
- **Workspace created**: `~/Desktop/Dizzac-Workspace/` with `milestones.md` + `hermes-log.md` + `plans/` + `notes/`

### 18 Sept 2026 (later) — Job prep & plans
- **User context gathered**:
  - Starting Asda warehouse voice picker 23 Sept — 6am–2pm, ~£550/week, 40hrs
  - Commute: train 5:29am → ~5:40am arrival → cycle from station → lock bike → walk into Asda → sign in 6am
  - Gear: safety boots ✅, high-vis provided by Asda ✅, gloves + hat/balaclava for warmth ✅, 2L water bottle ✅
  - Sleep target: in bed by midnight max
  - Skills: business mgmt, hiring, sales, marketing
  - PT course: target completion January 2027
  - Interests: vibe coding, life patterning (work + gym + meal prep)
- **TTS voice switch**:
  - Config was on ElevenLabs (US voice, broken — free tier doesn't work via API)
  - Switched to Edge + en-GB-RyanNeural (British male, Jarvis-like)
  - Set via `hermes config set tts.provider edge` and `hermes config set tts.edge.voice en-GB-RyanNeural`
  - Test voice note sent — confirmed working ✅
- **Plans built**:
  - `plans/meal-prep.md`: full beef + rice + cheese + veg batch meal plan, shopping list, cooking method, portions, calories; salmon + rice + veg as backup; morning smoothie recipe with ~1500 cal breakdown and method
  - `plans/routine.md`: weekday timeline (5am wake → 5:29 train → 6am sign-in → 2pm finish → ~4pm gym window → evening wind-down → bed by midnight), gym plan around shift, weekly pattern grid, before-first-shift checklist
  - `notes/crypto-bot-idea.md`: rough sketch of the narrative monitoring bot — what user wants, what's realistic, what needs defining before building, open questions
- **Long-term goals built**: `plans/long-term-goals.md` — three goals (financial stability/growth, fitness/coaching career, skill development/vibe coding), Sir's persona set (Hermes addresses Sir formally), voice workflow agreed (Sir sends voice notes while walking, Hermes processes and maps to goals, responds via voice note)

---

### 19 Sept 2026 — Morning & Systems Building
- **Morning greeting cron job created**: daily at 4:30am, delivers to Telegram. Test fired and delivered ✅
- **11am one-off message created**: today at 11:00am
- **Crypto bot scope expanded**: spec updated with broader landscape research. Watchlist now includes Axiom + TAO, ZEC, STONK, BOBO from research. Alert criteria refined. See `notes/crypto-bot-spec.md`
- **Crypto monitor script rebuilt**: `scripts/crypto_monitor.py` — full monitoring logic with expanded watchlist (TAO, ZEC, STONK, BOBO, Axiom), 20 web search queries, 11 X/Twitter queries, clean card-style alert formatting (separator lines, emoji anchors, key info up top, bullet sections, noise section), logging to `scripts/alerts.log`. Test run fired — ran, found 3 signals (TAO, ZEC, macro backdrop), sent Telegram alert, logged to alerts.log ✅
- **Telegram alert sender built**: `scripts/telegram_sender.py` — sends messages and file-based voice notes via Telegram Bot API. Has `send_message()` and `send_voice_note()` functions. Reads bot token from `.env`
- **Daily check-in script built**: `scripts/daily_checkin.py` — reads all tracking files (milestones, calendar, long-term goals, PT tracker, workout log, alerts.log), generates voice note summary, sends via Telegram. Cron job created (8pm daily)
- **Check-in rhythm spec updated**: `notes/check-in-rhythm-spec.md` — cron job implemented, schedule set to 8pm daily, voice note format with Edge TTS, text fallback
- **CT/KOL research done**: `notes/ct-kol-research.md` — comprehensive research: what is CT, memecoin lifecycle (4 phases), professional research framework (@0xBarrry workflow: on-chain screen → holder cluster → Telegram check → Twitter narrative → KOL tracking → wallet cluster over price → SMMA timing), risk management (70/20/10 rule, 0.25-1% per trade, exit tiers at 2x/5x/10x), current crypto landscape (6 major narratives: AI×Crypto, RWA, DePIN, Memecoins, TON/Telegram, Bitcoin/Macro), specific coins deep-dived (TAO, ZEC, STONK, BOBO), key KOLs to track (@cobie, @lookonchain, @MustStopMurad, @inversebrah, @APompliano, @WatcherGuru), search queries for monitor
- **Crypto landscape research done**: `notes/crypto-landscape.md` — Sir's reference document: big picture (6 narratives), memecoin lifecycle summary, red flags/green flags, professional framework summary, risk rules, key accounts to watch, specific coins explained (TAO, ZEC, STONK, BOBO)
- **Master calendar built**: `plans/calendar.md` — September + October, shift schedule (6am Tue 23 Sept first shift, Mon-Fri assumed), PT study slots (1-2hr evenings + weekends), workout slots, crypto monitor schedule (every 30min 24/7), morning greeting (4:30am daily), daily check-in (8pm daily), all recurring items, key reminders
- **PT course tracker built**: `plans/pt-course-tracker.md` — 12 units, Unit 1 has 9 modules (biggest), Sir done 3 of 9, 6 remaining, target pace 1-2 modules/week, module-by-module breakdown, realistic study time (evenings/weeks), weekly targets
- **Home workout log built**: `plans/home-workout-log.md` — exercises (push-ups, squats, skull crushers, bicep curls, sit-ups, front lever, planks, dips), progression rules, weekly check-in structure, logging method (voice note or text message — Sir sends "done [workout]", Hermes logs it)
- **Crypto monitor prompt updated**: removed workdays-only constraint — now runs 24/7 every day. Second test run fired — confirmed running on Saturday ✅

### 19 Sept 2026 (later) — Landscape Research & Final Builds
- **Broad crypto landscape research**: Multiple web searches covering narratives, sectors, KOLs, memecoin dynamics, market overview. Findings synthesized into `notes/ct-kol-research.md` and `notes/crypto-landscape.md`
- **Shift clarification**: The 6am shift is Tuesday 23 Sept (first day). Today (Friday 19 Sept) is NOT a shift day. Information came from Sir directly when setting up the routine. Calendar now tracks this explicitly
- **Crypto monitor alert format improved**: card-style layout with separator lines, emoji anchors (🔍, 🪙, •, 🔇), key info at top, bullet sections, noise section at bottom. Cleaner, easier on the eyes
- **All 4 cron jobs created and working**:
  1. Morning Greeting — 4:30am daily ✅
  2. 11am One-Off — today at 11:00am ✅
  3. Crypto Narrative Monitor — every 30 min, 24/7 ✅
  4. Daily Check-In — 8pm daily ✅
- **Milestones updated**: All items marked done as of 19 Sept. 13 items completed today alone
- **Hermes log updated**: This session recorded in full

---

## Pending / Next steps

- **First priority**: Confirm Sir's shift roster with Asda — update calendar if different from Mon-Fri assumption
- **Crypto bot refinement**: Get Sir's input on specific KOLs to track, which coins beyond the watchlist, voice vs text alerts, how deep CT research should go
- **Monitor alerts layout**: Sir wants nicer formatting — improved to card-style. Iterate based on feedback
- **Daily check-in**: First run at 8pm tonight. Sir to evaluate and give feedback
- **Switch to Gemma 4**: when ready, switch Hermes to Ollama provider
- **Test smoothie**: do one run before Tuesday
- **Practice commute**: if possible
- **Meal prep**: shop + cook before Tuesday

---

*Last updated: 19 Sept 2026*