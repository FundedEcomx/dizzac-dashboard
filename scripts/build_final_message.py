#!/usr/bin/env python3
"""Build and print the crypto scan message (Hermes delivers via cron)."""
from datetime import datetime

EMOJIS = ['🔍', '📊', '⚡', '🪙', '📈']
MAX_LEN = 4096

def fmt_ts(dt):
    return dt.strftime('%a %d %b %Y, %H:%M UTC')

findings = [
    {
        'title': 'ZEC privacy narrative surging — ETF triples in 3 weeks',
        'what': 'Zcash (ZEC) at $1,514 with $1.54B volume (+110% vs yesterday). Grayscale ZCSH ETF tripled in 3 weeks — first regulated ETF wrapper for a privacy coin. Multicoin Capital disclosed significant ZEC position calling it insurance against Bitcoin.',
        'coin': 'ZEC',
        'why': 'Institutional validation (Grayscale ETF + Multicoin) colliding with live privacy narrative — California wealth-seizure proposals, EU DAC8 tax surveillance, Dubai banning privacy coins. ZEC is the compliant privacy play vs Monero (XMR delisted from US exchanges). Shielded supply at record 30%. ETF now tradable on NYSE Arca. $62M short squeeze amplified.',
        'source': 'coingecko.com; coinmarketcap.com',
    },
    {
        'title': 'TAO watchlist — validator expansion + AI sector rally',
        'what': 'Bittensor (TAO) at $321.80, +5% in 24h, $413M volume. 7d +22.20%. xTAO Inc. confirmed validator expansion and staking rewards. Trading above 200-day MA ($244).',
        'coin': 'TAO',
        'why': 'xTAO corporate update on validator operations + AI sector momentum. TAO is the AI crypto flagship with $43M/quarter real revenue, Grayscale and Bitwise ETF filings, Nvidia CEO Jensen Huang endorsement. dTAO upgrade introduced subnet-specific tokens. Still 66% below ATH of $760 but institutional demand building.',
        'source': 'coingecko.com; coinbase.com; tradersunion.com',
    },
    {
        'title': 'BlackRock: AI agents will need crypto — machine-native economy',
        'what': 'BlackRock published The Machine-Native Economy paper (Sep 29): AI and crypto are converging. Stablecoins as machine-native money for AI agent payments, Bitcoin as AI savings asset (79.1% of AI models chose BTC for savings), tokenized compute as new asset class.',
        'coin': 'N/A (AI narrative)',
        'why': 'The world largest asset manager ($10T+) framed crypto as the payments and compute layer for AI agents. Stablecoins already moved $11T in 2025 — comparable to Visa/Mastercard. x402 protocol (Coinbase), Stripe buying OpenRouter, Cardano joining x402. The AIxCrypto narrative has a structural reinforcement loop running outside crypto — every Nvidia earnings beat feeds the thesis.',
        'source': 'beincrypto.com; blackrock.com',
    },
    {
        'title': 'Solana ecosystem firing — $3.77B volume, ETF inflows, RWA surge',
        'what': 'Solana $104.46, $3.77B daily volume (+17% vs yesterday). $348M RWA inflows this week, total RWA value $4.23B. Solana spot ETFs marked 10 consecutive weeks of inflows. Solana DEX volume $16.61B vs Ethereum $9.03B (7d).',
        'coin': 'SOL',
        'why': 'Solana winning the on-chain race: DEX volume 84% higher than Ethereum, stablecoin supply $17B (2x ETH), tokenized RWAs hitting ATHs. SOL ETFs pulling $900M+ across 6 spot products. Memecoin volume dropping 62% from Feb peak — capital rotating from speculative memes into real DeFi/RWA infrastructure.',
        'source': 'coingecko.com; tradingview.com; multibank.substack.com',
    },
    {
        'title': 'QNT +94.59% — ISO 20022 interoperability narrative explodes',
        'what': 'Quant (QNT) surged 94.59% in 24h to ~$300, market cap $3.63B, volume $844M. 7d +83.56%. TradingView Strong Buy.',
        'coin': 'QNT',
        'why': 'ISO 20022 compliance narrative + interoperability/RWA crossover. QNT is the interoperability layer connecting traditional finance with blockchain — directly benefiting from the tokenized securities and RWA infrastructure buildout. The massive move reflects capital rotating into institutional-grade interoperability plays as the DTCC pilot and tokenized equity markets scale.',
        'source': 'tradingview.com; coincu.com; coinmarketcap.com',
    },
    {
        'title': 'Clarity Act defeated in Senate — Trump crypto pump-and-dump',
        'what': 'The Clarity Act — Trump pro-crypto legislation — rejected by US Senate. Trump reported $1.4B crypto income in first year ($635M from TRUMP memecoin). Nearly 1M investors lost $3.81B on TRUMP coin. Reuters: Trump family net worth up $2.3B from crypto while retail lost $2.3B.',
        'coin': 'N/A (regulation/political)',
        'why': 'Major political/crypto narrative: Trump campaigned as crypto savior, delivered mixed results. Clarity Act failure hands regulatory power back to SEC/CFTC. Trump personally profited $1.4B. Krugman called it a pump-and-dump. EL PAIS investigation: Trump broke campaign promises on crypto while his empire profited. Trump as crypto pump-and-dump president.',
        'source': 'elpais.com; whitehouse.gov',
    },
]

# Build message
header = f'Crypto scan — {fmt_ts(datetime.utcnow())}'
lines = []
for i, f in enumerate(findings, 1):
    emoji = EMOJIS[(i-1) % len(EMOJIS)]
    lines.append(f'{i}. {emoji} **{f["title"]}**')
    lines.append(f'   What: {f["what"]}')
    lines.append(f'   Coin: {f["coin"]}')
    lines.append(f'   Why it\'s running: {f["why"]}')
    lines.append(f'   Source: {f["source"]}')
    lines.append('')

body = '\n'.join(lines).rstrip()
footer = '\n\n— Hermes'
msg = f'{header}\n\n{body}{footer}'

# Trim if over limit — cut at last complete finding
if len(msg) > MAX_LEN:
    # Remove last finding and try again
    lines2 = lines[:-6]  # remove last finding block (5 lines + blank)
    body2 = '\n'.join(lines2).rstrip()
    msg = f'{header}\n\n{body2}{footer}'

print(f'Size: {len(msg)} chars')
print(msg)
