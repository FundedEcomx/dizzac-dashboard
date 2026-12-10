#!/usr/bin/env python3
"""Send crypto scan message to Telegram."""
import os, json, urllib.request
from datetime import datetime

TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '')
TELEGRAM_CHAT_ID = '996815240'
MAX_LEN = 4096

EMOJIS = ['🔍', '📊', '⚡', '🪙', '📈']

def fmt_ts(dt):
    return dt.strftime('%a %d %b %Y, %H:%M UTC')

findings = [
    {
        'title': 'ZEC privacy narrative surging — ETF triples in 3 weeks',
        'what': 'Zcash (ZEC) at $1,514 with $1.54B volume (+110% vs yesterday). Grayscale ZCSH ETF tripled in 3 weeks — first regulated ETF wrapper for a privacy coin. Multicoin Capital disclosed significant ZEC position calling it insurance against Bitcoin.',
        'coin': 'ZEC',
        'why': 'Institutional validation (Grayscale ETF + Multicoin) colliding with live privacy narrative — California wealth-seizure proposals, EU DAC8 tax surveillance, Dubai banning privacy coins. ZEC is the compliant privacy play vs Monero (XMR delisted from US exchanges). Shielded supply at record 30% of circulating ZEC. ETF now tradable on NYSE Arca. $62M short squeeze amplified.',
        'source': 'coingecko.com; coinmarketcap.com; yahoo.com',
    },
    {
        'title': 'STONK watchlist +21.2% — meme narrative momentum',
        'what': 'STONK (stonkfun.xyz) surged 21.2% in 24h to $0.28, market cap $227M, +1,053% over 52 weeks. Volume $25.4M.',
        'coin': 'STONK',
        'why': 'Part of the broader meme narrative rotation — capital rotating from BTC into higher-beta narrative assets as regulatory floor builds. STONK benefits from its stock-market meme branding and Solana ecosystem lock-in.',
        'source': 'coingecko.com; coincu.com',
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
        'why': 'The world largest asset manager ($10T+) just put out a research paper framing crypto as the payments and compute layer for AI agents. Stablecoins already moved $11T in 2025 — comparable to Visa/Mastercard. x402 protocol (Coinbase), Stripe buying OpenRouter ($400M+ deal), Cardano joining x402. The AI×Crypto narrative has a structural reinforcement loop running outside crypto — every Nvidia earnings beat, every GPU demand surge, feeds the thesis.',
        'source': 'beincrypto.com; blackrock.com',
    },
    {
        'title': 'ONDO +13.6% — SEC Innovation Exemption for tokenized stocks',
        'what': 'Ondo Finance surged 13.6% after SEC introduced Innovation Exemption for tokenized stock venues — directly expanding TAM for Ondo products. RWA narrative getting regulatory tailwinds.',
        'coin': 'ONDO',
        'why': 'SEC regulatory catalyst: Innovation Exemption provides relief for platforms facilitating trading in tokenized National Market System stocks. Ondo is the leading RWA tokenization play with $2.9B+ BUIDL integration. DTCC pilot (Oct 2026) with 50+ firms including BlackRock, Goldman, JPMorgan. Tokenized equities +390% YTD.',
        'source': 'coinmarketcap.com; beincrypto.com',
    },
    {
        'title': 'Solana ecosystem firing — $3.77B volume, ETF inflows, RWA surge',
        'what': 'Solana $104.46, $3.77B daily volume (+17% vs yesterday). $348M RWA inflows this week, total RWA value $4.23B. Solana spot ETFs marked 10 consecutive weeks of inflows. Solana DEX volume $16.61B vs Ethereum $9.03B (7d).',
        'coin': 'SOL',
        'why': 'Solana winning the on-chain race: DEX volume 84% higher than Ethereum, stablecoin supply $17B (2x ETH), tokenized RWAs hitting ATHs. SOL ETFs pulling $900M+ across 6 spot products. Memecoin volume dropping 62% from Feb peak — capital rotating from speculative memes into real DeFi/RWA infrastructure. Nasdaq trading tokenized equities on Solana via Kraken.',
        'source': 'coingecko.com; tradingview.com; multibank.substack.com',
    },
    {
        'title': 'Memecoin sector: $35.5B market cap, volume up 979%',
        'what': 'Memecoin category at $35.5B market cap. MEW +23.7%, memecoin trading volume grew 979% and now accounts for 5.27% of entire crypto market volume. DefiLlama: Meme narrative +120% (24h), $39.99B mcap, $21.89B volume.',
        'coin': 'MEME sector (DOGE, SHIB, PEPE, WIF, BONK, MEW)',
        'why': 'Meme coins are the second-largest narrative by market cap after DeFi. DOGE-1 lunar mission set for Sep 14 launch. SEC 2026 Digital Cultural Assets classification removed securities overhang. Canary Capital PEPE ETF filing + multiple DOGE ETF apps pending. Meme mindshare 27.1% in Q1 2026 — second only to AI at 35.7%. This is structural rotation, not random pumps.',
        'source': 'coingecko.com; defillama.com; yahoo.com',
    },
    {
        'title': 'QNT +94.59% — ISO 20022 interoperability narrative explodes',
        'what': 'Quant (QNT) surged 94.59% in 24h to ~$300, market cap $3.63B, volume $844M. 7d +83.56%. TradingView Strong Buy.',
        'coin': 'QNT',
        'why': 'ISO 20022 compliance narrative + interoperability/RWA crossover. QNT is the interoperability layer connecting traditional finance (ISO 20022 standards) with blockchain — directly benefiting from the tokenized securities and RWA infrastructure buildout. The massive move reflects capital rotating into institutional-grade interoperability plays as the DTCC pilot and tokenized equity markets scale.',
        'source': 'tradingview.com; coincu.com; coinmarketcap.com',
    },
    {
        'title': 'Clarity Act defeated in Senate — crypto regulation setback',
        'what': 'The Clarity Act — Trump pro-crypto legislation — was rejected by the US Senate. Trump reported $1.4B crypto income in first year of second term ($635M from TRUMP memecoin sales). Nearly 1M investors lost $3.81B on TRUMP coin. Reuters: Trump family net worth up $2.3B from crypto projects while retail lost $2.3B.',
        'coin': 'N/A (regulation/political)',
        'why': 'Major political/crypto narrative: Trump campaigned as crypto savior, delivered mixed results. Clarity Act failure hands regulatory power back to SEC/CFTC. Meanwhile Trump personally profited $1.4B. Krugman called it a pump-and-dump. EL PAIS investigation: Trump broke many campaign promises on crypto while his empire profited. This is the political crypto narrative — Trump as crypto pump-and-dump president.',
        'source': 'elpais.com; whitehouse.gov; reuters (referenced)',
    },
    {
        'title': 'Dash +35.96% — privacy narrative spillover from ZEC',
        'what': 'Dash surged 35.96% to $69.04, market cap $556M, +12.60% 7d. Privacy coin benefiting from ZEC privacy narrative spillover. TradingView Strong Buy, 95.65% below ATH.',
        'coin': 'DASH',
        'why': 'Privacy narrative spreading beyond ZEC — as Zcash proves institutional acceptance of privacy coins via ETF, other privacy plays (Dash, Monero XMR at $554) catch the sector rotation. Dash offers optional privacy (not full like ZEC/XMR) making it more exchange-friendly. Privacy/ZK named one of top 10 narratives for 2026 by CoinGecko.',
        'source': 'cryptomarkettoday.com; tradingview.com; coingecko.com',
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

# Trim if over limit
if len(msg) > MAX_LEN:
    excess = len(msg) - MAX_LEN
    msg = msg[:-excess]

print(f'Message length: {len(msg)} chars')
print('=== MESSAGE ===')
print(msg)

# Save message to file
with open('/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/crypto_scan_message.txt', 'w') as f:
    f.write(msg)

# Send
if TELEGRAM_BOT_TOKEN:
    url = f'https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage'
    data = json.dumps({'chat_id': TELEGRAM_CHAT_ID, 'text': msg, 'parse_mode': 'Markdown'}).encode()
    req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            result = json.loads(resp.read().decode())
            if result.get('ok'):
                print(f'\nSent! msg_id: {result["result"]["message_id"]}')
            else:
                print(f'\nTelegram error: {result.get("description")}')
    except Exception as e:
        print(f'\nSend failed: {e}')
else:
    print('\nNo TELEGRAM_BOT_TOKEN set — cannot send')
