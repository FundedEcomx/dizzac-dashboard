# SYSTEM MAP — Dylan

One page. What exists, what runs, what talks to what, how to control it.
Last updated: 3 Oct 2026.

---

## The one-line version

> **Hermes desktop (you) and StarNet (your agents) both use cloud models —
> Gemini and Groq. Ollama is manual-only. Telegram is your phone.**

---

## The three machines

| Machine | RAM | Role | Status |
|---|---|---|---|
| **MacBook** (this one) | 16 GB | Primary — Hermes + StarNet | ✅ Active |
| Gaming laptop | 16 GB | Second node, later | ⏸ Not set up |
| Gaming PC | 8 GB | Too small for local models. Gateway/terminal only | ⏸ Not set up |

---

## What runs on the MacBook

| Service | RAM | Start | Stop |
|---|---|---|---|
| **Hermes desktop** (this app) | ~978 MB | Open the app | Quit the app |
| **Hermes gateway** (@WeWantHermes_bot) | ~377 MB | `hermes gateway start` | `launchctl bootout gui/$(id -u)/ai.hermes.gateway` |
| **StarNet** (agents) | ~500 MB | Open the app | Quit the app |
| **Ollama** (local model) | **+8 GB** | `ollama serve` | `pkill -f "ollama serve"` |
| **Crypto gateway** | — | Unloaded | — |

**The RAM rule:** all three cloud systems together = ~1.9 GB ✅.
Add Ollama = ~10 GB ❌ on a 16 GB Mac. **Never run Ollama + StarNet together
unless you've chosen to.**

---

## The model flow

```
        YOU
          │
    ┌─────┴──────┐
    ▼            ▼
Hermes      StarNet agents
desktop         │
    │           │
    └─────┬─────┘
          ▼
    ┌──────────────────────────────────┐
    │  CLOUD (default, always on)      │
    │  1. Gemini 2.5 Flash   ~250/day  │
    │  2. Groq               free tier │
    │  3. OpenRouter free    50/day    │
    └──────────────────────────────────┘
          │ only if all fail
          ▼
    ┌──────────────────────────────────┐
    │  LOCAL Ollama (manual only)      │
    │  qwen2.5-abliterate:14b          │
    └──────────────────────────────────┘
```

**Current Hermes chain** (verified working):
`nous stealth/space-bunny-alpha` → `gemma4:12b` (local) → `gemini-2.5-flash`
→ `openrouter free`

⚠️ **To change later:** move Gemini ahead of local, so a Gemini hiccup doesn't
drop you into the slow 8 GB path.

---

## Telegram

| Bot | Profile | Chat | Purpose |
|---|---|---|---|
| **@WeWantHermes_bot** | default | 996815240 | You talking to Hermes |
| **@cryptonara_bot** | crypto | 996815240 | Crypto alerts — **currently unloaded** |

**Telegram is your phone interface.** No app needed.

⚠️ Both bots currently deliver to the **same chat**. When cron comes back, each
job needs `--deliver telegram:<chat_id>` or `bot-chat:<chat>:<profile>` to stop
them crowding each other.

---

## Scheduled jobs — ALL PAUSED

7 jobs, all `enabled=False`. **This survives reboot and gateway restarts.**

| Job | Cadence | Resume with |
|---|---|---|
| Crypto Narrative Monitor | 30m | `hermes cron resume 699c896d1b4a` |
| 4h Proactive Check-in | 4h | `hermes cron resume dfbf00dd9d48` |
| 6-Hour Chess Check-In | 6h | `hermes cron resume 069997bbaabb` |
| 12h Memory Consolidation | 12h | `hermes cron resume 4e1a026b05c2` |
| Morning Greeting | 4:30am | `hermes cron resume 0ddc8db30e59` |
| Daily Voice Note | 8am | `hermes cron resume 44fa47560734` |
| Lead Gen Scanner | 24h | `hermes cron resume 7bfe23a0faec` |

**Rule:** only re-enable a job when the thing it reports on actually works.
A notification about a failure is noise.

---

## Where your files live

| Folder | What |
|---|---|
| `~/Desktop/Dizzac-Workspace/` | **Your docs live here** (this file + 3 others) |
| `~/Desktop/content desktop/FounderOS` | 552 MB Python project, self-improvement system, last touched June — **keep** |
| `~/Desktop/applications/` | StarNet.app |
| `~/Desktop/StarNet deliverables/` | Agent builds |
| `~/bin/ai-status` | Run this to see live status |

**Docs:** `SYSTEM-MAP.md` (this) · `PROTOCOL.md` (daily routine) ·
`MONEY.md` (finances) · `AI-ROUTING.md` (technical detail)

---

## Backup habit

Anything that changes state gets a timestamped backup:
`*.pre-ollama-20261003-*` in the relevant folder. You have several. Delete them
only when you're sure you don't need to roll back.
