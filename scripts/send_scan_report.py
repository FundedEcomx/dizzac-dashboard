#!/usr/bin/env python3
"""Send crypto scan report to Telegram."""
import urllib.request
import json
import os

env_path = os.path.expanduser("~/.hermes/profiles/crypto/.env")
token = None
chat_id = None
with open(env_path) as f:
    for line in f:
        line = line.strip()
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.split("=", 1)[1].strip()
        elif line.startswith("TELEGRAM_HOME_CHANNEL="):
            chat_id = line.split("=", 1)[1].strip()

message = (
    "Crypto scan — Fri 02 Oct 2026, 19:51 UTC\n\n"
    "1. 🔍 <b>Trump Memecoin Dinner #3</b>\n"
    "   What: 3rd exclusive gala Nov 22 at Trump National DC; top 185 $TRUMP holders get seats, top 4 win 18K gold watches\n"
    "   Coin: TRUMP (~$2.05, -97% from $74 peak)\n"
    "   Why: Pay-to-play — $148M at May dinner; 10% pump to $2.25 on news. $4.7B lost by investors. Dems call it 'corrupt White House sale.'\n"
    "   Source: CoinDesk, CMC, Forbes\n\n"
    "2. 📊 <b>Bitcoin Uptober — ETF Inflows</b>\n"
    "   What: BTC $86,658 (+3.46%, $41.2B vol); $103M ETF inflows kick off Oct, $6.3B Q3 total\n"
    "   Coin: BTC\n"
    "   Why: Weak Sept jobs (29K vs ~125K expected, 4.2% unemployment) → risk-on. OI +$2.3B. SEC custody easing fuels institutional demand.\n"
    "   Source: CMC, Cointelegraph, CoinDesk\n\n"
    "3. ⚡ <b>TON → GRAM Rebrand — MTONGA</b>\n"
    "   What: Community vote (81.22%) renames Toncoin→Gram, ticker TON→GRAM; no swap, same 1:1 asset\n"
    "   Coin: GRAM/TON ($1.63, rank #26)\n"
    "   Why: MTONGA — Telegram returns as largest validator, reclaiming 2017 'Gram' name killed by SEC in 2020. Full-circle narrative.\n"
    "   Source: Official TON X post, CMC\n\n"
    "4. 🪙 <b>ZEC Privacy — $1.36B Volume</b>\n"
    "   What: ZEC $1,386 with $1.36B 24h volume (huge for #9 coin)\n"
    "   Coin: ZEC\n"
    "   Why: Ironwood upgrade fixed Orchard counterfeiting bug (since 2022); verifiable supply now. Silbert: 'next asymmetric bet.' DCG mining in Nebraska.\n"
    "   Source: CMC, crypto-narratives ref\n\n"
    "5. 📈 <b>SEC Crypto Custody Rules</b>\n"
    "   What: SEC proposes easing custody rules — advisers can hold client crypto when no qualified custodian exists\n"
    "   Coin: N/A (sector)\n"
    "   Why: Replaces failed 2023 Gensler proposal. Opens institutional pathway. 60-day comment, then vote.\n"
    "   Source: CoinDesk, NY Ledger\n\n"
    "6. 🔍 <b>Blast L2 Shutdown</b>\n"
    "   What: Paradigm-backed L2 Blast winds down after costs > revenue; TVL fell 98% from $2.2B peak\n"
    "   Coin: N/A (L2)\n"
    "   Why: Yield-bearing L2 model unsustainable — 'no credible path' to viability. Withdrawal deadline Oct 26.\n"
    "   Source: Cointelegraph, The Block\n\n"
    "7. 📊 <b>Tokenization Mainstream — RWA</b>\n"
    "   What: 71% of UK finance leaders expect tokenization to reshape markets; BNB Chain $1B+ in tokenized stocks\n"
    "   Coin: STONK\n"
    "   Why: Lloyds did UK's first public blockchain txn with tokenized deposits buying gilt. SEC tokenized stock exemption. STONK: memecoins + SPYx.\n"
    "   Source: Cointelegraph, CMC new listings\n\n"
    "Back in 30 minutes.\n\n— Hermes"
)

print(f"Message length: {len(message)} chars")

url = f"https://api.telegram.org/bot{token}/sendMessage"
data = json.dumps({
    "chat_id": chat_id,
    "text": message,
    "parse_mode": "HTML",
}).encode()

req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req, timeout=15) as resp:
        result = json.loads(resp.read().decode())
        if result.get("ok"):
            print(f"Sent to Telegram (msg_id: {result['result']['message_id']})")
        else:
            print(f"Telegram error: {result.get('description', 'unknown')}")
except urllib.error.HTTPError as e:
    print(f"HTTP Error {e.code}: {e.read().decode()}")
except Exception as e:
    print(f"Failed to send: {e}")
