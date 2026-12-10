#!/usr/bin/env python3
"""Crypto Narrative Monitor — run all web search queries via Bing, collect results."""
import json
import re
import sys
import time
import urllib.request
import urllib.parse
import html as html_lib
from datetime import datetime, timezone

USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

# 24 web queries from run_crypto_scan.py
WEB_QUERIES = [
    "TAO Bittensor network activity development March 2026",
    "Bittensor TAO price prediction analysis 2026",
    "AI crypto tokens gaining traction 2026 narrative",
    "decentralized AI crypto projects gaining momentum 2026",
    "Artificial Superintelligence Alliance FET RENDER OCEAN news 2026",
    "RWA tokenized real world assets crypto growth 2026",
    "onchain Treasury BlackRock BTC ETF news 2026",
    "tokenized treasury bills crypto adoption 2026",
    "DePIN decentralized physical infrastructure crypto 2026",
    "Render RNDR GPU computing crypto news 2026",
    "top memecoins gaining momentum 2026",
    "memecoin market sentiment narrative 2026",
    "new memecoin narrative categories 2026",
    "TON Telegram crypto ecosystem news 2026",
    "Telegram Web3 wallet TON adoption 2026",
    "Bitcoin price prediction March 2026 analysis",
    "crypto market outlook March 2026 institutional",
    "Bitcoin halving aftermath price action 2026",
    "crypto regulation news United States March 2026",
    "Zcash ZEC privacy narrative surge 2026",
    "STONK coin crypto project news 2026",
    "BOBO coin crypto narrative 2026",
    "Axiom crypto token news development 2026",
    "dogwifhat wif PEPE bonk memecoin price action 2026",
]

# 11 X/Twitter queries from run_crypto_scan.py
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

ALL_QUERIES = [(q, "web") for q in WEB_QUERIES] + [(q, "twitter") for q in TWITTER_QUERIES]


def bing_search(query, num_results=5):
    """Search Bing and return list of {title, url, snippet}."""
    encoded = urllib.parse.quote_plus(query)
    url = f"https://www.bing.com/search?q={encoded}&count={num_results}"
    req = urllib.request.Request(url, headers={
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
        "Referer": "https://www.bing.com/",
    })
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw_html = resp.read().decode("utf-8", errors="replace")
    except Exception as e:
        return [], str(e)

    results = []
    # Bing results: <li class="b_algo" data-id ...> ... <h2 class=""><a href="URL">Title</a></h2> ... <div class="b_caption"><p class="b_lineclamp2">Snippet</p></div> ... </li>
    algo_pattern = re.compile(r'<li class="b_algo"[^>]*>(.*?)</li>', re.DOTALL)
    for match in algo_pattern.finditer(raw_html):
        block = match.group(1)
        # Extract URL and title from <h2 ...><a href="URL">Title</a></h2>
        link_match = re.search(r'<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>(.*?)</a>', block, re.DOTALL)
        if not link_match:
            continue
        url_result = link_match.group(1)
        title = re.sub(r"<[^>]+>", "", link_match.group(2)).strip()
        title = html_lib.unescape(title)
        # Extract snippet from <p class="b_lineclamp2">Snippet</p>
        snippet_match = re.search(r'<p[^>]*class="b_lineclamp2"[^>]*>(.*?)</p>', block, re.DOTALL)
        if not snippet_match:
            snippet_match = re.search(r'<div class="b_caption">\s*<p[^>]*>(.*?)</p>', block, re.DOTALL)
        snippet = ""
        if snippet_match:
            snippet = re.sub(r"<[^>]+>", "", snippet_match.group(1)).strip()
            snippet = html_lib.unescape(snippet)
            snippet = re.sub(r"\s+", " ", snippet)
        # Try to extract real URL from Bing tracking links
        real_url = url_result
        u_match = re.search(r'&u=a1([0-9A-Za-z+/=]+)', url_result)
        if u_match:
            import base64
            try:
                decoded = base64.b64decode(u_match.group(1) + '==').decode('utf-8', errors='replace')
                if decoded.startswith('http'):
                    real_url = decoded
            except Exception:
                pass
        if title and url_result:
            results.append({
                "title": title,
                "url": real_url,
                "snippet": snippet,
            })
        if len(results) >= num_results:
            break

    return results, None


def main():
    all_results = []
    ts = datetime.now(timezone.utc).strftime("%H:%M UTC")
    print(f"Starting crypto scan — {ts}")
    print(f"Total queries: {len(ALL_QUERIES)} ({len(WEB_QUERIES)} web + {len(TWITTER_QUERIES)} twitter)")
    print()

    for i, (q, source) in enumerate(ALL_QUERIES, 1):
        label = "WEB   " if source == "web" else "TWTR  "
        print(f"  [{label}] [{i}/{len(ALL_QUERIES)}] {q[:70]}...", flush=True)
        results, err = bing_search(q, num_results=5)
        if err:
            print(f"    ERROR: {err}", flush=True)
        else:
            print(f"    Got {len(results)} results", flush=True)
        for r in results:
            all_results.append({
                "query": q,
                "source": source,
                "title": r["title"],
                "url": r["url"],
                "snippet": r["snippet"],
            })
        time.sleep(1)  # rate limit to avoid bot detection

    print(f"\nTotal raw results: {len(all_results)}")

    outpath = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/scan_results.json"
    with open(outpath, "w") as f:
        json.dump(all_results, f, indent=2, ensure_ascii=False)
    print(f"Saved to {outpath}")
    print("DONE")

    # Print all results for analysis
    print("\n" + "=" * 80)
    print("ALL RESULTS:")
    print("=" * 80)
    for r in all_results:
        print(f"\n[{r['source'].upper()}] Q: {r['query']}")
        print(f"  Title: {r['title']}")
        print(f"  URL: {r['url']}")
        print(f"  Snippet: {r['snippet'][:300]}")
        if len(r['snippet']) > 300:
            print(f"  ... (truncated, {len(r['snippet'])} chars total)")


if __name__ == "__main__":
    main()
