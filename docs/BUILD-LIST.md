# THE BUILD LIST

4 Oct 2026. Two columns: **you** and **me**. Nothing starts until you say go.

**Rule that governs everything below:** *a task is never left hanging when the
string to tie it off is already in my hand.* If I can finish it, I finish it.
Nothing arrives at you half-done.

---

## 🔴 HANGING RIGHT NOW — I finish these first, no input needed

These are mine. They've been left too long already.

| # | Task | State | Time |
|---|---|---|---|
| **H1** | ⭐ **Wire `voice.py` into `main.py`** | Built + tested, **called from nowhere.** One `MessageHandler` + a reply. | 30 min |
| **H2** | **Automation 1 — missed-enquiry auto-chase** | Not built. The £3k one. | 90 min |
| **H3** | Supabase test-data wipe | Backup done (238 rows). Wipe `businesses`/`leads`/test rows. | 20 min |
| **H4** | `DASHBOARD.html` | I can write this myself — I have all the numbers. | 25 min |
| **H5** | LaunchAgent for FounderOS | So it survives reboots. Currently foreground-only. | 15 min |
| **H6** | Fix `TODAY.md` weekly rollover | Currently hardcoded to Sun 4 Oct. | 10 min |

⚠️ **H1 is the one that matters.** Right now the best feature I've built does
nothing. That's the definition of hanging.

---

## 🟡 NEEDS YOU — but nothing blocks until Stage 2

| # | Task | Why | Time |
|---|---|---|---|
| **Y1** | Google OAuth client (5 min in browser console) | Unlocks Calendar pomodoros. I can't do this — browser console. | 10 min |
| **Y2** | ⭐ **Run FounderOS on YOUR business** | "Would I pay for this?" answered. No demo needed — you *are* the demo. | ongoing |
| **Y3** | Use your own Gmail as the send address | App password from Google. I'd rather not touch it. | 5 min |
| **Y4** | Companies House REST key | **Stage 3 only.** Not needed until automations exist. | 10 min |
| **Y5** | Ankle: GP/physio if still swollen Monday | Your call. I'm not nagging beyond saying it once. | — |
| **Y6** | Revoke Gmail OAuth + rotate Supabase/Telegram keys | Both in this chat. Security. | 10 min |
| **Y7** | Decide: **sell FounderOS, or use it to run businesses?** | I flagged this before; still unanswered. It changes what I build. | 1 min |

---

## 🟢 I CAN DO THE MOMENT YOU SAY GO

### Stage 0 — finish what's hanging (2.5 hrs)
H1 → H3 → H5 → H6 → H4

**Nothing needed from you.** Pure build.

### Stage 1 — the £3k automation (2 hrs)
- **Automation 1:** missed-enquiry auto-chase (48h → 7d → flag)
- **Automation 2:** lead sequence — AI writes, tracks, follows up
- **Wire voice into it** so a spoken note creates a lead automatically
- Tests against real Supabase

**Nothing needed from you** until I want your Gmail send address (Y3).

### Stage 2 — it runs on you (your call when ready)
- You use it to get your first client
- I fix whatever breaks while you use it
- **This is the proof.** No demo, no case study — you are the test

### Stage 3 — sellable (needs Y1, Y4)
- Companies House lead scraper
- Demo business #1 (trades) built in the real thing
- Compliance checklist — your idea, nobody's selling it

---

## 📌 THE ORDER, AND WHY

```
  HANGING TASKS FIRST  →  AUTOMATIONS  →  USE IT ON YOURSELF  →  SELL
  (mine, no input)       (mine)          (yours — the proof)      (only then)
```

⚠️ **Stage 3 is deliberately last.** You said you wouldn't pay for something
that hasn't worked for you personally. That's correct, and it means cold email
stays parked until you've got your own first client out of this thing.

**Cold outreach = ~£0 of value if the system doesn't work. One client = proof
that it does, which makes every subsequent email stronger.**

---

## ⚡ WHAT I'LL DO RIGHT NOW IF YOU SAY "GO"

```bash
# 1. Wire voice into main.py         (30 min) — the orphaned feature
# 2. Build automation 1              (90 min) — missed-enquiry auto-chase
# 3. Wire supabase into launchd      (15 min) — survives reboots
# 4. Wipe test data                  (20 min) — backup already taken
# 5. Fix TODAY.md rollover           (10 min)
# 6. Build DASHBOARD.html            (25 min)
```

**~3 hours, zero interruptions for you, nothing needed from you.**

Then I hand back something that runs on its own — which is the thing you said
you couldn't get to before.

---

## ❓ ONE THING I NEED DECIDED

**Y7: are we selling FounderOS, or using it to run businesses?**

I've been assuming **selling** — that's what the cold email plan was built
around. But your last message sounds more like you want **it to work for you
first**, which might mean *use* it, then sell.

They're different builds:
| | If SELLING | If USING it yourself |
|---|---|---|
| Automations needed | Multi-client, generic | Personal: leads → quotes → invoices |
| First goal | A demo business | **Your** first client |
| Dashboard | Admin panel for your clients | Just yours |

**Doesn't have to be permanent** — but it changes Stage 1. I'd rather ask than
build the wrong thing.

---

**Say "go" and I'll start on Stage 0 immediately. Or answer Y7 and I'll
adjust first.**
