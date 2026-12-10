#!/usr/bin/env python3
"""Final crypto scan eval — only the strongest signals, clean message."""
import json, re
from datetime import datetime, timezone

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]
TICKERS = {**{c: c for c in WATCHLIST}, "FET":"FET","BTC":"BTC","ETH":"ETH","SOL":"SOL",
           "RNDR":"RNDR","OCEAN":"OCEAN","PEPE":"PEPE","WIF":"WIF","BONK":"BONK",
           "DOGE":"DOGE","SHIB":"SHIB","TON":"TON","FLOKI":"FLOKI","RENDER":"RENDER"}

# Trusted news domains
NEWS_DOMAINS = ["decrypt.co","cryptorank.io","ainvest.com","gate.com","bitcointreasuries.net",
                "mexc.com","mexc.fm","crypto.com","thedailycoins.io","web3dojo.online",
                "datawallet.com","bitcoinfoundation.org","coingecko.com"]

def _extract_coin(title, combined):
    t = title.lower()
    # TON skyrockets / TON surging / Toncoin
    if re.search(r'\btoncoin\b', t) or "ton coin" in t:
        return "TON"
    if "ton skyrockets" in title.lower() or "ton surging" in title.lower() or "ton surges" in title.lower():
        return "TON"
    if "ton" in t and ("telegram" in t or "durov" in t or "ton foundation" in t):
        return "TON"
    for ticker in TICKERS:
        if ticker.lower() in t or ticker.upper() in t:
            return TICKERS[ticker]
    return None

def _why(title, combined, coin):
    parts = []
    for kw in ["surge","pump","rally","spike","soar","jump","breakout","record","all-time","moon","skyrockets"]:
        if kw in combined:
            parts.append("surge")
            break
    else:
        for kw in ["dump","crash","bleed","plunge","drop","down","decline","down 7","down 9","down 10"]:
            if kw in combined:
                parts.append("drop")
                break
    nmap = [
        ("privacy","Privacy narrative"),
        ("zec","ZEC privacy"),
        ("zcash","ZEC privacy"),
        ("bittensor","Bittensor/TAO"),
        ("ai crypto","AI×Crypto"),
        ("artificial superintelligence","ASI/FET merger"),
        ("asi alliance","ASI/FET merger"),
        ("asi token","ASI/FET merger"),
        ("four ai agent","ASI/FET merger"),
        ("memecoin","Memecoins"),
        ("meme coin","Memecoins"),
        ("pepe","PEPE"),
        ("wif","WIF"),
        ("bonk","BONK"),
        ("dePIN","DePIN"),
        ("gpu","GPU compute"),
        ("rwa","RWA"),
        ("real world asset","RWA"),
        ("treasury","Treasury narrative"),
        ("tokenized","Tokenization"),
        ("telegram","TON ecosystem"),
        ("toncoin","TON ecosystem"),
        ("bitcoin","BTC"),
        ("institutional","Institutional"),
        ("etf","ETF flows"),
        ("solana","Solana"),
    ]
    for kw, label in nmap:
        if kw in combined:
            parts.append(label)
            break
    if not parts:
        return None
    # Coin-specific overrides
    if coin == "ZEC":
        parts = ["ZEC privacy surge"] + [p for p in parts if p not in ("ZEC privacy surge","Privacy narrative","surge")]
    elif coin == "TAO":
        parts = ["Bittensor/TAO"] + [p for p in parts if p != "Bittensor/TAO"]
    elif coin == "BTC":
        parts = ["BTC"] + [p for p in parts if p not in ("BTC","Treasury narrative","Institutional","ETF flows")]
    elif coin == "FET":
        parts = ["ASI/FET merger"] + [p for p in parts if p != "ASI/FET merger"]
    elif coin == "TON":
        parts = ["TON ecosystem"] + [p for p in parts if p != "TON ecosystem"]
    return " | ".join(parts[:2])

def _what(title, desc):
    t = title.strip()
    if len(t) > 80:
        t = t[:77] + "..."
    return t

def is_strong(title, desc, combined, url):
    """Filter: only genuine news/narrative/price findings."""
    # Skip FAQ/educational/definition pages
    skip_phrases = ["is zcash traceable","introduction to","discover web3","primary sector",
                    "company/","name:","website url:","skip to content","logo","f&g 73 greed",
                    "methodology","what is bobo","what is","learn zcash","revision/d","cryptoassets",
                    "from 4chan meme","bear market messiah","prediction market odds","will axiom launch",
                    "four ai agent tokens to watch in 2025","cryptoassets | iq.wiki"]
    for p in skip_phrases:
        if p in combined:
            return False
    # Skip pure price predictions with no catalyst
    if any(k in combined for k in ["price prediction 2026","price forecast"]):
        if not any(k in combined for k in ["surge","rally","breakout","record","news","merger",
                                            "institutional","adoption","treasury","regulation",
                                            "skyrockets","surging","hits","reaches"]):
            return False
    # Thin descriptions
    if len(desc.strip()) < 50:
        return False
    # Domain check
    if url:
        if any(d in url for d in NEWS_DOMAINS):
            return True
        # Unknown domain needs strong signal
        if not any(k in combined for k in ["surge","pump","rally","spike","soar","breakout",
                                             "record","all-time","dump","crash","skyrockets",
                                             "takes back","surging","hits","reaches","liquidations"]):
            return False
    else:
        # No URL — needs strong signal
        if not any(k in combined for k in ["surge","pump","rally","spike","soar","breakout",
                                             "record","all-time","dump","crash","skyrockets"]):
            return False
    return True

with open("/tmp/crypto_raw_results.json") as f:
    all_results = json.load(f)

print(f"📊 Evaluating {len(all_results)} raw results...", flush=True)

findings = []
seen = set()

for r in all_results:
    title = r["title"]
    desc = r["desc"]
    url = r["url"]
    combined = f"{title} {desc} {r['query']}".lower()
    key = title.lower().strip()
    if key in seen or not title:
        continue
    seen.add(key)
    if any(s in combined for s in ["sponsored","advertisement"]):
        continue
    if not is_strong(title, desc, combined, url):
        continue

    has_move = any(k in combined for k in ["surge","pump","rally","spike","soar","jump","breakout",
                                             "record","all-time","dump","crash","bleed","plunge",
                                             "drop","decline","moon","skyrockets","surging","hits"])
    has_narr = any(k in combined for k in ["narrative","momentum","gaining","trend","story","play",
                                            "rotation","cycle","developing","development","takes back",
                                            "reaches","passes"])
    has_drama = any(k in combined for k in ["drama","incident","shutdown","investigation","fraud",
                                             "arrested","hack","exploit","charge","lawsuit"])
    has_meme = any(k in combined for k in ["memecoin","pepe","wif","bonk","doge","shib","fomo"])
    has_vol = any(k in combined for k in ["volume","flow","inflow","gathering","liquidations"])

    if not (has_move or has_narr or has_drama or has_meme or has_vol):
        continue

    c = _extract_coin(title, combined)
    if not c:
        c = None

    if any(k in combined for k in ["election","trump","biden","politic"]):
        if not (has_drama or has_meme or c or has_move):
            continue

    source = f"Twitter: {r['query']}" if r["source"] == "twitter" else (f"Web: {url}" if url else "Web")

    w = _why(title, combined, c)
    if not w:
        continue

    findings.append({
        "title": title[:80],
        "what": _what(title, desc),
        "coin": c,
        "why": w,
        "source": source,
    })

# Dedup by area
def area(f):
    c = f["coin"] or "MKT"
    w = f["why"]
    if "ZEC" in c or "privacy" in w: return f"{c}:privacy"
    if "TAO" in c or "Bittensor" in w: return f"{c}:ai"
    if "Memecoins" in w or "PEPE" in w or "WIF" in w or "BONK" in w: return f"{c}:meme"
    if "DePIN" in w or "GPU" in w: return f"{c}:depin"
    if "RWA" in w or "tokeniz" in w: return f"{c}:rwa"
    if "Treasury" in w or "institutional" in w or "ETF" in w or "BTC" in c: return f"{c}:btc"
    if "TON" in w or "TON" in c: return f"{c}:ton"
    if "ASI" in w or "FET" in c or "merger" in w: return f"{c}:asi"
    return f"{c}:other"

dd = {}
for f in findings:
    a = area(f)
    if a not in dd or len(f["why"]) > len(dd[a]["why"]):
        dd[a] = f
uniq = list(dd.values())

# Title dedup
final = []
used = set()
for f in sorted(uniq, key=lambda x: (0 if x["coin"] in ["ZEC","TAO","BTC","TON","FET"] else 1, x["coin"] or "zzz")):
    t = f["title"].lower()[:45]
    if any(t in u for u in used):
        continue
    used.add(t)
    final.append(f)

# Final sort: watchlist coins and strong signals first
priority = ["ZEC","TAO","BTC","TON","FET"]
final.sort(key=lambda f: (0 if f["coin"] in priority else 1, priority.index(f["coin"]) if f["coin"] in priority else 99, f["coin"] or "zzz"))

now = datetime.now(timezone.utc)
ts = now.strftime("%A %d %B %Y, %H:%M UTC")
header = f"Crypto scan — {ts}\n"

if not final:
    msg = header + "\nNothing notable this scan.\n\nBack in 30 minutes.\n\n— Hermes"
else:
    lines = [header, ""]
    emojis = ["🔍","📊","⚡","🪙","📈"]
    for i, f in enumerate(final[:8], 1):
        sym = emojis[(i-1) % 5]
        c = f"Coin: {f['coin']}" if f["coin"] else "Coin: —"
        lines.append(f"{i}. {sym} **{f['title']}**")
        lines.append(f"   What: {f['what']}")
        lines.append(f"   {c}")
        lines.append(f"   Why it's running: {f['why']}")
        lines.append(f"   Source: {f['source']}")
        lines.append("")
    msg = "\n".join(lines)

if len(msg) > 4000:
    msg = msg[:3997] + "..."

with open("/tmp/crypto_scan.json","w") as f:
    json.dump({"timestamp": ts, "findings": final, "message": msg}, f, indent=2)

print(f"\n{'='*50}", flush=True)
print(f"FOUND: {len(final)} significant findings", flush=True)
print(f"{'='*50}", flush=True)
print(msg, flush=True)
print(f"\nMessage length: {len(msg)} chars", flush=True)
print("=== DONE ===", flush=True)
