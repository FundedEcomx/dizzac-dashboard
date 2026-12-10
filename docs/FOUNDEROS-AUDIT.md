# FOUNDEROS — what it ACTUALLY does

Read-only audit, 4 Oct 2026. **No code changed.** This is the honest version,
because you asked me to show you rather than tell you it works.

---

## The headline finding

**FounderOS is 18,086 lines of modules + 1,254 of main.py, and it is almost
entirely USER-TRIGGERED.**

You press a button → it does a thing. That's genuinely useful. **But it does
nothing while nobody's pressing buttons.**

### Every scheduled job in the entire codebase — all 4:

| Job | When | What it does |
|---|---|---|
| `check_notifications` | every 1 min | Checks a table for rows *you* created |
| `cleanup_chat_history` | 3:00am daily | Deletes chat rows > 30 days old |
| `send_review_nudges` | 10:00am daily | **Nudges you** to do a weekly review |
| `send_weekly_review` | Sunday 8:00am | **Asks you** to review your stats |

**Three of four are housekeeping or reminders. Zero do client work.**

⚠️ **So: does FounderOS save a business £3,000/month on its own today? No.**
It saves *you* time when you use it. A client still has to press the buttons.

That's not a fatal flaw — plenty of businesses pay for software that needs
clicking. **But it changes what you can honestly claim in the pitch.**

---

## What it's genuinely strong at

| Module | Lines | What it does |
|---|---|---|
| **website.py** | **3,713** | **Website builder** — generates and deploys via GitHub |
| email.py | 1,746 | Email campaigns, HTML newsletters |
| admin.py | 1,389 | Admin dashboard (Flask) |
| business.py | 1,037 | Business setup, launch plans |
| onboarding.py | 973 | Profile + business wizard |
| crm.py | 772 | Contact management |
| calendar.py | 685 | Calendar with month/day views |
| pipeline.py | 494 | Deal pipeline |
| content.py | 485 | Content generation |
| briefing.py | 456 | Weekly AI business summaries |

**78 database writes across 201 reads.** That's a real working system — not a
sketch. It stores and manipulates actual business data.

### 34 commands
`/crm /pipeline /calendar /todo /research /plan /progress /support /sales
/offer /launch /leadgen /ads /clips /email /invoice /proposal /feedback /admin`

### 28 callback flows
`ai biz build cal clips contmenu crm del email launch leadgen lib mgr notif
offer pipe prof prog proj sales tool`

---

## ⚠️ The imbalance nobody's looked at

```
website.py   3,713 lines   ← website BUILDER
crm.py         772 lines   ← the thing that stops you losing jobs
pipeline.py    494 lines
```

**The website builder is 5× bigger than the CRM.** You spent your time on the
module that looks impressive in a demo, not the one that pays for it.

A plumber doesn't need a website — most have one. **He needs his phone to
ring back at 8pm.** That's the £3,000/month, and it's 494 lines.

---

## So how WOULD it save a client £3k/month?

Here it is, honestly. Three tiers:

### What it does TODAY (defensible in a pitch)

| FounderOS action | Saves a plumber |
|---|---|
| Log a missed call, chase it next morning | 1–2 jobs/mo = **£400–1,000** |
| Log every enquiry → never lose one | **2–3 jobs/mo = £800–1,500** |
| Weekly review → spot the quiet downturn | **Priceless but unquantified** |
| Answer "what did I do today" in 2 seconds | 15 min/day = **£200+/mo of labour** |

**Defensible total: £1,500–2,500/month of recovered time and work.** Real, but
**not £3,000** — and it depends on the owner pressing buttons.

### What it could do if wired for autonomy (NOT built yet)

This is the honest gap. These are the automations that would make it £3k+:

| Automation | Why it's worth it | Status |
|---|---|---|
| **Every unanswered call → auto follow-up SMS** | The £3k. Directly. | ❌ not built |
| **Lead chased after 48h with no reply** | Converts dead leads | ❌ not built |
| **Review replies → book jobs automatically** | Turns interest into revenue | ❌ not built |
| **Voice note → job logged** | The killer feature | ⚠️ built, not wired |
| **Weekly "you had 4 enquiries, 2 chased, £X pipeline"** | Accountability | ⚠️ exists but data is only what you enter |

**That's your roadmap.** Not a rewrite — 4 specific automations on top of
working code.

### What it should NOT claim

| Claim | Why it's a lie |
|---|---|
| "Saves £3,000/month" | Only true if the automations above exist |
| "Runs your business" | It's a **notebook**, not an agent |
| "Legal help" | Nothing in the code does legal work |
| "Account analysis" | `ads.py` is 176 lines, 1 read, 0 writes |

⚠️ **Selling those would be the first bad review you'd ever get.**

---

## The thing that actually matters most

Your weakest point isn't the code — it's that **nothing tells you which of
these features to build next.**

You asked "what's next?" five times tonight. The honest reason: you have 34
commands and no map.

**Fix that first.** A client-facing "what this saves you" page, and an
internal "what's live vs what's aspirational" list. Both are an afternoon.

---

## Verdict

| | |
|---|---|
| Is the code real? | **Yes.** 18k lines, 78 writes, working DB. |
| Does it work standalone? | **No** — needs a human pressing buttons |
| Can a client be saved £1.5–2.5k/mo using it? | **Yes, if they use it** |
| Can it reach £3k+? | **Yes, after 4 specific automations** |
| Should you sell it now? | **Yes — but sell what it does, not what you hope it will do** |

**The pitch that works:** *"I'll set up a Telegram system that tracks every
enquiry you've missed and chases it so it doesn't go cold."*

That's true today, it's the £3k, and you can build the automation in a week.

---

## 🎤 Voice — your actual differentiator

Tonight's test, live:

> **IN:** "erm so yeah you know like i just uh got a call from a customer um
> they want a quote for a boiler and they're in **week and wick** sorry weekend,
> no hot water at all it's like urgent, ring them back"
>
> **OUT:** "A customer called requesting a boiler quote. They have no hot water
> and it's urgent. Please ring them back."

Filler stripped, `week and wick` → `weekend`, urgency kept. **£0 to run** —
Groq Whisper on your existing key.

**Still not wired to Telegram.** That's the highest-value hour you can spend.
It's also the only feature no competitor has. IONOS sells a £39/mo phone bot
that doesn't know the word "boiler."

---

## Your "own agents with your own API keys" idea

**Yes, and it's good** — but do it after the first client, not before.

It already has the shape: `ai_utils.py` has a 7-model fallback chain, and
`intent_router` does model selection. What's missing is a UI to pick which
provider a business uses. That's a settings screen, not an architecture change.

**The version that matters commercially:** let a client paste their own
Anthropic key so FounderOS runs on their account. That's how you sell to
people who don't trust you with their data — and it's how you get referrals.

⚠️ But: it's a Level 3 feature. **It sells nothing until you have a client.**
