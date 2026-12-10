# Crypto Narrative Monitoring Bot — Configured Watchlist

> Created: 18 September 2026 | Sir's direction: narrative plays, big volume, big moves, Twitter/X + web search
> Status: CONFIGURED — watchlist and sources defined

---

## Watchlist (from Sir's direction)

### Chains
- **Axiom** — primary chain mentioned by Sir

### Narrative triggers (what we're watching for)
- Big narrative pops — something forming that could be a "big play"
- Story-driven events — like "X got killed" type incidents that form narratives
- Player/character drama — like Vlad / Robin Hood type situations
- Memecoin narratives — coins gaining story-driven traction
- Volume spikes during shift hours — things moving while Sir's at work

### Sources
- **Twitter/X** — account mentions, keyword searches, trending topics
- **Web search** — news, narrative-forming stories, trending crypto topics

### Keywords to track
- "crypto narrative", "memecoin", "pump", "volume spike"
- "blockchain", "defi", "narrative play"
- Axiom-specific mentions
- Trending crypto topics on X

---

## Alert criteria

A ping to Sir happens when:
1. A narrative is gaining traction (not just one tweet — something building)
2. Big volume on a watchlist coin during shift hours
3. A story breaking that could form a "big play"
4. Anything that looks like the "peanut squirrel" or "Vlad/Robin Hood" type event

---

## Alert format (Sir's direction, 20 Sept)

- **ONE clean message per scan, maximum.** No multiple messages.
- **Timestamp at the very top**: `Crypto scan — Day DD Mon YYYY, HH:MM UTC`
- **Bold + emoji titles** for each finding: `1. 🔍 **Title**`, `2. 📊 **Title**`, cycling emojis 🔍 📊 ⚡ 🪙 📈
- **Full detail inline**: each finding has What / Coin / Why it's running / Source lines
- **No category spam**: no MUST SEE ASAP / INTERESTING FIND / NOT NECESSARY sections. Just the findings.
- **No clutter**: no decorative lines, no extra bold, no emoji overload. Clean numbered list.
- **When nothing found**: short message — "Nothing notable this scan." + "Back in 30 minutes." + "— Hermes"
- **Delivery**: text message to Telegram 996815240. Not voice note. Faster to read, easier on the eyes.
- Sir confirmed format with test message on 20 Sept — likes bold + emoji titles, clean inline detail.

---

## Technical implementation

- **Main script**: `scripts/crypto_monitor.py` — scans web + Twitter for signals, evaluates, sends alerts
- **Alert sender**: `scripts/telegram_sender.py` — sends Telegram messages/voice notes
- **Cron job**: `crypto-monitor` — runs every 30 minutes, delivers to Telegram when signal found
- **Alert log**: `scripts/alerts.log` — records all alerts for check-in relay

---

## What the bot does each run

1. Run web search queries for crypto narrative signals
2. Check for trending topics / volume spikes
3. Evaluate findings against alert criteria
4. If significant: format alert, send via Telegram to Sir
5. Log the alert for check-in relay
6. If nothing: stay quiet

---

## Open questions — now addressed

1. **Cron frequency**: Every 30 minutes, 24/7 ✅
2. **Voice note or text for alerts**: TEXT — clean, fast, easy on the eyes. Voice notes only for daily check-in.
3. **Laptop staying on during shift**: Must be awake + online + gateway running. Sir to ensure this.
4. **X accounts to follow**: Not defined yet — relying on keyword/web search for now. Can add specific accounts later.
5. **Coins beyond Axiom**: Axiom is primary. Watchlist expanded based on Sir's research (TAO, ZEC, STONK, BOBO + broad narrative scanning).
6. **Alert format**: ONE clean message per scan, timestamped, numbered list, no category spam. If nothing found, no message. Sir's direction on 20 Sept.

---

*Last updated: 19 Sept 2026 — build phase*
