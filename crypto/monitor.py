#!/usr/bin/env python3
"""
Crypto Narrative Monitor — Dizzac
Scans for narrative plays, big volume, big moves, story-driven events.
Watchlist: TAO, ZEC, STONK, BOBO, Axiom
Narratives: AI×Crypto, RWA, DePIN, Memecoins, TON, BTC/Macro
"""

from hermes_tools import web_search, terminal, write_file
import json
from datetime import datetime, timezone

TELEGRAM_BOT = "8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg"
TELEGRAM_CHAT = "996815240"

# ── Watchlist & Narratives ──────────────────────────────────────────────
WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]
NARRATIVES = ["AI×Crypto", "RWA", "DePIN", "Memecoins", "TON", "BTC/Macro"]
KOLS = ["cobie", "lookonchain", "MustStopMurad", "inversebrah", "APompliano", "WatcherGuru"]

# ── 20 Web Search Queries ────────────────────────────────────────────────
WEB_QUERIES = [
    # AI × Crypto
    "TAO Bittensor network activity development March 2026",
    "Bittensor TAO price prediction analysis 2026",
    "AI crypto tokens gaining traction 2026 narrative",
    "decentralized AI crypto projects gaining momentum 2026",
    "Artificial Superintelligence Alliance FET RENDER OCEAN news 2026",

    # RWA
    "RWA tokenized real world assets crypto growth 2026",
    "onchain Treasury BlackRock BTC ETF news 2026",
    "tokenized treasury bills crypto adoption 2026",

    # DePIN
    "DePIN decentralized physical infrastructure crypto 2026",
    "Render RNDR GPU computing crypto news 2026",

    # Memecoins
    "top memecoins gaining momentum 2026",
    "memecoin market sentiment narrative 2026",
    "new memecoin narrative categories 2026",

    # TON
    "TON Telegram crypto ecosystem news 2026",
    "Telegram Web3 wallet TON adoption 2026",

    # BTC / Macro
    "Bitcoin price prediction March 2026 analysis",
    "crypto market outlook March 2026 institutional",
    "Bitcoin halving aftermath price action 2026",
    "crypto regulation news United States March 2026",

    # Watchlist specific
    "Zcash ZEC privacy narrative surge 2026",
    "STONK coin crypto project news 2026",
    "BOBO coin crypto narrative 2026",
    "Axiom crypto token news development 2026",
    "dogwifhat wif PEPE bonk memecoin price action 2026",
]

# ── 11 X/Twitter Queries ─────────────────────────────────────────────────
TWITTER_QUERIES = [
    "from:cobie crypto market narrative",
    "from:lookonchain large crypto transactions",
    "from:MustStopMurad meme coins solana",
    "from:inversebrah crypto analysis",
    "from:APompliano bitcoin crypto news",
    "from:WatcherGuru crypto prices alerts",
    "TAO Bittensor trending crypto twitter",
    "ZEC Zcash privacy narrative crypto twitter",
    "memecoin pump narrative crypto twitter March 2026",
    "TON Telegram crypto ecosystem twitter",
    "Bitcoin breakout crypto twitter March 2026",
]

# ── Formatting ───────────────────────────────────────────────────────────
def format_alert(findings):
    """Format findings into the Telegram alert style."""
    now = datetime.now(timezone.utc)
    date_str = now.strftime("%A %d %B %Y")
    time_str = now.strftime("%H:%M UTC")

    must_see = [f for f in findings if f["score"] >= 70]
    interesting = [f for f in findings if 45 <= f["score"] < 70]
    not_necessary = [f for f in findings if f["score"] < 45]

    lines = []
    lines.append(f"CRYPTO MONITOR")
    lines.append(f"{date_str}")
    lines.append(f"{time_str}")
    lines.append("")

    if must_see:
        lines.append("🚨 MUST SEE ASAP")
        for f in must_see:
            coin_tag = f" ({f['coin']})" if f.get("coin") else ""
            lines.append(f"*{f['title']}{coin_tag}*")
            for b in f["bullets"]:
                lines.append(f"• {b}")
            lines.append(f"_What it means:_ {f['thesis']}")
            lines.append(f"_{f['source']}_")
            lines.append("")

    if interesting:
        lines.append("🔍 INTERESTING FIND")
        for f in interesting:
            coin_tag = f" ({f['coin']})" if f.get("coin") else ""
            lines.append(f"*{f['title']}{coin_tag}*")
            for b in f["bullets"]:
                lines.append(f"• {b}")
            lines.append(f"_What it means:_ {f['thesis']}")
            lines.append(f"_{f['source']}_")
            lines.append("")

    if not_necessary:
        lines.append("📌 NOT NECESSARY")
        for f in not_necessary:
            coin_tag = f" ({f['coin']})" if f.get("coin") else ""
            lines.append(f"*{f['title']}{coin_tag}*")
            for b in f["bullets"]:
                lines.append(f"• {b}")
            lines.append(f"_What it means:_ {f['thesis']}")
            lines.append(f"_{f['source']}_")
            lines.append("")

    if not (must_see or interesting or not_necessary):
        lines.append("No alerts this run.")

    return "\n".join(lines)


# ── Telegram Sender ──────────────────────────────────────────────────────
TELEGRAM_BOT = "8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg"
TELEGRAM_CHAT = "996815240"

def send_telegram(alert_text):
    """Send alert via the crypto bot (8961689006) to the crypto chat."""
    import subprocess, sys, os
    crypto_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "")
    env = os.environ.copy()
    env["PYTHONPATH"] = crypto_dir + env.get("PYTHONPATH", "")
    result = subprocess.run(
        [sys.executable, os.path.join(crypto_dir, "send_alert.py")],
        input=alert_text, capture_output=True, text=True, timeout=30, env=env
    )
    if result.returncode == 0:
        print(result.stdout)
        return {"output": result.stdout, "exit_code": 0}
    else:
        print(f"send_alert failed: {result.stderr}")
        return {"output": result.stderr, "exit_code": 1}


# ── Main Execution ───────────────────────────────────────────────────────
def run():
    print(f"🚀 Crypto Monitor starting — {datetime.now(timezone.utc).strftime('%H:%M UTC')}")
    print(f"Watchlist: {WATCHLIST}")
    print(f"Narratives: {NARRATIVES}")
    print()

    all_findings = []

    # Run all web searches
    print(f"🔍 Running {len(WEB_QUERIES)} web searches...")
    for i, q in enumerate(WEB_QUERIES, 1):
        print(f"  [{i}/{len(WEB_QUERIES)}] {q[:60]}...")
        try:
            result = web_search(q, limit=5)
            # Process and extract notable findings
            items = result.get("data", {}).get("web", [])
            if items:
                for item in items:
                    title = item.get("title", "")
                    desc = item.get("description", "")
                    url = item.get("url", "")
                    # Simple heuristic: flag anything with price move, surge, drama, narrative
                    combined = f"{title} {desc}"
                    if any(kw in combined.lower() for kw in [
                        "surge", "pump", "dump", "raid", "drama", "shutdown",
                        "breakout", "moon", "crash", "investigation", "fraud",
                        "charges", "arrested", "hack", "exploit", "narrative",
                        "gaining", "momentum", "institutional", "adoption",
                        "major", "record", "all-time", "funding", "listing",
                        "partnership", "upgrade", "halving", "regulation"
                    ]):
                        score = 50  # base
                        if any(kw in combined.lower() for kw in ["surge", "pump", "breakout", "moon"]):
                            score += 15
                        if any(kw in combined.lower() for kw in ["drama", "shutdown", "investigation", "fraud", "arrested", "hack", "exploit"]):
                            score += 20
                        if any(kw in combined.lower() for kw in ["institutional", "adoption", "partnership", "funding", "listing"]):
                            score += 10
                        if any(coin in combined.upper() for coin in WATCHLIST):
                            score += 10
                        if any(kol in combined.lower() for kol in KOLS):
                            score += 5

                        score = min(score, 100)

                        # Determine category
                        coin_match = None
                        for c in WATCHLIST:
                            if c.upper() in combined.upper():
                                coin_match = c
                                break

                        finding = {
                            "title": title[:80],
                            "score": score,
                            "bullets": [
                                desc[:200] if desc else "No description",
                                f"Source: {url}"
                            ],
                            "coin": coin_match,
                            "thesis": f"This is a {('watchlist coin' if coin_match else 'market')} development. {'Watch for potential moves.' if score >= 60 else 'Context to monitor.'}",
                            "source": url
                        }
                        all_findings.append(finding)
        except Exception as e:
            print(f"    ⚠ Error: {e}")

    # Run Twitter searches
    print(f"\n🐦 Running {len(TWITTER_QUERIES)} Twitter searches...")
    for i, q in enumerate(TWITTER_QUERIES, 1):
        print(f"  [{i}/{len(TWITTER_QUERIES)}] {q[:60]}...")
        try:
            # Web search can pick up tweet-linked pages
            result = web_search(q, limit=5)
            items = result.get("data", {}).get("web", [])
            if items:
                for item in items:
                    title = item.get("title", "")
                    desc = item.get("description", "")
                    url = item.get("url", "")
                    combined = f"{title} {desc}"
                    if any(kw in combined.lower() for kw in [
                        "surge", "pump", "dump", "raid", "drama", "shutdown",
                        "breakout", "moon", "crash", "investigation", "fraud",
                        "hack", "exploit", "narrative", "gaining", "momentum",
                        "institutional", "adoption", "major", "record", "all-time",
                        "funding", "listing", "partnership", "upgrade"
                    ]):
                        score = 50
                        if any(kw in combined.lower() for kw in ["surge", "pump", "breakout", "moon"]):
                            score += 15
                        if any(kw in combined.lower() for kw in ["drama", "shutdown", "investigation", "fraud", "hack", "exploit"]):
                            score += 20
                        if any(coin in combined.upper() for coin in WATCHLIST):
                            score += 10
                        score = min(score, 100)

                        coin_match = None
                        for c in WATCHLIST:
                            if c.upper() in combined.upper():
                                coin_match = c
                                break

                        finding = {
                            "title": title[:80],
                            "score": score,
                            "bullets": [
                                desc[:200] if desc else "No description",
                                f"Source: {url}"
                            ],
                            "coin": coin_match,
                            "thesis": f"This is a {('watchlist coin' if coin_match else 'market')} development. {'Watch for potential moves.' if score >= 60 else 'Context to monitor.'}",
                            "source": url
                        }
                        all_findings.append(finding)
        except Exception as e:
            print(f"    ⚠ Error: {e}")

    # Deduplicate by title
    seen = set()
    unique = []
    for f in all_findings:
        key = f["title"].lower()
        if key not in seen:
            seen.add(key)
            unique.append(f)

    print(f"\n📊 Found {len(unique)} potential findings (before scoring refinement)")

    # Refine scores and theses based on content analysis
    refined = []
    for f in unique:
        title_lower = f["title"].lower()
        bullets_text = " ".join(f["bullets"]).lower()

        # Refine score
        score = f["score"]
        if any(kw in title_lower for kw in ["drama", "shutdown", "investigation", "fraud", "arrested", "hack", "exploit", "lawsuit"]):
            score = max(score, 75)  # Must see for drama
        if any(kw in title_lower for kw in ["surge", "pump", "breakout", "moon", "record", "all-time high"]):
            score = max(score, 65)
        if any(kw in title_lower for kw in ["institutional", "adoption", "partnership", "funding", "listing", "upcoming"]):
            score = max(score, 55)

        # Refine thesis
        coin = f.get("coin")
        if coin:
            coin_thesis = {
                "TAO": "Bittensor is a decentralized machine learning network — TAO is its token. When TAO moves, it signals AI×Crypto narrative strength. Sir should watch for big price moves as a sentiment indicator for the whole AI crypto sector.",
                "ZEC": "Zcash is a privacy-focused cryptocurrency. Privacy narratives flare up when regulators crack down or when there's speculation about privacy coins getting listed on major exchanges. A ZEC surge can signal a broader privacy narrative play.",
                "STONK": "STONK is a meme/community token. Moves on STONK often reflect broader memecoin sentiment rather than fundamentals — treat as a sentiment indicator, not an investment thesis.",
                "BOBO": "BOBO is a community/meme token. Like STONK, it moves on narrative and community hype. Watch for momentum but understand it's high-risk speculation.",
                "Axiom": "Axiom is a newer token in the ecosystem. Limited public info — any significant move or news is worth noting as an emerging narrative signal.",
            }
            thesis = coin_thesis.get(coin, f"{coin} is on Sir's watchlist — any significant move or news is worth tracking.")
        else:
            thesis = "A market-wide or narrative-level development. This could affect multiple coins on Sir's watchlist — worth monitoring for downstream effects."

        refined.append({
            "title": f["title"],
            "score": score,
            "bullets": f["bullets"],
            "coin": coin,
            "thesis": thesis,
            "source": f["source"]
        })

    # Sort by score descending
    refined.sort(key=lambda x: x["score"], reverse=True)

    # Format and send
    alert_text = format_alert(refined)
    print(f"\n📱 Sending to Telegram...")
    result = send_telegram(alert_text)

    # Also print the full scan so it gets captured in the output file
    print("\n---SCAN_START---")
    print(alert_text)
    print("---SCAN_END---")

    # Log result
    if result and ("ok" in str(result.get("output", "")).lower() or result.get("exit_code") == 0):
        print("✅ Telegram sent successfully")
    else:
        print(f"⚠ Telegram result: {result}")

    print(f"\n🏁 Crypto Monitor complete — {len(refined)} findings processed")
    print(f"   MUST SEE ASAP: {len([f for f in refined if f['score'] >= 70])}")
    print(f"   INTERESTING: {len([f for f in refined if 45 <= f['score'] < 70])}")
    print(f"   NOT NECESSARY: {len([f for f in refined if f['score'] < 45])}")

    return refined


if __name__ == "__main__":
    run()
