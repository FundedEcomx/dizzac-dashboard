# Your AI Setup — Where Things Stand & Where To Go

Written 3 Oct 2026. Read this before changing anything.

---

## 1. The honest problem

It isn't "no tokens." It's that you're running **three agent systems that each
want their own model**, on a 16 GB laptop.

| System | What it is | RAM when running |
|---|---|---|
| **Hermes desktop** | This chat window | ~978 MB |
| **Hermes gateway** | Telegram bot (main) | ~377 MB |
| **StarNet** | Your agent station | ~500 MB + model |
| **Local model** | gemma4:12b in VRAM | **~8 GB** |

Current free memory: **1.2 GB.** Swap: 1.9 GB in use.

**8 GB local model + 978 MB desktop + StarNet does not fit in 16 GB with room
to breathe.** That's the ceiling you're bumping into. It's not a model-quality
problem — it's a capacity problem, and it's why things feel sluggish and why
you'd rather shut things down.

---

## 2. What you actually have (free, working)

| Resource | Status | Real limit |
|---|---|---|
| **Gemini 2.5 Flash** | ✅ working, key valid | ~1500 req/day — **plenty** |
| **Nous Portal** | ✅ working (this chat) | your plan |
| **gemma4:12b** local | ✅ installed, works | unmetered but slow + RAM-hungry |
| **qwen 14B** local | ✅ installed, works | same, slightly better at StarNet |
| OpenRouter free | ❌ exhausted | 50/day, resets 01:00 |

**You have roughly 1,500 free fast requests a day.** That's a lot. The instinct
to lean on local models "to save tokens" is solving a problem you don't have,
at the cost of the RAM you do have.

---

## 3. Measured: local models are slow enough to matter

| Task (with realistic StarNet prompt) | gemma4:12b | qwen 14B | Gemini Flash |
|---|---|---|---|
| Tool call | 11s | 14s | ~1s |
| Multi-step tools | 24s | 16s | ~2s |
| Realistic ~10k prompt | **75s + sometimes empty** | 71s | ~1s |
| RAM | ~8 GB | ~9 GB | 0 |

gemma4 also **burned all 200 tokens reasoning and returned nothing** on the
realistic prompt. That's not a fluke — it will happen in StarNet regularly.

**Conclusion: local models are an emergency floor, not a daily driver.**

---

## 4. Where you're going

```
        YOU ──► Hermes desktop (thinking, planning, talking)
                 │
                 └──► Gemini Flash  ← the workhorse, free, fast

        StarNet agents ──► Gemini Flash  ← each agent its own model, same key
                            │
                            └──► local Ollama (only if Gemini fails)
```

**One brain, two front-ends.** Hermes desktop for you. StarNet for agents.
Both talking to Gemini. Local models only as the emergency floor.

### Why this solves your problems

| Problem | Solution |
|---|---|
| "no tokens" | Gemini gives ~1500/day. Not the constraint. |
| "agents each need a model" | They share one Gemini key. No per-agent RAM. |
| "StarNet is slow" | Stop pointing it at a 12B. Point it at Gemini. |
| "uses too much memory" | Local model only loads when Gemini is down. |
| "no direction" | One rule: **Gemini first, local only as backup.** |

---

## 5. The plan, in order

### Step 1 — Point StarNet at Gemini (biggest single win)

Do this **in StarNet's UI** (that's the layer that sticks):

- Settings → Providers → **Gemini**
- Paste your Google API key (the one now in `~/.hermes/.env`)
- Set each agent's model to `gemini-2.5-flash`

**Then `ollama serve` becomes optional** — StarNet stops needing it day to day.

### Step 2 — Keep one local model as the floor

Keep **qwen 14B** (better than gemma4 at StarNet tasks, measured). Don't
download anything else — you have the RAM ceiling already.

Use it when: Gemini is down, or you want private/offline work.

### Step 3 — Decide what the crypto bot becomes

You said you want it engineered through StarNet. Right now the crypto work is
**7 cron jobs in the Hermes default profile** — not in the crypto profile at
all. That's the mess to clean up.

Suggested: move crypto monitoring **into StarNet** as agents, and delete the
Hermes cron jobs that duplicate it.

### Step 4 — Decide what stays switched on

Not everything needs to run at once. Suggested default:

| Service | When to run |
|---|---|
| Hermes desktop | When you're working with me |
| Hermes gateway | Only if you want Telegram check-ins |
| StarNet + Gemini | When you're using agents |
| Ollama (local model) | **Only** when Gemini is failing |

---

## 6. Memory budget (how to stay under control)

| Running | Free RAM (approx) |
|---|---|
| Nothing AI | ~8 GB ✅ |
| Hermes desktop only | ~7 GB |
| Desktop + gateway | ~6 GB |
| Desktop + StarNet + Gemini | ~5 GB ✅ **sensible daily setup** |
| + Ollama 8 GB model | **~0 GB** ❌ swap thrash |

**The rule: don't run Ollama and StarNet together unless you need the local
model.** Gemini-based StarNet + desktop is the setup that leaves you room.

To free things:

```bash
launchctl bootout gui/$(id -u)/ai.hermes.gateway   # stop Telegram bot
hermes gateway start                                # start it again
hermes cron list                                    # see the 7 jobs
```

---

## 7. Honest limitations

- **Gemini's free tier is real but not unlimited** — ~1500 req/day. On a heavy
  day you could hit it. When you do, the local model catches you.
- **Your data goes to Google.** Fine for normal work; keep anything sensitive
  on the local model.
- **Local models are genuinely worse** at multi-step agent work than Gemini.
  That's a capability gap, not a config problem.
- **16 GB is the binding constraint** for the whole setup. Adding more local
  models or running StarNet + Ollama + desktop together will always feel
  broken. That's physics, not a bug to fix.
- **OpenRouter free is 50/day** and currently dead. Don't build anything that
  depends on it.

---

## 8. What I recommend you do next

Pick one and I'll do the work:

1. **"Set StarNet to Gemini"** — I'll walk you through it, then we delete the
   duplicate Hermes crypto cron jobs. Biggest win, least effort.
2. **"Show me what the 7 cron jobs actually do"** — full breakdown, then you
   decide what to keep.
3. **"Turn everything off except Gemini"** — cleanest memory state, then build
   up from there.

There's no rush and nothing is on fire. Both bots are stopped or idle, Ollama
is off, and your config is saved. This is a "decide the shape" conversation,
not a repair job.
