# Crypto Narrative Monitor — Consolidated Research Review

> Created: 30 September 2026 | Status: **WORK IN PROGRESS — awaiting Sir's review**
> Purpose: Formal review of everything the crypto monitor has found, how it's been running, what's working, what isn't, and what to do next.

---

## 1. What We've Built

### The Monitor (operational)
- **Frequency:** Every 30 minutes, 24/7 (not workdays-only — Sir overrode the default)
- **Mode:** Hermes cron job (`Crypto Narrative Monitor`, ID `699c896d1b4a`) → auto-delivers final response to Telegram chat `996815240` (Dizzac's private DM)
- **Trigger:** The cron agent runs web searches via SEARCH_QUERIES, the agent evaluates results, builds a Markdown alert, Hermes delivers it
- **Format:** One Telegram message, timestamped (e.g. "Crypto scan — Tue 29 Sep 2026, 22:23 UTC"), bold titles + emojis, numbered list

### The Watchlist
`axiom`, `bittensor`, `ta o`, `zcash`, `zec`, `stonk`, `bobo`, `pepe`, `wif`, `bonk`, `doge`, `shib`, `pump`, `cati`, `solfed`, `jup`, `ray`, `orca`, `wen`, `me`, `coi`, `popcat`, `michi`, `mog`, `moo`, `pnut`, `Brett`

### The Critical Rule (added to cron prompt)
> **"NARRATIVE CHECK — this is the most important rule. Any coin that pumps to 200K+ market cap MUST have a real reason — a narrative, catalyst, or story driving it. If something pumps big with NO reason at all, that's a red flag (potential pump-and-dump / rug). Always answer: WHY is this pumping? If there's no clear answer, say so. Brief scam/rug warning for suspicious pumps only."**

### The Telegram Setup
- **Bot:** `@cryptonara_bot` (token `8961689006:***` — confirmed working, in Hermes env)
- **Chat ID:** `996815240` (hardcoded in `crypto_monitor.py`)
- **Delivery:** Hermes cron auto-delivers the agent's final response to `telegram:Dizzac` (996815240). The intent is that crypto alerts go to the crypto narrative bot's chat, NOT this Hermes bot chat. **Status: needs resolving — Sir wants alerts on the crypto bot chat, not here.**

### The Scripts
- `scripts/crypto_monitor.py` — core: watchlist, 27 search queries, alert formatting, Telegram sender
- `scripts/alerts.log` — full run history with findings (152 lines, Sep 19-29)
- `crypto/` subfolder — 5 Python variants of the monitor (monitor.py, monitor_run.py, run_monitor.py, scan_sender.py, send_alert.py)

---

## 2. What The Monitor Has Found (Sep 19–30, 2026)

### Major narratives that fired (multiple scans, sustained):

| Narrative | Coin(s) | Signal strength | Why it matters |
|-----------|---------|-----------------|----------------|
| **Privacy / ZK** | ZEC | ★★★★★ (repeated) | $1,600 ATH → pullback. Grayscale ZCSH ETF (first US privacy-coin ETF), 21Shares ETP, Naval "insurance against Bitcoin", SEC investigation closed, shielded pool 30% of supply. Repeated across 8+ scans. |
| **AI × Crypto flagship** | TAO | ★★★★ (repeated) | $43M/q real revenue, Grayscale + Bitwise ETF filings, Nvidia $420M in, Jensen Huang endorsed on All-In Podcast. Covenant-72B (72B LLM, 67.1 MMLU). Repeated across 7+ scans. |
| **RWA / Tokenization** | Sector-wide | ★★★★ (repeated) | $33.5B → $46.7B on-chain. DTCC pilot Oct 2026 (50+ firms including BlackRock, Goldman, JPMorgan). Tokenized equities +390% YTD. Goldman Sachs $100B Treasury fund on-chain. Structural, not a pump. |
| **Telegram / TON → GRAM** | TON/GRAM | ★★★ (repeated) | Rebrand from TON to GRAM (1:1 auto-swap). Telegram Wallet rolling to 1B+ users. Exclusive blockchain for Mini Apps. $500M Telegram Bond Fund. |
| **Memecoin sector** | PEPE, WIF, BONK, DOGE | ★★★ (repeated) | PEPE +45%, WIF +38% 7d. H&S breakouts. Solana = memecoin factory (68K new tokens/day). $69B total sector cap by Q1 2026. |
| **Bitcoin ETFs /Institutional** | BTC | ★★★ (repeated) | $2.4B best week since Oct 2025. YTD flows turned positive (+$934.1M). ETF AUM $108.4B. 1.1M+ BTC in ETFs. Strategy bought 1,666 BTC for $142.7M. |

### One-time catalysts (noted, not sustained):
- **QNT +350% weekly** — The Clearing House selected Quant to power tokenized deposit settlement across 25 US banks
- **Solana Alpenglow** — Consensus rewrite live on testnet/devnet, 150ms finality (from ~12.8s)
- **Altcoin volume 4x BTC** — Season Index at 62%, 87% of Binance alts above 200DMA
- **Trump "Super Intelligence" mention** → Super Inu (SI) pumped 300%+ on Solana (Sep 30 — the user saw this on socials)
- **ROBINHOOD Chain memecoin frenzy** — SCHIFFY ATH $8.4M, ROBIN +47%, Pons $950K/day rev

### The monitor correctly filtered out (per the critical rule):
- Random micro-cap pumps with no narrative (e.g. AKE +156%, Gravity +57%, StarkNet +33% — all ignored per alerts.log: "no clear catalyst. Ignored.")
- Political meme noise (TRUMP, MELANIA — ignored)
- BOBO random pump on Sep 19 — flagged as "NOT NECESSARY" in the run summary

### Telegram delivery status (from alerts.log):
- **Sep 19, 14:48** — 3 alerts sent via Telegram ✅
- **Sep 19, 16:29** — Axiom/ZachXBT insider trading alert sent ✅
- **Sep 19, 17:09** — Narrative scan alert sent ✅
- **Sep 19, 17:45** — Narrative scan alert sent ✅
- **Sep 27, 19:17** — Crypto scan sent (4096 chars, 6 findings) ✅
- **Sep 29, 03:59** — Crypto scan sent (4096 chars, 6 findings) ✅
- **Sep 29, 22:23** — Crypto scan sent (6 findings) ✅
- **Sep 29, 23:31** — Crypto scan sent (10 findings) ✅
- **Sep 19, 22:00 & 14:00 runs** — **FAILED** — token placeholder `***` in `.env`, 404 from Telegram API. Alerts logged to file only.

---

## 3. What's Working

1. **Narrative detection is solid.** The monitor picks up the real stories — ZEC privacy, TAO AI, RWA institutional, TON/GRAM, memecoin rotation. The "why it's running" sections are detailed and sourced.

2. **The critical rule is doing its job.** The monitor correctly ignores pumps with no catalyst (AKE, Gravity, StarkNet, political meme noise). It flags BOBO as "NOT NECESSARY."

3. **One message format works.** The Telegram message is clean: timestamp header, bold + emoji numbered list, ~4096 chars max. Sir confirmed he likes this format.

4. **The watchlist + search queries cover the right ground.** 27 queries across market movers, memecoin pumps, narrative formation, political/celebrity catalysts, volume spikes, AI×crypto, and watchlist coins.

5. **Alerts log is a solid record.** 152 lines of what ran, what it found, what got sent, and what failed.

---

## 4. What's Not Working / Needs Fixing

1. **Telegram delivery destination is wrong.** Sir explicitly said: "I don't want crypto Cron jobs sent to this Hermes bot telegram channel. I want it sent to the crypto Nara bot Telegram channel." Currently the cron auto-delivers to `telegram:Dizzac` (996815240) — which is THIS Hermes bot's chat. The alerts should go to `@cryptonara_bot`'s chat instead. **The bot token IS configured** (8961689006:***) and the `crypto_monitor.py` hardcodes `TELEGRAM_CHAT_ID = "996815240"` — but that's the same chat. **Need to clarify: which chat ID is the crypto narrative bot's chat?** Sir said `8961689006:***` is the bot token and `@cryptonara_bot` is the username. He thinks `996815240` might be the chat ID but isn't sure. **We need to either: (a) confirm the correct chat ID for the crypto bot, or (b) set up a Telegram group with both bots.** Sir suggested a group might be the way.

2. **Token failure on Sep 19 runs.** Two cron runs (14:00 and 22:00 on Sep 19) failed to send because `.env` had the token as `***` placeholder. The token was apparently re-configured after that (subsequent runs succeeded). Need to make sure the token is stable.

3. **No voice notes.** Sir mentioned voice notes are easier to digest during shifts. Alerts are currently text-only. The `text_to_speech` tool with Edge + `en-GB-RyanNeural` is available — we could send voice note alerts for the big ones.

4. **No Binance API or price tracking.** Sir mentioned wanting to connect Binance API or free APIs to track BTC price and main gainers continuously. Currently the monitor relies entirely on web search. A price feed would complement the narrative scanning.

5. **The monitor doesn't deep-dive on individual coins.** When a coin pops up, it reports what the web search returns. It doesn't go deeper — e.g., check on-chain data, holder distribution, dev activity. Sir wanted the "is there really a reason for this pump?" check built in, which is now in the prompt, but the agent still depends on what web search returns.

6. **No structured trading strategy doc.** Sir described his strategy in detail (BTC/ETH/Solana/XRP + ISA foundation → Solana meme portfolio, £50 start, 0.5-3 SOL per trade, early runner vs dip-buyer approach, 50 trades to learn) but it hasn't been written out clearly. We have fragments in `crypto-bot-idea.md` and `ct-kol-research.md` but not a clean strategy doc.

7. **The monitor runs 24/7 but laptop sleep matters.** Sir is at Asda 6am-2pm Mon-Fri. The laptop needs to stay awake for the cron to fire. If the laptop sleeps, the cron misses its window. Sir said the monitor is running during shifts and he's been listening to music — so it seems to be working, but worth confirming the laptop sleep settings.

---

## 5. The Big Picture — Narratives We've Caught

### The dominant narratives of Sep 2026 (from the scans and research):

**1. Privacy / ZK — the strongest single narrative**
ZEC is the poster child. Grayscale ETF + 21Shares ETP + Naval framing + SEC investigation closed + shielded pool at 30% + "insurance against Bitcoin" narrative. The privacy sector is the only top-200 category trading above its October 2025 highs. ZEC went from outside top 80 to top 10 in under a year.

**2. AI × Crypto — the structural bull narrative**
TAO is the flagship: real revenue ($43M/q), ETF filings, Nvidia backing, Jensen Huang endorsement, Covenant-72B breakthrough. The AI crypto sector is the only category that finished Q1 2026 in positive territory while BTC lost 23%. 919 projects, $22.6B market cap.

**3. RWA / Tokenization — the institutional infrastructure story**
$46.7B on-chain, DTCC pilot Oct 2026, Goldman Sachs $100B Treasury fund, BlackRock BUIDL $2.9B, JPMorgan Kinexys cross-border redemption. Larry Fink: "tokenization today may be roughly where the internet was in 1996." This is not a pump — it's the TradFi onboarding playing out.

**4. Telegram / TON → GRAM — the consumer distribution play**
950M-1B Telegram users, TON as exclusive blockchain for Mini Apps, Telegram Wallet rolling out, GRAM rebrand. The closest thing crypto has to a billion-user distribution channel. Durov's "Make TON Great Again" roadmap.

**5. Memecoins — the attention casino**
$69B sector cap, Solana = factory (68K new tokens/day), Pump.fun dominant launchpad. The meta has shifted from single-narrative to multi-category rotation (dogs → cats → frogs → AI memes → political/celebrity → Base-native). Sir's strategy is built around this.

**6. Bitcoin / Macro — the institutional flow story**
$2.4B best ETF week since Oct 2025, YTD flows positive, 1.1M+ BTC in ETFs, Strategy buying, whale accumulation. But: Iran war fears, 68% odds of October Fed rate hike, bearish MACD. Structural demand building but macro headwinds.

---

## 6. What Sir's Strategy Actually Is (from his descriptions)

**Foundation (£50 each, 4-6 investments):**
- Bitcoin, Ethereum, Solana, XRP — core crypto
- Stocks & Shares ISA — index exposure

**Meme portfolio (the active play):**
- Everything left after expenses goes into Solana
- Build the portfolio until enough for buys of 0.5 SOL to 3 SOL per trade
- Two approaches:
  1. **Early runner:** Get into the main runner very early (~$100K market cap), hold, keep buying if it's a main runner you think can go to multiple millions
  2. **Dip-buyer / scalper:** If the coin is already at ATH, wait for a 40-60% drawdown + big drop on RSI, then sniper entry with 2-3 SOL for a quick scalp of 0.5-1 SOL profit, then leave the rest in because coins with volume usually come back unless it's a dead narrative

**Risk management (from the research, aligned with what Sir wants):**
- 70/20/10 rule: 70% blue-chip memes (WIF, PEPE, BONK), 20% mid-cap narratives ($10M-$50M), 10% trenches (<$1M, 90% failure rate, 100x on winners)
- Per-trade: 0.25-1% of portfolio
- Exit tiers: 25% at 2x, 25% at 5x, 25% at 10x, 25% let ride
- Need 50 trades to learn the strategy properly

**Still to write:** A clean, simple strategy doc that Sir can reference.

---

## 7. Open Questions for Sir

1. **Telegram chat destination:** Which chat ID should the crypto alerts go to? Is it the `@cryptonara_bot` DM chat (what's the ID?), or should we set up a Telegram group with both bots? You said you want alerts on the crypto narrative bot's chat, not this Hermes bot chat.

2. **Voice note alerts:** Want the big alerts as voice notes (Edge + en-GB-RyanNeural) in addition to or instead of text?

3. **Binance API / price feed:** Want to add a price tracking layer (BTC price, main gainers) via Binance API or a free API? Or is web search enough for now?

4. **Deep-dive on individual coins:** When a coin pops up, do you want the agent to go deeper (on-chain check, holder analysis, dev activity) before flagging it, or is the web search summary enough?

5. **The strategy doc:** Want me to write out your full trading strategy cleanly based on what you've described? It would cover the foundation layer, the meme portfolio approach, the two entry styles, position sizing, exit tiers, and the 50-trade learning goal.

6. **Laptop sleep:** During your Asda shift (6am-2pm), is the laptop staying awake so the cron fires every 30min? Or do we need to set up a VPS or keep-the-laptop-awake mechanism?

7. **Starnet OS integration:** You mentioned Starnet is an app on your comp where you can see agents. Want me to interact with agents there, or is the crypto monitor scope separate from Starnet?

---

## 8. Files in the Consolidation Folder

```
crypto-research/
└── consolidation/
    ├── alerts.log                    (15,716 bytes) — full run history
    ├── crypto_alert_20260919.txt    (841 bytes) — Sep 19 voice note alert
    ├── crypto_monitor.py            (6,658 bytes) — core monitor script
    ├── crypto_report.txt            (13,236 bytes) — Sep 20 08:47 scan (7 findings)
    ├── crypto_scan_2026-09-20_0900UTC.txt  (12,620 bytes) — Sep 20 09:00 scan (10 findings)
    ├── crypto_scan_2026-09-20.txt  (11,182 bytes) — Sep 20 13:18 scan (10 findings)
    ├── crypto_scan_20260920.txt    (10,262 bytes) — Sep 20 04:24 scan (9 findings)
    ├── crypto_scan_20260929_2236.txt  (10,936 bytes) — Sep 29 22:36 scan (8 findings)
    ├── crypto_scan_msg.txt          (7,387 bytes) — Sep 20 14:47 scan (10 findings)
    ├── crypto_scan_output.md        (12,770 bytes) — Sep 20 08:47 scan (alternate format)
    ├── crypto-bot-idea.md           (2,628 bytes) — original bot concept
    ├── crypto-bot-spec.md           (3,799 bytes) — spec: watchlist, queries, config
    ├── crypto-landscape.md          (5,302 bytes) — landscape overview
    └── ct-kol-research.md           (14,470 bytes) — full CT research, KOLs, memecoin lifecycle, framework
```

---

*To be reviewed with Sir. Next step: resolve the Telegram chat destination, then decide on voice notes, price feed, and strategy doc.*
