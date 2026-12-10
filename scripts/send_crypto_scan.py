#!/usr/bin/env python3
"""Build and send crypto scan Telegram message — 29 Sep 2026."""
import os, json, urllib.request
from datetime import datetime

ts = datetime.utcnow().strftime("%a %d %b %Y, %H:%M UTC")

findings = [
    {
        "title": "ZEC Privacy Narrative Exploding — Record High $1,600, 1,200% in 12 Months",
        "what": "Zcash (ZEC) hit an ATH of ~$1,600 on 23 Sep 2026, up 1,200%+ in 12 months. Shielded supply hit record 30% of circulating ZEC — up from 8% two years ago — real privacy usage growing, not just speculation. 21Shares launched ZEC ETP on Euronext Paris/Amsterdam same day. Grayscale filed to convert Zcash Trust into first US spot ETF for a privacy coin.",
        "coin": "ZEC",
        "why": "Privacy repriced from niche to portfolio necessity. Three forces colliding: (1) AI surveillance — AI tools can de-anonymize transparent chains, CoinDesk calls it 'encryption supremacy.' (2) Govt overreach — California wealth-seizure proposals, EU DAC8 tax surveillance, Dubai banning privacy coins. Naval: 'transparent crypto won't survive a government crackdown.' (3) Institutional on-ramp — ZEC's optional zk-SNARK privacy keeps it listed on regulated exchanges while 73 exchanges delisted Monero. Winklevoss Gemini hosted 'Zcash Moment.' Galaxy, MEXC, Fortune, Kraken all cover it. Mert (Helius CEO) shilling ZEC. Hyperliquid listed ZEC perps. SEC closed 2-year Zcash Foundation investigation with zero enforcement action Jan 2026.",
        "source": "fortune.com; galaxy.com; mexc.com; CoinDesk; kraken.com; nitter (Winklevoss); Kazuha (49 sources)",
    },
    {
        "title": "TAO Breaks Out After Jensen Huang Endorsement — AI Crypto's Institutional Flagship",
        "what": "Bittensor (TAO) surged ~20% to reclaim $320-340 after NVIDIA CEO Jensen Huang publicly discussed Bittensor's Subnet 3 and the Covenant-72B (72B parameter) LLM on the All-In Podcast with Chamath (around 20 Mar 2026). TAO trades ~$315, market cap ~$3.67B (#27 globally). Network generates $28-35M annualized external revenue across 24-25 commercial subnets. 14 subnets executing token buybacks from that revenue — directly reducing circulating supply. Grayscale filed for a spot TAO ETF; Bitwise also filed.",
        "coin": "TAO",
        "why": "TAO has the most tangible fundamentals in AI crypto — real revenue, not just narrative. dTAO upgrade (Feb 2025) made TAO the universal entry currency for 128->256 subnets — every subnet has its own alpha token bought by staking TAO, creating structural buy pressure. Dec 2025 halving cut daily emissions from 7,200 to 3,600 TAO. Over 75% of circulating TAO is staked. Polychain Capital holds ~$200M in TAO exposure; DCG/Yuma holds ~500K TAO (~$175M). Safello listed a staked TAO ETP on Nasdaq Stockholm. ORO (Bittensor-based agentic commerce) joining Y Combinator Fall 2026. Subnet token market cap hit $1.5B+. TAO compressing under breakout levels with strong social sentiment (SSI 76/100). Analysts see $1,000 long-term target (217% from here) if subnet revenue keeps scaling.",
        "source": "coinpedia.com; kucoin.com; tradersunion.com; mexc.com (sentiment); sotwe.com (#TAO); bittensor.aiwiki; hoge.gg",
    },
    {
        "title": "RWA Tokenization Hits $34.18B — 85% YTD Growth, Equities Up 390%",
        "what": "Tokenized RWAs hit $34.18B on-chain as of 15 Sep 2026, up 85.2% YTD (Binance Research 'RWA Activation Era'). Tokenized equities fastest segment: +390.4% YTD to $4.43B. Tokenized US Treasuries $15.86B across 101 products. BlackRock BUIDL ($2.4B+ AUM) live on 8 chains incl Solana. JPMorgan Kinexys enabled instant blockchain settlement for Ondo OUSG (May 2026). DTCC launched tokenization pilot with 50+ firms (BlackRock, Goldman, JPMorgan, Ripple Prime) — commercial launch Oct 2026.",
        "coin": "N/A (BLK BUIDL, BENJI, OUSG, USDY, USYC)",
        "why": "TradFi-on-chain structural story. RWA market $34.18B — up 85.2% YTD. Shift from 'issuance' to 'activation': private credit CAR 49.67%, tokenized equities CAR 1.95% to 7.54%. CoinShares: RWA DeFi deposits tripled $2.3B to $7.4B while DeFi fell 15%. EY survey: 63% of institutions very interested in tokenized assets (up from 57%), 64% of asset managers want to tokenize own assets (up from 40%). McKinsey: $2-4T by 2030. Larry Fink: 'Tokenization today may be roughly where the internet was in 1996.'",
        "source": "binance.com/research; cryptorank.io; graphdex.io; coinshares; ey.com survey; coinbase research",
    },
    {
        "title": "Memecoin Sector Roaring Back — PEPE +18.6%, Pump.fun +16.3%, Sector +$8B in 2026",
        "what": "Memecoin sector staging sharp Sep recovery: PEPE +18.6% in 7d ($0.0000544), Pump.fun (PUMP) +16.3% in 24h ($0.004575), DOGE +11.4% ($0.09771, $15.2B MC). Total meme cap collapsed 75% from $150B late-2024 to $34-47B by end-2025, then recovered $8B+ in 2026 — approaching $69B by Q1. Solana is the engine: Pump.fun dominant launchpad, BONK +50% YTD, WIF strong. Meme coins captured 27.1% of crypto mindshare in Q1 2026 (CoinGecko) — #2 behind AI at 35.7%.",
        "coin": "PEPE, WIF, DOGE, BONK, PUMP",
        "why": "Capital rotating from BTC into higher-beta assets as regulatory floor gets built. SEC's 2026 guidance classifying meme coins as 'Digital Cultural Assets' removed securities overhang. Canary Capital filed PEPE ETF in April 2026 — first S-1 for pure memecoin ETF beyond DOGE, creates binary catalyst with SEC decision due Oct-Nov 2026. PEPE breakout broke inverse H&S neckline that held for months. Pump.fun's token bets on entire meme meta at once. 2026 phase: 'tooling maturity' — brainrot/meta coins, animal coins (Moo Deng, PNUT), cat coins, celebrity/political tokens, AI-linked memes. TikTok rivals X as primary discovery channel. Warning: meme coins still trail altcoins by 30pp over 30 days — early-stage recovery, not confirmed season yet.",
        "source": "coingabbar.com; finance.yahoo.com; coinmarketcap.com; kraken.com survey; dextools guide; coingecko mindshare",
    },
]

emojis = ["[SEARCHING]", "[CHART]", "[MONEY]", "[COIN]"]
body_lines = []
for i, f in enumerate(findings, 1):
    emoji = emojis[(i-1) % len(emojis)]
    body_lines.append(f"{i}. {emoji} **{f['title']}**")
    body_lines.append(f"   What: {f['what']}")
    body_lines.append(f"   Coin: {f['coin']}")
    body_lines.append(f"   Why it's running: {f['why']}")
    body_lines.append(f"   Source: {f['source']}")
    body_lines.append("")

body = "\n".join(body_lines).rstrip()
header = f"Crypto scan — {ts}"
footer = "\n\n— Hermes"
full = f"{header}\n\n{body}{footer}"

MAX_LEN = 4096
if len(full) > MAX_LEN:
    excess = len(full) - MAX_LEN
    body = body[:-excess]
    full = f"{header}\n\n{body}{footer}"

token = os.environ.get("TELEGRAM_BOT_TOKEN", "")
if not token:
    print(f"Length: {len(full)}", flush=True)
    print("NO TELEGRAM_BOT_TOKEN — cannot send", flush=True)
    print(full, flush=True)
    raise SystemExit(0)

url = f"https://api.telegram.org/bot{token}/sendMessage"
data = json.dumps({
    "chat_id": "996815240",
    "text": full,
    "parse_mode": "Markdown",
}).encode()

req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req, timeout=15) as resp:
        result = json.loads(resp.read().decode())
        if result.get("ok"):
            print(f"Sent! msg_id: {result['result']['message_id']}", flush=True)
        else:
            print(f"Telegram error: {result.get('description')}", flush=True)
            print(full, flush=True)
except Exception as e:
    print(f"Failed to send: {e}", flush=True)
    print(full, flush=True)
