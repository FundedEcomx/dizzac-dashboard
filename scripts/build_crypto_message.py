#!/usr/bin/env python3
"""Build and print the crypto scan Telegram message — tight version under 4096 chars."""

from datetime import datetime, timezone

# Ultra-tight findings — title + compact what/why/coin/source in one line
findings = [
    (
        "🔍",
        "ZEC privacy narrative surging — 18% gains, $1.4B volume",
        "ZEC up 7.67–18% with $1.4B+ 24h volume. Researchers proposed Zcash-style shielded privacy for Bitcoin (no hard fork). AI agents cut quantum-safe tx costs $320→$67. ZEC co-founder repeats $5K call. (Coin: ZEC — CoinDesk, crypto.news, Yahoo Finance, CryptoSlate)"
    ),
    (
        "📊",
        "TAO subnets pumping +18.6% — AI narrative building",
        "TAO up 10.56%, $295M vol. CoinGecko: subnets pumping +18.6% in a day. X traders note \"euphoria\" and breakout potential. AI x Crypto = top 10 narrative for 2026, AI tokens 35.7% of investor interest. (Coin: TAO — TradingView, CoinGecko X, CoinDesk)"
    ),
    (
        "⚡",
        "Bitget hacker moves $83M stolen XRP — Ripple CANNOT freeze",
        "$351.6M Bitget hack: hacker moved $83M+ in stolen XRP across wallets. Ripple cannot freeze these tokens (XRPL structure). Circle/Tether froze only ~$318K USDT/USDC — most funds in ETH, un-freezable. Bitget offers 5% bounty, withdrawals resume Sep 28. (Coin: XRP — CoinDesk, crypto.news, The Block)"
    ),
    (
        "🪙",
        "Clarity Act collapses 49-50 in Senate — crypto pivots to regulators",
        "Digital Asset Market Clarity Act failed cloture 49-50 (60 needed). Industry stopped waiting for Congress — SEC, CFTC, Fed filling the void. Fed requesting comments on stablecoin issuer proposals under GENIUS Act. Structural regulatory shift. (— — CoinDesk, The Block, Yahoo Finance, Wintermute X)"
    ),
    (
        "📈",
        "Bitcoin ETFs 7-day streak — $2.4B weekly inflow, biggest since Oct",
        "ETFs notched 7th straight day of inflows: $2.4B for the week, largest since October. Friday alone $433M. BTC >$84K. ~30K BTC left exchanges this week. Market in \"greedy boredom\" — Fear & Greed 73, spot volume -35%, prices propped by institutional ETF flows alone. (Coin: BTC — The Block, CoinDesk, Yahoo Finance)"
    ),
    (
        "🔍",
        "MemeCore (M) up 20.77% — 145% 30-day rally, $7B+ MC",
        "NOT a random pump. M surged 20.77% on Sep 21, extending ~145% 30-day rally, MC >$7B. Clean retest of ascending trendline. Resistance at $4.61 (Apr 18 high) — close above opens room to $4.72 ATH. Healthy volume, real chart structure. Memecoin supercycle cooled but M still running. (Coin: M — Yahoo Finance, CoinGecko, crypto.news)"
    ),
    (
        "📊",
        "Uniswap grabs $12.6B tokenized stock volume — RWA goes real",
        "Uniswap captured $12.6B of $20.9B tokenized stock DEX volume in 30 days. RWA narrative moving from theory to actual on-chain volume. Aave V4 on Base added Coinbase tokenized stocks as USDC loan collateral. RWA = top 10 narrative for 2026. (Coin: UNI — CoinDesk, The Block, crypto.news)"
    ),
    (
        "⚡",
        "Robinhood engineers charged with insider trading on Hyperliquid — BREAKING",
        "Two Robinhood engineers (Hefu Chai, Huaisong Xiang) charged with fraud for using confidential listing info to trade HYPE perpetual futures ahead of announcements. ZachXBT also dropped major investigation on insider trading at \"one of crypto's most profitable businesses.\" (Coin: HYPE — Coin Bureau X, The Crypto Times X, ZachXBT X)"
    ),
    (
        "📈",
        "Solana Alpenglow upgrade hits 2nd testnet — 150ms finality",
        "Solana's Alpenglow upgrade targeting 150ms settlement finality reached 2nd public testnet — major tech upgrade from ~400ms. Benefits entire ecosystem: DEXs, memecoins, institutional flows. SOL up 2.18%, $3.1B volume. (Coin: SOL — CoinDesk, crypto.news, The Block)"
    ),
]

ts = datetime.now(timezone.utc).strftime("%a %d %b %Y, %H:%M UTC")
header = f"Crypto scan — {ts}"

lines = [header, ""]

for i, (emoji, title, body) in enumerate(findings, 1):
    lines.append(f"{i}. {emoji} **{title}**")
    lines.append(f"   {body}")
    lines.append("")

footer = "— Hermes"
message = "\n".join(lines) + footer

print(f"MSG_LENGTH: {len(message)} (Telegram limit: 4096)")
print(message)
