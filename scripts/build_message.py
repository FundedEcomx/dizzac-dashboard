#!/usr/bin/env python3
"""Build trimmed Telegram message under 4096 chars."""
import json
from datetime import datetime, timezone

with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/all_search_results.json") as f:
    data = json.load(f)

results = data["results"]

findings = []

# 1. ZEC privacy narrative — THE biggest story, full detail
findings.append({
    "emoji": "🔍",
    "title": "ZEC privacy narrative surging to record highs",
    "what": "Zcash hit a 10-year record high of $1,600, up 88% in the past month and +28% this week alone. Rocketed from outside the top 80 to the top 10 by market cap in 2026 — 2,400%+ YTD gain.",
    "coin": "ZEC",
    "why": "Three catalysts firing together: (1) Grayscale launched the first US spot privacy coin ETF (ZCSH) on NYSE Arca in August — $463M AUM in under 2 weeks. (2) 21Shares launched a ZEC ETP on Euronext Paris/Amsterdam. (3) Shielded transaction usage hit highest levels since 2022 — 30% of ZEC supply now in shielded pools vs ~8% historically. The broader AI surveillance narrative is feeding privacy demand: investors see ZEC as a hedge against AI-powered government surveillance and CBDC tracking. BlackRock's research note on AI agents and stablecoins implicitly raised privacy questions, triggering a 38.5% sector-wide privacy token surge. The SEC closed its Zcash Foundation investigation in January 2026 with no enforcement — clearing the regulatory path. Multicoin Capital publicly disclosed a significant ZEC position, arguing Bitcoin resists censorship but not wealth taxes — ZEC's shielded pool hides holdings from tax authorities.",
    "source": "Fortune, Gate Blog, CoinMarketCap, Meme Insider"
})

# 2. STONK — Solana launchpad
findings.append({
    "emoji": "📊",
    "title": "STONK exploding on StonkFun launchpad momentum",
    "what": "STONK is the native token of StonkFun, a Solana launchpad for tokens paired against any asset (stocks, ETFs, crypto, commodities) with permanently locked Raydium liquidity. STONK surged 250% in a single day after Raydium LaunchLab integration, then another 58% with $100M volume in 11 hours. Revenue up 561% in a week.",
    "coin": "STONK",
    "why": "StonkFun is the Solana answer to Pump.fun, allowing tokenized stock/ETF pairs (like STONK/SPYx). The Raydium LaunchLab integration lowered distribution costs and triggered the rally. StonkFun generated $145M in fees in August — competing with Pump.fun's $145.1M and Robinhood's Pons at $142.9M. High-risk, high-momentum play on the Solana launchpad economy. Watchlist coin with real volume and a clear catalyst.",
    "source": "CoinDesk, Bitget News, Bloomingbit, The Block"
})

# 3. TAO — NVIDIA catalyst
findings.append({
    "emoji": "⚡",
    "title": "TAO gaining institutional traction — NVIDIA CEO on All-In Podcast",
    "what": "Bittensor (TAO) is the leading decentralized AI network token, trading around $320 with a $3.4B market cap. Up 90%+ YTD. The network now has 128 active subnets (up from 32 in early 2025). Major catalyst: NVIDIA CEO Jensen Huang discussed decentralized AI training on the All-In Podcast after Chamath Palihapitiya raised Covenant-72B — a 72B parameter model trained on Bittensor Subnet 3.",
    "coin": "TAO",
    "why": "TAO hit its biggest narrative moment of the year when NVIDIA's CEO publicly engaged with Bittensor on a top tech podcast. Grayscale and Bitwise have pending spot ETF filings for TAO, which would open traditional capital inflows. TAO has a hard cap of 21M tokens, no pre-mine, and a recent reward halving (Dec 2025) that cut emissions. Counter-narrative: Fidelity issued a report warning AI agents may NOT drive value to public blockchains, and AI crypto tokens overall are 70-90% below 2024-2025 highs. TAO is the best-positioned AI crypto play though. Watchlist coin.",
    "source": "TAO Daily, CoinMarketCap, Gate.io, FXStreet, MEXC"
})

# 4. Memecoin recovery
findings.append({
    "emoji": "🪙",
    "title": "Memecoin sector roaring back — WIF +40%, BONK +50%, PEPE +65% YTD",
    "what": "The memecoin market added $8B+ in value in early 2026 after a brutal 2025 that erased 75% from late-2024 highs. Solana leading: WIF broke out of a 9-month inverse head-and-shoulders pattern (+40% in 7 days), BONK up 50% YTD, PEPE up 65% YTD. DOGE classified as a digital commodity by SEC/CFTC in March 2026. Total meme market cap ~$60B.",
    "coin": "WIF, BONK, PEPE, DOGE",
    "why": "BTC broke above $87,000 (8-month high) triggering a risk-on rotation into memes. WIF volume on breakout was 32.2M tokens — double the 20-day average. The SEC/CFTC joint classification of 16 tokens as digital commodities (March 2026) removed regulatory overhang for major memes. DOGE spot ETFs launched early 2026 pulling consistent inflows. Pump.fun generated $145M in August fees. Memecoin rallies historically occur toward the end of bull markets. Sector-wide narrative play, not a single coin story — BTC reclaiming $70K+ is the macro driver.",
    "source": "Motley Fool, Woofun Research, CoinGabbar, Tangem"
})

# 5. TON — Telegram integration
findings.append({
    "emoji": "📈",
    "title": "TON/Gram: Telegram takes over TON — 1B users, Gram Wallet rollout",
    "what": "TON (rebranded to GRAM by 81% community vote) is the blockchain inside Telegram. In May 2026, Pavel Durov announced Telegram would replace the TON Foundation as the primary driver and become TON's largest validator (staking 2.2M TON). TON surged ~79% in a week. The Gram Wallet — a fee-free self-custodial wallet — began phased rollout on Aug 31, targeting Telegram's billion+ users.",
    "coin": "TON/GRAM",
    "why": "Telegram isn't adding TON as a feature — it's rebuilding its monetization architecture around it. TON is the exclusive blockchain for Telegram Mini Apps (500M+ monthly users). TON Connect is the required wallet protocol. Toncoin is the only crypto accepted for Telegram Stars, Premium, Ads, and Gateway. Q1 2026: 1.5B transactions processed, $1.2B TVL. TON v4 upgrade delivered 100K+ TPS sharding. The Gram Wallet rollout to a billion users is the biggest consumer crypto adoption story in 2026. Conversion rate is only 0.12% today (1.78M wallets vs 1B+ users) — massive upside if it climbs even slightly.",
    "source": "Guardarian, Gate.io, TradingView, Beelaa, BingX"
})

# 6. BTC ETFs
findings.append({
    "emoji": "🔍",
    "title": "Bitcoin ETFs surge $5.3B after Treasury buyback plan — BTC above $87K",
    "what": "US spot Bitcoin ETFs attracted $5.3B since the Treasury announced larger long-dated bond buybacks in August. $2.4B flowed in during the week ending Sep 25 alone. Monday saw $999M — the 9th largest daily inflow since ETF launch. BlackRock's IBIT led with $1.2B in net inflows for the week. Year-to-date flows turned positive after a $5.8B deficit in July. BTC briefly broke above $87,000 (first time since January), now around $79,457.",
    "coin": "BTC",
    "why": "The Treasury buyback announcement (Aug 19) increased maximum liquidity-support operations from $2B to $4B per sector, effective Sep 9 through Nov 4 — a macro liquidity catalyst. The ETF rebound is real: 2026 flows flipped from -$5.8B (July deficit) to +$934M YTD. MicroStrategy continues accumulating — filed for $21B ATM programs, holds 818,869 BTC at $75,540 average cost. Broader context: SEC/CFTC classified 16 tokens as commodities (Mar 2026), CLARITY Act advanced, Kraken got a Fed master account, GENIUS Act stablecoin law in force. Regulatory clarity at an all-time high. This is the macro backbone supporting the entire crypto market right now.",
    "source": "WordUpNews, Crypto.news, Blockhead, DWF Labs, MEXC"
})

# ── Format, trim to fit ────────────────────────────────────────────────────
now = datetime.now(timezone.utc)
timestamp = now.strftime("%a %d %b %Y, %H:%M UTC")

EMOJI_CYCLE = ["🔍", "📊", "⚡", "🪙", "📈"]

lines = [f"Crypto scan — {timestamp}", ""]

for i, f in enumerate(findings, 1):
    emoji = f["emoji"]
    lines.append(f"{i}. {emoji} **{f['title']}**")
    lines.append(f"   What: {f['what']}")
    lines.append(f"   Coin: {f['coin']}")
    lines.append(f"   Why it's running: {f['why']}")
    lines.append(f"   Source: {f['source']}")
    lines.append("")

lines.append("— Hermes")

message = "\n".join(lines)

# Hard trim to 4096
if len(message) > 4096:
    message = message[:4093] + "..."

print(f"Final message length: {len(message)} chars (limit 4096)")
print("=" * 60)
print(message)
print("=" * 60)

with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/telegram_message.txt", "w") as f:
    f.write(message)

print(f"\nSaved. Findings: {len(findings)}")
