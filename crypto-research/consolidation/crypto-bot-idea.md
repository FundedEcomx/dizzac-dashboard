# Crypto Narrative Monitoring Bot — Idea Sketch

> Created: 18 Sept 2026 | Status: TO BE SCOPED — not built yet

---

## What you want

An agent that runs during your 8-hour work shift (or 24/7 if possible) and watches for crypto narratives popping off — then pings you on Telegram when something worth knowing hits.

**Examples you mentioned:**
- Meme coin narratives (you mentioned Axiom)
- Story-driven hype (like the "peanut squirrel" incident — something happening that becomes a meme/narrative)
- Key player drama (like Vlad / Robin Hood stuff — events where knowing early would let you take advantage of volume)

**The goal:** know about narratives before the crowd, so you can position yourself or at least be aware.

---

## What's realistic with Hermes right now

**On your MacBook (laptop must stay open + connected):**
- Hermes agent runs on a cron schedule during work hours (e.g., every 15–30 minutes)
- Each run: check sources, look for signals, if something hits → send you a Telegram message via the gateway
- Constrained by: laptop being awake + online + gateway running

**Always-on option (later / separate):**
- Deploy Hermes somewhere with 24/7 uptime (VPS, server, cloud) — then it can run the monitoring regardless of your laptop
- This is a bigger project — needs hosting, costs money, more setup

---

## What we'd need to define (before building)

1. **What coins / tokens are you watching?** Specific tickers, chains (Axiom is a chain?), categories?
2. **What sources to monitor?** Twitter/X accounts, Reddit, crypto news sites, specific Discords, on-chain data?
3. **What are the triggers?** Keywords, volume spikes, trending topics, specific accounts posting, contract deployments?
4. **What counts as "tell me"?** Not everything — you don't want spammed. Need to define signal vs noise.
5. **How often to check during the shift?** Every 5 minutes? 15? 30? Trade-off between freshness and hammering the sources / token usage.

---

## Rough build approach (once scoped)

1. Define the watchlist (coins, accounts, keywords, sources)
2. Set up a cronjob that runs Hermes on a schedule during work hours
3. Each cron run:
   - Queries the sources
   - Checks for new/significant signals
   - If found → formats a Telegram message and sends it via the gateway
4. Refine over time — tune what triggers pings, what sources matter

---

## Open questions

- Do you want this to run just during work hours, or 24/7?
- Is the MacBook-staying-open during your shift feasible, or do we need a remote deployment?
- What's the watchlist to start with?

---

*Last updated: 18 Sept 2026*
