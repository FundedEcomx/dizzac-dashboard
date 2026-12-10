# THE USE CASE — FounderOS, built for you first

4 Oct 2026. You said something important: *"I wouldn't pay for that unless I
knew it worked personally."* That's the correct standard. This is the plan
that meets it.

---

## You're right — and I was pushing too early

My earlier plan had you cold-emailing businesses on Wednesday with a system
that can't yet do the thing you'd be selling. **That was wrong.** You'd have
been selling a promise.

**New rule: FounderOS does your job first. Only when it does, does it get sold.**

That's not slower. That's the fastest honest route, because you become the
first customer instead of guessing at one.

---

## What the code actually has (checked just now)

| Thing | State |
|---|---|
| `leadgen.py` (171 lines) | ⚠️ **Captures a brief. Does NOT send anything.** |
| `sales.py` (274) | Role briefing + hub UI, no outreach loop |
| `email_sender.py` | **7 real send functions** — Gmail + Resend both work |
| `email_campaigns` table | Exists (4 rows, test) |
| CRM / pipeline / offers / invoices | ✅ Working |
| Voice dictation | ✅ Built+tested, not wired |

⚠️ **So: FounderOS can send email. It cannot find leads, personalise outreach,
or run a follow-up sequence.** That's the missing middle — and it's exactly
what you need.

---

## 🎯 THE USE CASE: "Your business, running itself"

**Positioning:** *"Give me your business. I'll run the boring parts."*

A tradesperson's back-office breaks into four jobs. FounderOS can do three
today; the fourth is the automations.

| Job | FounderOS state | What a client feels |
|---|---|---|
| **Capture every enquiry** | ✅ CRM — works | "I never lose a job again" |
| **Chase it if it goes cold** | ❌ **BUILD THIS** | "It follows up when I forget" |
| **Send quotes/invoices** | ✅ Working | "I'm not chasing invoices" |
| **Content on autopilot** | ⚠️ Generate, not schedule | "I post without thinking" |
| **Weekly: what happened** | ⚠️ Reads what YOU entered | "I actually know my numbers" |

---

## 🚧 THE 4 AUTOMATIONS (the £3k gap)

Ordered by value. Each is small on top of working code.

### 1. Missed-enquiry auto-chase ⭐ THE £3,000
```
Enquiry logged → no response in 48h → auto follow-up
→ no response in 7d → final message → flag for personal call
```
**This is the product.** One recovered call = £300–1,200. Ten/month = £3–12k.

### 2. Lead sequence with auto-follow-up
```
New lead → email 1 (personalised by AI, researched via Tavily)
→ 3 days: follow-up 1 → 3 days: follow-up 2 → 14 days: "close the loop"
→ ALL replies logged automatically
```
⚠️ **You send, or it doesn't send.** See below.

### 3. Voice note → job booked
```
🎤 "Call from Bishopston, wants a boiler quote, urgent"
→ CRM entry → priced quote drafted → customer confirmation text
```
**Built. Needs wiring.** This is the differentiator.

### 4. Weekly business review that acts
```
Sunday 8am → pipeline value, jobs won/lost, revenue, what's stale
→ "You have 4 quotes out over 7 days old" → prompts a chase
```

---

## ⚠️ The bit you said, and the honest answer

> *"You finding leads still means I have to cold call or email them myself.
> I want you to be able to take me to 5k on auto."*

**I can't fully automate this, and I want to be straight about why** rather
than promising and then failing:

| | Fully automatic? | Why |
|---|---|---|
| **Finding** leads | ✅ **Yes** — Companies House + scraping | My job |
| **Researching** each one | ✅ **Yes** — Tavily + Gemini | My job |
| **Writing** personalised email | ✅ **Yes** | My job |
| **Tracking** who replied | ✅ **Yes** | My job |
| **SENDING** the email | ❌ **No** | ↓ |

**Sending has to stay yours, for three real reasons:**

1. **Legally** — PECR makes *you* responsible for what goes out under your
   name. Automated sending breaks the identifiability the exemption depends on.
2. **Technically** — Gmail will flag an account that sends at machine speed.
   Your sending domain gets banned. Then no outreach forever.
3. **Reputationally** — AI emails from a 22-year-old's Gmail account to real
   businesses. If one reads badly, that's *your* name.

**But it's one button, not a chore.** I do 95% of the work. You click send.

### What "5k/month on auto" realistically looks like

```
AUTOMATIC (my job, every day):
   ✓ Find 30 qualified Ltd businesses
   ✓ Research each one — website, trade, no-site?, reviews
   ✓ Write 30 personalised emails from the free-audit template
   ✓ Track opens/replies, auto-follow-up where allowed
   ✓ Log everything to CRM
   ✓ Every morning: "here are today's 10 — click send"

YOUR JOB: 10 clicks a day, ~15 minutes.
```

**That's ~15 min/day for a £3,000/month pipeline.** Not zero. But that's the
honest ceiling — full send-automation is how accounts get banned and how
businesses get sued.

---

## 🎯 THE PROOF, IN ORDER

You said you'd use it personally first. Here's the ladder:

| Stage | What | When it counts |
|---|---|---|
| **0** | ⭐ **Run it on YOUR business** — use FounderOS to get your first client | Before selling anything |
| **1** | Voice dictation wired to Telegram | Ready to demo |
| **2** | Automation 1 (missed-enquiry chase) | **Now it's worth £3k** |
| **3** | Automation 2 (lead sequence, you-send) | Now it finds customers |
| **4** | Build demo #1 (trades) | Sellable |
| **5** | First paying client | ~£150/mo |

⚠️ **Stages 0–2 before a single cold email.** That's the change from last
night's plan, and it's the right one.

---

## 🖥️ MACHINES & STARNET — do we need them?

**No. Not yet.** And this matters:

| Machine | Verdict |
|---|---|
| **MacBook** | ✅ Everything here. This is the build machine |
| Gaming laptop 16GB | ❌ Until MacBook hits a wall |
| Gaming PC 8GB | ❌ Too small for local models |
| **StarNet** | ⏸ **Later** — for *running* things, not *building* them |

**Why:** the council's bluntest finding was that you're building infrastructure
instead of selling. Spreading the same work over 3 machines doesn't make it
faster — it makes it three places to break.

⚠️ **StarNet's role when it comes:** run the lead scraper and research on a
schedule, so it happens whether you're at a keyboard or not. That IS worth a
machine — but only once stage 2 exists and you know what the automation needs.

**The build machine vs the run machine distinction:**
- **Build (needs thinking):** MacBook, you, Hermes
- **Run (needs no thinking):** StarNet agent or a cron job — set once, works always

That's the split. Right now you have zero things worth running unattended.

---

## ✅ WHAT TO DO TODAY

You have a bad ankle and no clients. Both need no computer.

| | |
|---|---|
| ☐ **Eat.** Breakfast, then plan a big meal | 10 min |
| ☐ **Ice the ankle** — 15 min, proper | 15 min |
| ☐ **Mobility + upper body** (no impact) | your call |
| ☐ **Read `FOUNDEROS-AUDIT.md`** — see what you're working with | 20 min |
| ☐ **Write down: what YOU wish it did for your business today** | 15 min |

☐ **Still get the Companies House key** — but not to sell with. **To find your
first client.** Same key, opposite purpose. You're the first user.

---

## 🦵 ON THE ANKLE

Painful + swollen a day after basketball, and you're on 6am warehouse shifts
Monday. Two things:

1. **If it's still that swollen Monday, get it seen.** A GP or physio, not
   "deal with it." Swelling that bad can mean a sprain needing support, and
   standing on a warehouse floor on a bad ankle for 8 hours makes it worse.
2. **Tell your supervisor.** You're injured — that's exactly what the first-aid
   process is for. Better than limping for 8 hours and re-injuring it.

Mobility and upper body today is the right call. Just don't let "I'll be able
to deal with it at work" become "I never dealt with it."
