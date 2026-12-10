#!/usr/bin/env python3
"""
Crypto Narrative Monitor — run all searches, evaluate, and format ONE clean message.
20 web queries + 11 Twitter queries. Uses the new mandate format.
Saves findings to /tmp/crypto_scan.json and prints message to stdout.
"""

from hermes_tools import web_search
import json
from datetime import datetime, timezone

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]
KOLS = ["cobie", "lookonchain", "MustStopMurad", "inversebrah", "APompliano", "WatcherGuru"]

WEB_QUERIES = [
    # AI × Crypto
    "TAO Bittensor network activity development",
    "Bittensor TAO price analysis 2026",
    "AI crypto tokens gaining traction",
    "decentralized AI crypto projects momentum",
    "Artificial Superintelligence Alliance FET RENDER OCEAN news",
    # RWA
    "RWA tokenized real world assets crypto growth",
    "Bitcoin treasury institutional crypto adoption 2026",
    "tokenized treasury bills crypto",
    # DePIN
    "DePIN decentralized physical infrastructure crypto 2026",
    "Render RNDR GPU computing crypto news",
    # Memecoins
    "top memecoins momentum 2026",
    "memecoin market narrative 2026",
    "new memecoin narrative categories",
    # TON
    "TON Telegram crypto ecosystem news",
    "Telegram Web3 wallet TON adoption",
    # BTC / Macro
    "Bitcoin outlook 2026 institutional",
    "crypto market outlook 2026",
    "Bitcoin post-halving price action",
    "crypto regulation United States 2026",
    "Zcash ZEC privacy narrative surge",
    # Watchlist specific
    "STONK coin crypto project",
    "BOBO coin crypto narrative",
    "Axiom crypto token news development",
    "dogwifhat WIF PEPE BONK memecoin price action",
]

TWITTER_QUERIES = [
    "from:cobie crypto market narrative",
    "from:lookonchain large crypto transactions",
    "from:MustStopMurad meme coins solana",
    "from:inversebrah crypto analysis",
    "from:APompliano bitcoin crypto news",
    "from:WatcherGuru crypto prices alerts",
    "TAO Bittensor trending crypto twitter",
    "ZEC Zcash privacy narrative crypto twitter",
    "memecoin pump narrative crypto twitter",
    "TON Telegram crypto ecosystem twitter",
    "Bitcoin breakout crypto twitter",
]


def run():
    now = datetime.now(timezone.utc)
    ts = now.strftime("%H:%M UTC")
    print(f"=== Crypto Scan — {ts} ===")

    all_results = []

    # --- WEB QUERIES ---
    print(f"\n🔍 Running {len(WEB_QUERIES)} web queries...")
    for i, q in enumerate(WEB_QUERIES, 1):
        print(f"  [{i}/{len(WEB_QUERIES)}] {q}", flush=True)
        try:
            result = web_search(q, limit=5)
            items = result.get("data", {}).get("web", [])
            for item in items:
                all_results.append({
                    "query": q,
                    "source": "web",
                    "title": item.get("title", ""),
                    "desc": item.get("description", ""),
                    "url": item.get("url", ""),
                })
        except Exception as e:
            print(f"    ERROR: {e}", flush=True)

    web_count = len([r for r in all_results if r["source"] == "web"])
    print(f"\nWeb done: {web_count} results")

    # --- TWITTER QUERIES ---
    print(f"\n🐦 Running {len(TWITTER_QUERIES)} Twitter queries...")
    for i, q in enumerate(TWITTER_QUERIES, 1):
        print(f"  [{i}/{len(TWITTER_QUERIES)}] {q}", flush=True)
        try:
            result = web_search(q, limit=5)
            items = result.get("data", {}).get("web", [])
            for item in items:
                all_results.append({
                    "query": q,
                    "source": "twitter",
                    "title": item.get("title", ""),
                    "desc": item.get("description", ""),
                    "url": item.get("url", ""),
                })
        except Exception as e:
            print(f"    ERROR: {e}", flush=True)

    tw_count = len([r for r in all_results if r["source"] == "twitter"])
    print(f"\nTwitter done: {tw_count} results")
    print(f"\nTotal raw: {len(all_results)}")

    # Save raw
    with open("/tmp/crypto_raw_results.json", "w") as f:
        json.dump(all_results, f, indent=2)

    # ── Evaluate & build findings ──────────────────────────────────────────
    findings = []
    seen_titles = set()

    for r in all_results:
        title = r["title"]
        desc = r["desc"]
        url = r["url"]
        combined = f"{title} {desc} {r['query']}".lower()
        key = title.lower().strip()
        if key in seen_titles or not title:
            continue
        seen_titles.add(key)

        # Skip irrelevant
        if any(skip in combined for skip in ["sponsored", "advertisement"]):
            continue

        # Keyword detection
        is_narrative = any(
            kw in combined for kw in ["narrative", "momentum", "gaining", "trend",
                                        "story", "play", "rotation"]
        )
        is_volume = any(kw in combined for kw in ["volume", "flow", "inflow", "gathering"])
        is_drama = any(
            kw in combined for kw in ["drama", "incident", "shutdown", "investigation",
                                        "fraud", "arrested", "hack", "exploit", "charge",
                                        "lawsuit", "ceo", "founder", "rival", "competition"]
        )
        is_memepump = any(
            kw in combined for kw in ["memecoin", "pepe", "wif", "bonk", "doge", "shib",
                                        "pump", "moon", "fomo"]
        )
        is_bigplay = any(
            kw in combined for kw in ["big play", "major move", "impending", "setup",
                                        "positioning", "smart money"]
        )

        has_score = any(kw in combined for kw in ["surge", "pump", "dump", "crash",
                                                     "breakout", "record", "all-time",
                                                     "moon", "peak"])

        if not (is_narrative or is_volume or is_drama or is_memepump or is_bigplay or has_score):
            continue

        # Coin detection
        coin = None
        for c in WATCHLIST:
            if c.lower() in combined or c.upper() in combined:
                coin = c
                break
        # Also check for common tickers in text
        for ticker in ["BTC", "ETH", "SOL", "RNDR", "FET", "OCEAN", "RENDER",
                        "PEPE", "WIF", "BONK", "DOGE", "SHIB", "TON", "FLOKI"]:
            if ticker in combined:
                if coin is None:
                    coin = ticker
                break

        # Dedup by coin+reason
        reason = []
        if is_narrative:
            reason.append("narrative")
        if is_volume:
            reason.append("volume")
        if is_drama:
            reason.append("drama")
        if is_memepump:
            reason.append("memepump")
        if is_bigplay:
            reason.append("bigplay")

        reason_str = "+".join(reason)

        # Skip pure political or random
        if any(kw in combined for kw in ["election", "trump", "biden", "politic"]):
            if not (is_drama or is_memepump or coin):
                continue

        # Build source string
        if r["source"] == "twitter":
            source_str = f"Twitter: {r['query']}"
        else:
            source_str = f"Web: {url}" if url else f"Web search"

        finding = {
            "title": title[:100],
            "what": f"Web search result on: {r['query'][:80]}",
            "coin": coin,
            "why": _extract_why(title, desc, combined, coin),
            "source": source_str,
            "reason": reason_str,
        }
        findings.append(finding)

    # Dedup by reason+coin
    dedup = {}
    for f in findings:
        key = f"{f['coin'] or 'MARKET'}:{f['reason']}"
        if key not in dedup or len(f["why"]) > len(dedup[key]["why"]):
            dedup[key] = f
    unique = list(dedup.values())

    # Filter: keep only ones with real narrative content
    final = []
    for f in unique:
        why = f["why"].lower()
        if len(f["why"]) < 20:
            continue
        final.append(f)

    # Sort: drama first, then watchlist coins, then others
    def sort_key(f):
        if f["reason"] == "drama":
            return (0, f["coin"] or "zzz")
        if f["coin"]:
            return (1, f["coin"])
        return (2, "")

    final.sort(key=sort_key)

    # ── Format message ──────────────────────────────────────────────────────
    date_str = now.strftime("%A %d %B %Y")
    time_str = now.strftime("%H:%M UTC")
    header = f"Crypto scan — {date_str}, {time_str}\n"

    if not final:
        msg = header + "\nNothing notable this scan.\n\nBack in 30 minutes.\n\n— Hermes"
    else:
        lines = [header, ""]
        emojis = ["🔍", "📊", "⚡", "🪙", "📈"]
        for i, f in enumerate(final[:10], 1):
            sym = emojis[(i - 1) % len(emojis)]
            coin_str = f"Coin: {f['coin']}" if f["coin"] else "Coin: —"
            lines.append(f"{i}. {sym} **{f['title']}**")
            lines.append(f"   What: {f['what']}")
            lines.append(f"   {coin_str}")
            lines.append(f"   Why it's running: {f['why']}")
            lines.append(f"   Source: {f['source']}")
            lines.append("")
        msg = "\n".join(lines)

    # Trim if needed
    if len(msg) > 4096:
        msg = msg[:4093] + "..."

    # Save findings
    with open("/tmp/crypto_scan.json", "w") as f:
        json.dump({"timestamp": ts, "findings": final, "message": msg}, f, indent=2)

    print(f"\n\n{'='*50}")
    print(f"FOUND: {len(final)} significant findings")
    print(f"{'='*50}")
    print(msg)
    print(f"\n{'='*50}")
    print(f"Message length: {len(msg)} chars")
    print(f"=== Scan complete ===")

    return final, msg


def _extract_why(title, desc, combined, coin):
    """Extract the 'why this is running' narrative explanation."""
    parts = []

    # Price action
    for kw in ["surge", "pump", "jump", "rally", "spike", "moon", "upended"]:
        if kw in combined:
            parts.append(f"Price action detected: {title}")
            break

    # Narrative keywords
    narrative_kw = {
        "ai": "AI×Crypto narrative",
        "artificial": "AI×Crypto narrative",
        "dePIN": "DePIN narrative",
        "physical infrastructure": "DePIN narrative",
        "gpu": "DePIN/GPU compute narrative",
        "rwa": "RWA/tokenization narrative",
        "real world asset": "RWA/tokenization narrative",
        "treasury": "institutional/Treasury narrative",
        "tokenized": "tokenization narrative",
        "privacy": "privacy narrative",
        "zec": "ZEC privacy narrative",
        "zcash": "ZEC privacy narrative",
        "memecoin": "memecoin craze",
        "meme coin": "memecoin craze",
        "pepe": "memecoin sector",
        "wif": "memecoin sector",
        "bonk": "memecoin sector",
        "solana": "Solana ecosystem",
        "telegram": "TON/Telegram ecosystem",
        "toncoin": "TON ecosystem",
    }
    for kw, label in narrative_kw.items():
        if kw in combined:
            if label not in parts:
                parts.append(label)
            break

    # Watchlist-specific
    for c in WATCHLIST:
        if c.lower() in combined:
            if c == "TAO":
                parts.append("Bittensor/Tao network developments — signals AI×Crypto sector sentiment")
            elif c == "ZEC":
                parts.append("Zcash/privacy narrative catalyst")
            elif c == "STONK":
                parts.append("stonk/meme community momentum")
            elif c == "BOBO":
                parts.append("bobo community/narrative play")
            elif c == "Axiom":
                parts.append("Axiom emerging narrative")
            break

    if not parts:
        # Fallback: use description
        if desc:
            parts.append(desc[:200])

    return " | ".join(parts[:3]) if parts else "Market activity — no specific catalyst identified"


if __name__ == "__main__":
    run()
