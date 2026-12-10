#!/usr/bin/env python3
"""Crypto narrative scan — send alert to Sir via Telegram."""
import os, sys, json, subprocess
from datetime import datetime, timezone

env_path = os.path.expanduser("~/.hermes/.env")
token = None
with open(env_path) as f:
    for line in f:
        line = line.strip()
        if line.startswith("TELEGRAM_BOT_TOKEN="):
            token = line.split("=", 1)[1].strip()
            break

if not token:
    print("ERROR: No Telegram bot token found")
    sys.exit(1)

CHAT_ID = "996815240"
ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

alert = f"""🔍 *Crypto Narrative Scan — {ts}*

*ZEC privacy comeback — 8-year high* — Zcash just hit an 8-year high (~$1,510) with $1.6B+ daily volume. Galaxy and others call it the biggest privacy coin comeback of 2026: the new Zashi wallet makes zk privacy actually usable, Hyperliquid listed ZEC perps, and a broader rotation into privacy is underway as on-chain surveillance concerns grow. Quantum-resistant zk-SNARKs give ZEC an edge over Monero. _ZEC is repricing privacy as a feature._ Watchlist.

*Robinhood Chain memecoin frenzy* — SCHIFFY hit a new ATH at $8.4M market cap (+135.5% 24h) and ROBIN (the 'Pepe of Robinhood Chain') surged 47% to $6.5M. Pons launchpad is generating ~$950K/day in revenue, outpacing Jupiter and Axiom, and whales like Nachi and Darren have returned to the chain. Robinhood's L2 went from zero to top-3 chain by revenue in 2 months. Story-driven, real users.

*Broader narrative shift* — 2026 is shaping up as the year speculation recedes and infrastructure competes. KubrickShining on X flags capital rotating away from L1s/metaverse/NFT PFPs toward stablecoins, RWA tokenization, Bitcoin ecosystem, privacy/ZK, DePIN, perp DEXs, prediction markets. Visa's stablecoin settlement pilot processing $7B annualized.

— Hermes"""

url = f"https://api.telegram.org/bot{token}/sendMessage"
payload = {"chat_id": CHAT_ID, "text": alert, "parse_mode": "Markdown"}
r = subprocess.run(
    ["curl", "-s", "-X", "POST", url, "-H", "Content-Type: application/json",
     "-d", json.dumps(payload)],
    capture_output=True, text=True
)
print(f"Status: {r.returncode}")
print(f"Response: {r.stdout[:300]}")

log_path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/alerts.log"
with open(log_path, "a") as f:
    f.write(f"\n[{ts}] Narrative scan alert sent:\n"
            f"• ZEC privacy comeback — 8-year high ~$1,510, $1.6B+ vol, Zashi wallet, Hyperliquid perps, zk quantum-resistant edge\n"
            f"• Robinhood Chain memecoin frenzy — SCHIFFY ATH $8.4M (+135.5%), ROBIN +47%, Pons $950K/day rev, whales returning\n"
            f"• Narrative shift 2026 — speculation→infrastructure, stablecoins/RWA/DePIN/perp DEXs/prediction markets rising\n")
print(f"Logged to {log_path}")
