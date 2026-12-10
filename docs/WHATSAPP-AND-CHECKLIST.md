# WhatsApp vs Telegram — for FounderOS

Researched 4 Oct 2026. You raised this and you were **half right**. The trust
argument is correct. The cost argument changes.

---

## You're right about trust

| | Telegram | WhatsApp |
|---|---|---|
| A tradesperson's existing habit | Low — bots feel spammy | **High — already on it daily** |
| Feels like a scam? | **Yes** (council's Outsider flagged exactly this) | No |
| Reads as "a business that exists"? | No | **Yes** |
| Setup friction for the user | Search for a bot, /start | **They already have you** |

**A plumber seeing "text me on WhatsApp" is a different reaction to "find my
Telegram bot."** For a £150/month service selling to non-technical people,
that difference is worth real money.

⚠️ And the contact-list idea: **you can't read a client's WhatsApp contacts.**
That's not a feature gap, it's WhatsApp's data protection — the contacts are
theirs, not accessible via the Business API. No legitimate tool does this, and
one that did would be malware. Design the pitch around *him* messaging *you*,
not the reverse.

---

## ⚠️ But WhatsApp now costs money — and it changed 3 days ago

**Meta ended free service messages on 1 October 2026.**

| Type | UK rate |
|---|---|
| Marketing | **£0.0458** per message |
| Utility | **£0.0159** |
| Service | **£0.0159** (first 1,000/mo per number free) |
| **1,000 free service msgs/mo** | then charged |

### What this does to your model

Your pitch: "£150/month, it chases your leads so nothing goes cold."

**If you send 200 chasing texts per client per month:**

| | Cost |
|---|---|
| 200 × £0.0159 | **£3.18/month** |
| 10 clients | **£31.80/month** |
| 20 clients | **£63.60/month** |

**That's ~30% of a £200/mo client's payment going to Meta.** At 20 clients it
eats £64/month out of your £1,500 revenue.

⚠️ Plus a **BSP platform fee** on top (Twilio, 360dialog, Wati etc.) — often
another £20-50/month per number. That can exceed Meta's charge.

---

## The honest comparison

| | Telegram | WhatsApp |
|---|---|---|
| Setup cost | £0 | **£0 API + ~£25-50/mo BSP** |
| Per message | **£0** | £0.0159 (after 1,000/mo) |
| Trust | Low | **High** |
| Voice notes | ✅ | ✅ |
| Existing habits | None | **Everyone** |

### Verdict: **do both, Telegram first**

**Reason: you have zero customers.** At zero customers, per-message costs are
literally zero — you haven't sent anything. Telegram is free and working
*tonight*.

**WhatsApp becomes worth it when:**
- you have clients whose leads are actually being chased (volume)
- you can charge more because trust is higher
- the client is paying £200+/mo, where £3 of messages is noise

⚠️ **Don't build WhatsApp now.** It's a config task in FounderOS
(there's already `channels/` with 25 platform modules), not an architecture
project — but do it for client #3, not client #1.

---

## What I'd actually do

**Now → client 5: Telegram.** Free, proven, working tonight.

**Client 5+ : add WhatsApp** as a second channel. Charge £200/mo instead of
£150 — justify it as "customers text you on WhatsApp, which is where they
already are." The £3 of messages comes out of that.

**Never do:** WhatsApp-only from day one. You'd be paying BSP fees against
zero revenue.

---

## The better idea you had — the compliance checklist

> "If he hasn't got terms and conditions and cookie policies, show it unchecked
> on a list."

**This is excellent and nobody's selling it.** More than half of UK small
business websites are non-compliant (missing T&Cs, privacy policy, cookie
banner, accessibility statement, registered business details). It's a real risk
they don't know about.

**And it's a natural upsell:** audit comes free, the fix is £200-400.

### What a checklist would cover

| Item | Why it matters |
|---|---|
| Terms & conditions | Legal requirement for selling online |
| Privacy policy | **ICO requires it if you collect any data** |
| Cookie consent banner | ICO enforcement, fines up to £500k |
| Registered company number | Required on every business website |
| VAT number if applicable | If turnover > £90k |
| Business address on site | Trust + legal |
| Accessibility statement | Equality Act 2010 |
| Contact details | Consumer Contracts Regulations |
| "Made in UK" / trading name | If trading under something else |
| Insurance certificate | Many contracts require it |

### Why it fits FounderOS perfectly

You already have a **website builder (3,713 lines)** and an admin dashboard.
This isn't new architecture — it's a *report card* on the site it just built.

**That turns the pitch from:**
> "£150/month AI back-office"

**into:**
> "I'll build you a site, and make sure you're actually legal — because one ICO
> complaint costs more than my entire fee."

That's a much better cold email, and it's a **done-for-you £750 project**, which
is what the council said you should be selling.

---

## The revised offer (combines everything)

**£750 one-off — "Compliance + Website"**
1. Build them a site (website.py already does this)
2. Audit it against the 10-point checklist
3. Fix what fails
4. Show them the before/after score

**→ £150/month ongoing** (Telegram back-office, free messaging)
**→ upgrade to £200/month** with WhatsApp when they want it

**4 clients × £750 = £3,000.** Closes your gap. And the checklist does double
duty: it's the cold email *and* the deliverable *and* the reason they can't
compare you to a £39 chatbot.
