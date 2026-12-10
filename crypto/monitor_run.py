#!/usr/bin/env python3
"""Crypto Narrative Monitor — single file run."""
from datetime import datetime, timezone
from hermes_tools import web_search, terminal

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom", "wif", "pepe", "bonk", "dog", "shib"]
NARRATIVES = ["AI crypto", "RWA", "DePIN", "memecoin", "TON", "Bitcoin", "privacy"]
KOLS = ["cobie", "lookonchain", "MustStopMurad", "inversebrah", "APompliano", "WatcherGuru"]

WEB_QUERIES = [
    "TAO Bittensor network activity development 2026",
    "Bittensor TAO price prediction analysis 2026",
    "AI crypto tokens gaining traction 2026 narrative",
    "decentralized AI crypto projects momentum 2026",
    "Artificial Superintelligence Alliance FET RENDER OCEAN news",
    "RWA tokenized real world assets crypto growth 2026",
    "onchain Treasury BlackRock tokenized funds crypto 2026",
    "DePIN decentralized physical infrastructure crypto 2026",
    "Render RNDR GPU computing crypto news 2026",
    "top memecoins gaining momentum March 2026",
    "memecoin market sentiment narrative March 2026",
    "solana memecoin pump why March 2026",
    "TON Telegram crypto ecosystem news March 2026",
    "Telegram Web3 wallet TON adoption 2026",
    "Bitcoin price prediction March 2026 analysis",
    "crypto market outlook March 2026 institutional",
    "Bitcoin breakout crypto twitter March 2026",
    "Zcash ZEC privacy narrative surge 2026",
    "STONK coin crypto project news 2026",
    "BOBO coin crypto narrative 2026",
]

TWITTER_QUERIES = [
    "site:twitter.com cobie crypto market narrative",
    "site:twitter.com lookonchain large crypto transactions whale",
    "site:twitter.com MustStopMurad meme coins solana pump",
    "site:twitter.com inversebrah crypto analysis altcoins",
    "site:twitter.com APompliano bitcoin crypto news",
    "site:twitter.com WatcherGuru crypto prices alerts",
    "site:twitter.com TAO Bittensor trending",
    "site:twitter.com ZEC Zcash privacy narrative",
    "site:twitter.com memecoin pump narrative crypto",
    "site:twitter.com TON Telegram crypto ecosystem",
    "site:twitter.com Bitcoin breakout crypto March 2026",
]

print(f"🚀 Starting Crypto Monitor — {datetime.now(timezone.utc).strftime('%H:%M UTC')}")
print(f"Web: {len(WEB_QUERIES)} | Twitter: {len(TWITTER_QUERIES)} | Watchlist: {WATCHLIST}")

all_findings = []

print(f"\n🔍 Web searches ({len(WEB_QUERIES)})...")
for i, q in enumerate(WEB_QUERIES, 1):
    print(f"  [{i}/{len(WEB_QUERIES)}] {q[:55]}...", flush=True)
    try:
        result = web_search(q, limit=5)
        for item in result.get("data", {}).get("web", []):
            title = item.get("title", "")
            desc = item.get("description", "")
            url = item.get("url", "")
            combined = f"{title} {desc}".lower()
            score = 0
            if any(kw in combined for kw in ["surge", "pump", "rocket", "moon", "explosive", "breakout"]):
                score += 20
            if any(kw in combined for kw in ["drama", "shutdown", "investigation", "fraud", "hack", "exploit", "lawsuit", "arrested"]):
                score += 25
            if any(kw in combined for kw in ["institutional", "adoption", "partnership", "funding", "listing", "major", "record", "all-time"]):
                score += 15
            if any(kw in combined for kw in ["narrative", "gaining", "momentum", "trending", "buzz"]):
                score += 10
            if any(c.lower() in combined for c in WATCHLIST):
                score += 10
            if score > 0:
                coin_match = next((c for c in WATCHLIST if c.lower() in combined), None)
                all_findings.append({
                    "title": title[:85], "score": min(score, 100),
                    "bullets": [desc[:200] if desc else "No description"],
                    "coin": coin_match, "source": url
                })
    except Exception as e:
        print(f"    ⚠ {e}")

print(f"\n🐦 Twitter-linked searches ({len(TWITTER_QUERIES)})...")
for i, q in enumerate(TWITTER_QUERIES, 1):
    print(f"  [{i}/{len(TWITTER_QUERIES)}] {q[:55]}...", flush=True)
    try:
        result = web_search(q, limit=3)
        for item in result.get("data", {}).get("web", []):
            title = item.get("title", "")
            desc = item.get("description", "")
            url = item.get("url", "")
            combined = f"{title} {desc}".lower()
            score = 0
            if any(kw in combined for kw in ["surge", "pump", "rocket", "moon", "explosive", "breakout"]):
                score += 20
            if any(kw in combined for kw in ["drama", "shutdown", "investigation", "fraud", "hack", "exploit"]):
                score += 25
            if any(kw in combined for kw in ["institutional", "adoption", "partnership", "funding", "listing", "major"]):
                score += 15
            if any(kw in combined for kw in ["narrative", "gaining", "momentum", "trending"]):
                score += 10
            if any(c.lower() in combined for c in WATCHLIST):
                score += 10
            if score > 0:
                coin_match = next((c for c in WATCHLIST if c.lower() in combined), None)
                all_findings.append({
                    "title": title[:85], "score": min(score, 100),
                    "bullets": [desc[:200] if desc else "No description"],
                    "coin": coin_match, "source": url
                })
    except Exception as e:
        print(f"    ⚠ {e}")

# Dedup
seen = set()
unique = []
for f in all_findings:
    key = f["title"].lower()
    if key not in seen:
        seen.add(key)
        unique.append(f)

print(f"\n📊 {len(unique)} raw findings")

# Refine
refined = []
for f in unique:
    coin = f.get("coin")
    tl = f["title"].lower()
    score = f["score"]
    if any(kw in tl for kw in ["drama", "shutdown", "investigation", "fraud", "arrested", "hack", "exploit", "lawsuit"]):
        score = max(score, 75)
    if any(kw in tl for kw in ["surge", "pump", "breakout", "moon", "rocket", "record", "all-time"]):
        score = max(score, 65)
    if any(kw in tl for kw in ["institutional", "adoption", "partnership", "funding", "listing", "upgrade"]):
        score = max(score, 55)

    if coin:
        ct = {
            "TAO": "Bittensor is a decentralized machine learning network — TAO is its token. When TAO moves hard, it signals AI×Crypto narrative strength. Sir should watch TAO as a bellwether for the whole AI crypto sector — if TAO pumps, similar AI tokens often follow.",
            "ZEC": "Zcash is privacy-focused — it hides transaction details. Privacy narratives flare up when regulators crack down or speculation grows about privacy coins getting listed on major exchanges. A ZEC surge can signal a broader privacy coin rotation.",
            "STONK": "STONK is a meme/community token on Solana. Moves reflect broader memecoin sentiment, not fundamentals — treat as a sentiment thermometer, not an investment thesis. High risk, high volatility.",
            "BOBO": "BOBO is a community/meme token. Moves on narrative, hype, and influencer attention. Watch for momentum but understand this is pure speculation — prices can go to zero as fast as they pump.",
            "Axiom": "Axiom is a newer token with limited public information. Any significant price move or news is worth noting as an emerging narrative signal — early-stage tokens can surprise but carry the highest risk.",
            "wif": "dogwifhat (WIF) is a top Solana memecoin — a dog with a pink hat. Pure community hype. When WIF moves, it often pulls up the whole Solana memecoin market. Classic high-risk spec trade.",
            "pepe": "PEPE is the original frog memecoin on Ethereum — a cultural phenomenon more than a project. Moves on community sentiment, influencer mentions, and broader memecoin mood. High volatility, no fundamentals.",
            "bonk": "Bonk is Solana's first major dog memecoin with some ecosystem utility (NFTs, gaming) but still primarily a memecoin play. Watch for Solana ecosystem news as catalyst.",
            "dog": "Dogecoin is the original memecoin — moves often reflect Bitcoin sentiment and broader market mood. Elon Musk tweets still move it. Lower volatility than newer memes but still speculative.",
            "shib": "Shib is Dogecoin's Ethereum rival with an ecosystem play (Shibarium, ShibaSwap). More utility-talk than Doge but still a memecoin at heart. Moves on ecosystem news and memecoin sentiment.",
        }
        thesis = ct.get(coin, f"{coin} is on Sir's radar — any significant move or news is worth tracking.")
    else:
        if "bitcoin" in tl or "btc" in tl:
            thesis = "Bitcoin is the market mover — when BTC breaks out or dumps, everything follows. Sir should watch BTC price action as the primary signal for whether to be aggressive or cautious."
        elif "narrative" in tl or "gaining" in tl or "momentum" in tl:
            thesis = "A new or strengthening narrative is forming. Narratives drive crypto markets — when a story gains traction (AI, privacy, RWA, memecoins), money flows into attached coins. Watch which coins get mentioned and consider positioning before the crowd."
        elif "memecoin" in tl or "meme" in tl:
            thesis = "Memecoin activity is heating up. Pure narrative plays — they move on hype, community, and influencer attention. When memecoins pump across the board, it signals risk-on mood that can spread to bigger coins. High risk, high short-term potential."
        elif "institutional" in tl or "adoption" in tl:
            thesis = "Institutional money or adoption news — the boring-but-important stuff. Big players entering crypto (ETFs, tokenized funds, corporate treasuries) creates a floor and can drive sustained rallies. Good for long-term confidence."
        else:
            thesis = "A market development worth monitoring. Could affect multiple coins on Sir's watchlist — key is watching whether this becomes a sustained trend or just a blip."

    refined.append({"title": f["title"], "score": score, "bullets": f["bullets"],
                    "coin": coin, "thesis": thesis, "source": f["source"]})

refined.sort(key=lambda x: x["score"], reverse=True)

print(f"\n📈 Refined: {len(refined)}")
print(f"   MUST SEE ASAP (70+): {len([f for f in refined if f['score'] >= 70])}")
print(f"   INTERESTING (45-69): {len([f for f in refined if 45 <= f['score'] < 70])}")
print(f"   NOT NECESSARY (<45): {len([f for f in refined if f['score'] < 45])}")

# Build alert text
now = datetime.now(timezone.utc)
date_str = now.strftime("%A %d %B %Y")
time_str = now.strftime("%H:%M UTC")

must_see = [f for f in refined if f["score"] >= 70]
interesting = [f for f in refined if 45 <= f["score"] < 70]
not_nec = [f for f in refined if f["score"] < 45]

lines = [f"CRYPTO MONITOR", f"{date_str}", f"{time_str}", ""]

def write_section(title, findings):
    if not findings:
        return ""
    out = [title]
    for f in findings:
        coin_tag = f" ({f['coin']})" if f.get("coin") else ""
        out.append(f"*{f['title']}{coin_tag}*")
        for b in f["bullets"]:
            out.append(f"• {b}")
        out.append(f"_What it means:_ {f['thesis']}")
        out.append(f"_{f['source']}_")
        out.append("")
    return "\n".join(out)

if must_see:
    lines.append(write_section("🚨 MUST SEE ASAP", must_see))
if interesting:
    lines.append(write_section("🔍 INTERESTING FIND", interesting))
if not_nec:
    lines.append(write_section("📌 NOT NECESSARY", not_nec))

if not (must_see or interesting or not_nec):
    lines.append("No alerts this run.")

alert_text = "\n".join(lines)
print(f"\n📱 Alert preview ({len(alert_text)} chars):")
print(alert_text[:500] + ("..." if len(alert_text) > 500 else ""))

# Send to Telegram
tmp = "/tmp/crypto_alert.txt"
with open(tmp, "w") as fh:
    fh.write(alert_text)

cmd = (
    f'curl -s -X POST "https://api.telegram.org/bot8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg/sendMessage" '
    f'-H "Content-Type: application/json" '
    f'-d \'{{"chat_id": 996815240, "text": "$(cat {tmp})", "parse_mode": "Markdown"}}\''
)
print(f"\n📡 Sending to Telegram...")
result = terminal(cmd, timeout=30)
print(f"Result: {result.get('output', '')[:200]}")
print(f"Exit: {result.get('exit_code')}")

print(f"\n🏁 Crypto monitor run complete — {len(refined)} findings, alert sent")
