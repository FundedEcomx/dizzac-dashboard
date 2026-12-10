# THE ARCHIVE LIST

Short version of the assessment delivered in chat. FounderOS stays.

---

## KEEP — FounderOS (552 MB)

**What it is:** A Telegram bot that acts as an AI co-founder / business OS.
Python, python-telegram-bot + Supabase + Gemini + Flask dashboard.

**Why keep it — this is not dead weight:**

- It's a **complete, working product**, not a sketch. 25+ modules, real
  CRM/pipeline/calendar/content/ads/leadgen, weekly briefings, Supabase backend.
- It has a **7-model AI fallback chain already built** —
  `gemini-2.5-flash → gemini-2.0-flash → flash-lite → Groq llama-3.3-70b →
  llama-3.1-8b → mixtral-8x7b → gemma2-9b`. That's the exact architecture we're
  building elsewhere. **It's a reference implementation you can lift from.**
- It already uses **Tavily for web search** and Groq for intent classification —
  the "agents that do real research" you want.
- It does CRM, pipeline, proposals, invoices — i.e. **the boring sales admin that
  actually earns money**, which is exactly the thing AI agents should be doing.
- **552 MB is nothing** on a 460 GB drive with 164 GB free.

**Honest problems:**
- Last touched **5 June 2026** — 4 months cold.
- Its own `test_results.txt` lists **broken flows**: profile onboarding has
  dead steps, dashboard buttons not routing.
- Needs Supabase credentials + a Telegram token to run. Check those still work.

**Verdict: KEEP. This is your highest-value dormant asset.** It's not a content
toy — it's a business OS. When you're ready, this is a *sellable product* or the
backbone of your service business.

**Suggested next step (not now):** read `SESSION_HANDOFF.md`, get it running
again, fix the two broken flows. That's a Level 2 task.

---

## KEEP, PARKED

| Thing | Why | When |
|---|---|---|
| **Content engine** (Higgsfield/Claude) | Real portfolio work. Needs paid subs to produce at volume. | When you have a client or £ to spend |
| **Seedance 2.5 / video models** | Directly makes AI creative services sellable | First paid upgrade |
| **StarNet deliverables** | Your agent builds | Ongoing |
| **Screenshots folder** | Tidy later | Low priority |

---

## Desktop tidy plan — for approval, nothing moved yet

**Current:**
```
~/Desktop/
├── Dizzac-Workspace/     ← docs (SYSTEM-MAP, PROTOCOL, MONEY, AI-ROUTING, AI-PLAN, AI-DIRECTION)
├── content desktop/      ← FounderOS + content stuff
├── applications/         ← StarNet.app
├── StarNet deliverables/ ← agent builds
└── screenshots/          ← loose screenshots
```

**Problem:** 6 doc files in one flat folder (already getting messy), plus
scattered project folders with no clear home.

**Proposed:**
```
~/Desktop/
├── Dizzac-Workspace/          ← keep exactly as is, it works
│   └── docs/                  ← move the 6 .md files here
├── projects/
│   ├── FounderOS/             ← moved from content desktop/
│   └── StarNet deliverables/  ← moved
├── apps/                      ← StarNet.app
└── screenshots/               ← archived by date
```

**Rules I'd follow:**
1. **Nothing deleted.** Only moved, and only when you say so.
2. **Archive, don't delete.** Unknown → `archive/` folder, revisit quarterly.
3. **Two new top-level folders max** (`projects/`, `apps/`). More than that and
   you've just moved the mess.
4. **Docs dated** so you know what's current.

**I have NOT moved anything.** Say "yes, do the tidy" and I'll do exactly the
above, with a manifest of what went where so you can reverse it.
