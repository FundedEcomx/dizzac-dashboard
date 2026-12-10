#!/usr/bin/env python3
"""Build the crypto scan message from raw search results using the monitor's classifier."""
import json, sys, re
from datetime import datetime

sys.path.insert(0, "/Users/DylansTemple/.hermes/hermes-agent")

# Import classifier helpers from the monitor script
from scripts.crypto_monitor_v2 import clean, classify_result, build_message, fmt_ts, utc_now

# Load raw results
with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/raw_search_results.json") as f:
    raw = json.load(f)

# Flatten to search-result dicts
search_results = []
for r in raw:
    for item in r["items"]:
        search_results.append({
            "url": item.get("url", ""),
            "title": item.get("title", ""),
            "description": item.get("description", ""),
            "content": item.get("content", ""),
        })

print(f"Flattened {len(search_results)} items for classification")

# Run classifier
findings = []
for r in search_results:
    title = clean(r.get("title", ""))
    snippet = clean(r.get("description", ""))
    content = clean(r.get("content", ""))
    url = r.get("url", "")
    f = classify_result(title, snippet, content, url)
    if f:
        findings.append(f)

# Deduplicate
seen = set()
unique = []
for f in findings:
    if f["title"] not in seen:
        seen.add(f["title"])
        unique.append(f)

print(f"\nExtracted {len(unique)} findings:")
for i, f in enumerate(unique, 1):
    print(f"  {i}. {f['title']}  [coin: {f.get('coin','N/A')}]")

# Build message
msg = build_message(unique)
print(f"\n--- MESSAGE ({len(msg)} chars) ---")
print(msg)
print("--- END ---")

# Save
out = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/crypto_scan_message.txt"
with open(out, "w") as f:
    f.write(msg)
print(f"\nSaved to {out}")
