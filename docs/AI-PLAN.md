# Your AI System — The Plan

Written 3 Oct 2026. This replaces guesswork with a shape.

---

## 1. The headline

You CAN run Hermes desktop + Hermes gateway + StarNet at the same time.
Measured cost: **~1.9 GB total. That fits your 16 GB Mac with room to spare.**

What does *not* fit is adding an 8 GB local model on top (9.9 GB total). So:

> **Run all three systems cloud-first. Load a local model only when you
> deliberately choose to, and only when you're sitting at the computer.**

That's exactly the rule you described wanting. It's also achievable.

---

## 2. Your rule, written down

| Situation | Model | Why |
|---|---|---|
| **Away from the computer** (phone, work) | Gemini 2.5 Flash | Free, fast (~1s), does real web research |
| **At the computer, want privacy/offline** | Ollama (qwen 14B preferred) | Unmetered, costs 8-9 GB RAM |
| **Gemini down / quota hit** | Local fallback | Keeps things alive |

**Local models are opt-in. Never a background dependency.**

---

## 3. Verified: everything you asked for is possible

I checked the actual tooling rather than assuming:

| Want | Reality |
|---|---|
| Cron posts to one specific Telegram chat, not the main channel | ✅ `--deliver telegram:<chat_id>` |
| Crypto bot gets its **own** Telegram chat | ✅ `--deliver bot-chat:996815240:crypto` |
| Per-job model/provider override | ✅ `hermes cron edit --model X --provider gemini` |
| Cron on cloud instead of local Ollama | ✅ change `cron.model` in config |
| **Grok without paying** | ✅ StarNet has `grok` **device-code OAuth** — no API key, no funds. Needs SuperGrok/X Premium+ |
| Hermes + StarNet in parallel | ✅ ~1.9 GB combined |

---

## 4. The three-machine idea

You have: MacBook 16 GB, gaming laptop 16 GB, gaming PC 8 GB.

**My honest recommendation: start with ONE machine done properly.**

Running three installs means three configs, three sets of keys, three things to
update when a provider changes, and three places for a cron job to silently
fail. It's a lot of surface area for a system you haven't finished designing.

**But** the multi-machine idea is good *eventually*, for a specific reason:
your phone is always with you, the Mac is the "full" machine.

### Sensible order

**Phase 1 — Mac does everything (now)**
Hermes desktop + gateway + StarNet, all Gemini. Prove it works daily.

**Phase 2 — Add the gaming laptop as a second node**
Install Hermes there. Point its cron at *different* jobs (research, lead gen)
so the two machines share the workload rather than duplicate it.

**Phase 3 — Gaming PC (8 GB)**
8 GB is too small for local models AND a full stack. Use it as a lightweight
node: Hermes gateway only, or a remote desktop into the Mac. **Do not install
Ollama on it.**

**Phase 4 — Phone access**
Already solved: the Telegram gateway *is* your phone interface. No extra app.

---

## 5. Access from your phone

You don't need a new app. You already have it:

- **Telegram gateway** → message Hermes from your phone, get replies.
- **StarNet cron** → pushes results to Telegram; you read them anywhere.

That's the whole "always accessible" requirement. Anything else (a web
dashboard, native phone app) is added complexity for the same outcome.

---

## 6. The architecture

```
   YOUR PHONE
       │
   [Telegram]  ← @WeWantHermes_bot   (you talk to Hermes)
       │           @cryptonara_bot    (crypto alerts, own chat)
       ▼
┌─────────────────────────────────────┐
│  MacBook (16 GB) — the "full" node  │
│                                     │
│  Hermes desktop ──► Gemini Flash    │
│  Hermes gateway ──► Gemini Flash    │
│  StarNet agents ──► Gemini Flash    │
│       │                            │
│       └──► Ollama (qwen 14B)       │
│            ONLY when you start it   │
└─────────────────────────────────────┘
       │
   [later] gaming laptop — Hermes, different cron jobs
```

**One rule that makes this work:** everything defaults to Gemini. Local is a
manual choice, never a silent dependency.

---

## 7. Why Gemini and not local for research

You said you want agents that "web search and actually do good research."

Measured on your Mac:

| | Gemini Flash | gemma4:12b local |
|---|---|---|
| Speed | ~1s | 11-75s |
| Multi-step tool use | reliable | ~75s, sometimes **empty reply** |
| Web research quality | strong | weak |
| RAM | 0 | 8 GB |
| Cost | free (~1500/day) | free but slow |

Local 12B models are not good researchers. That's a capability gap, not tuning.
**Use Gemini for research; use local for private/sensitive/offline work.**

---

## 8. Honest limitations

- **Gemini free is ~1,500 req/day.** Busy days you could hit it. Local catches
  you — but only if it's running.
- **Three machines = three configs.** Do Phase 1 properly before Phase 2.
- **Grok OAuth needs SuperGrok or X Premium+.** It's not free-without-funds; it
  uses your existing subscription. Worth it only if you already pay for X.
- **8 GB gaming PC can't run local models.** It's a gateway/terminal, not a
  compute node.
- **Cron jobs are independent** — a job on the laptop won't know about a job on
  the Mac. Avoid duplicating the same job across machines.

---

## 9. What to do next — in order

1. **Pause the cron jobs you don't want right now** (2 min, reversible)
2. **Switch cron from Ollama → Gemini** so they work when you're away (5 min)
3. **Give crypto its own Telegram chat** so it stops crowding the main channel (5 min)
4. **Point StarNet at Gemini** (10 min, you in the UI, me guiding)
5. **Then** talk about the second machine — not before

Nothing above is urgent. All of it is reversible. Your working setup is saved
and documented, so there's no risk in pausing things while you think.
