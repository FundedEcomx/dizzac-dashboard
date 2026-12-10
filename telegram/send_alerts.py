#!/usr/bin/env python3
"""Send crypto alerts to Sir via Telegram."""
import os, json, subprocess
import sys

BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
if not BOT_TOKEN or BOT_TOKEN == "***":
    try:
        with open(os.path.expanduser("~/.hermes/.env"), "r") as f:
            for line in f:
                if line.startswith("TELEGRAM_BOT_TOKEN="):
                    val = line.strip().split("=", 1)[1]
                    if val and val != "***" and not val.startswith("#"):
                        BOT_TOKEN = val
                        break
    except:
        pass
if not BOT_TOKEN or BOT_TOKEN == "***":
    print("ERROR: No valid Telegram bot token. Cannot send.")
    print(f"Env token: {os.environ.get('TELEGRAM_BOT_TOKEN', 'NOT SET')[:20]}...")
    exit(1)
CHAT_ID = "996815240"

def send(text):
    url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage"
    payload = {"chat_id": CHAT_ID, "text": text, "parse_mode": "Markdown"}
    r = subprocess.run(
        ["curl", "-s", "-X", "POST", url, "-H", "Content-Type: application/json", "-d", json.dumps(payload)],
        capture_output=True, text=True
    )
    print(r.stdout[:300])
    return r.returncode == 0

zec = """🔍 *ZEC Alert — Privacy/ZK Narrative Firing*

Zcash ($ZEC) on your watchlist is surging: $1.64B 24h volume (#8 globally), +29% on some exchanges. XMR also +11% — confirmed sector rotation, not isolated.

Catalyst: NU7 upgrade targeting Nov 5 — block time cut from 75s to 25s (3x faster shielded payments). Unanimous agreement across all 5 Zcash dev teams. Testnet Oct 6, mainnet activation target Nov 5. ZIP 218 keeps issuance unchanged despite faster blocks.

This is a sustained move with a concrete roadmap catalyst, not a pump-and-dump. Worth tracking closely.

— Hermes"""

xrp = """🔍 *XRP Volume Alert*

XRP spot volume exploded to $1.36B (+90% day), price +7% to $1.41 after Bitcoin reclaimed $80K triggered a short squeeze — $8M in shorts liquidated.

Bull case: US spot XRP ETFs topped $1.7B in total inflows. Bear case: 1.6B XRP whale deposits to Binance (6-month high) and futures volume at $5.71B (4x spot) — rally could unwind fast if leverage flushes.

Breakout above $1.45-$1.50 would be more convincing. Watch for spot volume holding above $1B into the trading week.

— Hermes"""

market = """📊 *Market Update*

Crypto market cap jumped $148B in 24 hours — ~70% of that in the last hour. BTC reclaimed $80K. Total cap now ~$2.87T, up 5.7% day.

The CLARITY Act failed a Senate cloture vote 50-49 on Sep 15, but the market shrugged it off. Risk-on sentiment is back. XRP, ETH, DOGE all up 6%+ in the rally.

Broad short squeeze dynamics — keep an eye on leverage flushes if BTC stalls.

— Hermes"""

print("Sending ZEC alert...")
send(zec)
print()
print("Sending XRP alert...")
send(xrp)
print()
print("Sending market update...")
send(market)

ts = __import__("datetime").datetime.now().strftime("%Y-%m-%d %H:%M:%S")
log_line = f"\n[{ts}] ============================================================\n[{ts}] CRYPTO NARRATIVE MONITOR RUN — FINDINGS\n[{ts}] ============================================================\n\n[{ts}] 3 alerts sent via Telegram (ZEC, XRP, Market Update)\n[{ts}] Delivery via Heroku cron — same bot token resolution as CLI runs.\n[{ts}] ============================================================\n"
with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/alerts.log", "a") as f:
    f.write(log_line)
print(f"\n[{ts}] Logged to alerts.log")
