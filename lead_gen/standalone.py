#!/usr/bin/env python3
"""Lead Gen Scanner — reimplemented to use hermes CLI for web_search/web_extract."""
import json, csv, os, re, subprocess, sys
from datetime import datetime

TARGET_NICHE = "crypto traders interested in trading bots and automation"
TARGET_LOCATIONS = ["UK", "United States", "global"]
MAX_LEADS = 50
OUTPUT_FILE = "/Users/DylansTemple/Desktop/Dizzac-Workspace/leads/latest_leads.json"
OUTPUT_CSV = "/Users/DylansTemple/Desktop/Dizzac-Workspace/leads/latest_leads.csv"
HERMES_CMD = "/Users/DylansTemple/.hermes/hermes-agent/venv/bin/hermes"
WORKSPACE = "/Users/DylansTemple/Desktop/Dizzac-Workspace"

os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)

SEARCH_QUERIES = [
    f"{TARGET_NICHE} forum discussion 2025 2026",
    f"best crypto trading bot for {TARGET_LOCATIONS[0]} traders 2025",
    f"automated forex trading software review {TARGET_LOCATIONS[0]}",
    f"crypto trading bot community discord {TARGET_LOCATIONS[1]}",
    f"people looking for automated trading solutions {TARGET_LOCATIONS[0]}",
    f"crypto trading bot companies {TARGET_LOCATIONS[1]} 2025",
    f"forex automation software companies {TARGET_LOCATIONS[0]}",
    f"trading signal services {TARGET_LOCATIONS[1]} reviews",
    f"reddit crypto trading bot recommendations {TARGET_LOCATIONS[1]}",
    f"twitter crypto trading automation discussion",
    f"telegram crypto trading groups {TARGET_LOCATIONS[0]}",
    f"alternative to crypto trading bot {TARGET_LOCATIONS[1]}",
    f"trading bot vs manual trading discussion {TARGET_LOCATIONS[0]}",
]

CONTACT_QUERIES = [
    f"crypto trading bot companies UK contact email 2025",
    f"forex signal service providers USA contact",
    f"trading automation software companies contact information",
]

def hermes_chat(query):
    """Run a single query through hermes chat -q and parse JSON result."""
    try:
        result = subprocess.run(
            [HERMES_CMD, "chat", "-q", query],
            capture_output=True, text=True, timeout=60,
            cwd=WORKSPACE
        )
        output = result.stdout + result.stderr
        # Try to find JSON in output
        for line in output.split("\n"):
            line = line.strip()
            if line.startswith("{"):
                try:
                    return json.loads(line)
                except:
                    pass
        # Return raw if no JSON found
        return {"raw": output[:500]}
    except Exception as e:
        return {"error": str(e)}

print("=" * 60)
print("LEAD GEN SCANNER — Hermes CLI Edition")
print(f"Niche: {TARGET_NICHE}")
print(f"Max leads: {MAX_LEADS}")
print("=" * 60)

all_leads = []
seen_urls = set()

# Phase 1: Search queries
print(f"\nPhase 1: Running {len(SEARCH_QUERIES)} search queries...")
for i, query in enumerate(SEARCH_QUERIES, 1):
    print(f"  [{i}/{len(SEARCH_QUERIES)}] {query[:60]}...")
    res = hermes_chat(f'web_search("{query}", limit=5)')
    if "error" in res:
        print(f"    ERROR: {res['error']}")
        continue
    items = []
    if "data" in res and "web" in res.get("data", {}):
        items = res["data"]["web"]
    elif "raw" in res:
        # Try to parse as JSON from raw output
        try:
            parsed = json.loads(res["raw"])
            if "data" in parsed and "web" in parsed.get("data", {}):
                items = parsed["data"]["web"]
        except:
            pass
    
    for item in items:
        url = item.get("url", "")
        if url in seen_urls:
            continue
        seen_urls.add(url)
        title = item.get("title", "")
        desc = item.get("description", "")
        lead = {
            "source_query": query,
            "source_url": url,
            "title": title,
            "description": desc[:300],
            "found_date": datetime.now().isoformat(),
            "type": "source",
            "name": "",
            "email": "",
            "website": "",
            "social": "",
            "notes": "",
            "score": 0,
        }
        if "by" in title.lower():
            parts = title.split("by")
            if len(parts) > 1:
                lead["name"] = parts[-1].strip()[:100]
        all_leads.append(lead)
        print(f"    -> {title[:50]}")

print(f"\nPhase 1 complete: {len(all_leads)} raw leads found")

# Phase 2: Extract details (skip for now — web_extract through CLI is unreliable)
print("\nPhase 2: Skipping detail extraction (CLI web_extract unreliable)")

# Phase 3: Contact queries
print(f"\nPhase 3: Running {len(CONTACT_QUERIES)} contact queries...")
for query in CONTACT_QUERIES:
    print(f"  -> {query[:60]}...")
    res = hermes_chat(f'web_search("{query}", limit=5)')
    if "error" in res:
        print(f"    ERROR: {res['error']}")
        continue
    items = []
    if "data" in res and "web" in res.get("data", {}):
        items = res["data"]["web"]
    elif "raw" in res:
        try:
            parsed = json.loads(res["raw"])
            if "data" in parsed and "web" in parsed.get("data", {}):
                items = parsed["data"]["web"]
        except:
            pass
    
    for item in items:
        url = item.get("url", "")
        if url in seen_urls:
            continue
        seen_urls.add(url)
        existing = next((l for l in all_leads if l["source_url"] == url), None)
        if existing:
            existing["description"] = item.get("description", "")[:300]
        else:
            all_leads.append({
                "source_query": query,
                "source_url": url,
                "title": item.get("title", ""),
                "description": item.get("description", "")[:300],
                "found_date": datetime.now().isoformat(),
                "type": "source",
                "name": "",
                "email": "",
                "website": url,
                "social": "",
                "notes": "",
                "score": 20,
            })

# Deduplicate and sort
seen = set()
unique = []
for lead in sorted(all_leads, key=lambda x: x.get("score", 0), reverse=True):
    key = lead["source_url"]
    if key not in seen:
        seen.add(key)
        unique.append(lead)
unique = unique[:MAX_LEADS]

summary = {
    "scan_date": datetime.now().isoformat(),
    "niche": TARGET_NICHE,
    "total_found": len(all_leads),
    "unique_leads": len(unique),
    "with_email": sum(1 for l in unique if l.get("email")),
    "with_name": sum(1 for l in unique if l.get("name")),
    "high_quality": sum(1 for l in unique if l.get("score", 0) >= 50),
}

output = {"summary": summary, "leads": unique}

with open(OUTPUT_FILE, "w") as f:
    json.dump(output, f, indent=2)
print(f"\nJSON written: {OUTPUT_FILE}")

with open(OUTPUT_CSV, "w", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=[
        "score", "type", "title", "name", "email", "website", "social",
        "source_url", "description", "notes", "found_date"
    ])
    writer.writeheader()
    for lead in unique:
        writer.writerow({k: lead.get(k, "") for k in writer.fieldnames})
print(f"CSV written: {OUTPUT_CSV}")

print(f"\n{'='*60}")
print(f"RESULTS")
print(f"{'='*60}")
print(f"  Total raw found:   {summary['total_found']}")
print(f"  Unique leads:      {summary['unique_leads']}")
print(f"  With email:        {summary['with_email']}")
print(f"  With name:         {summary['with_name']}")
print(f"  High quality:      {summary['high_quality']} (score >= 50)")
print()
print(f"  Top 10 leads:")
for i, lead in enumerate(unique[:10], 1):
    print(f"  {i}. [{lead.get('score', 0)}] {lead.get('title', 'Untitled')[:70]}")
    if lead.get("name"):
        print(f"     Name: {lead['name']}")
    if lead.get("email"):
        print(f"     Email: {lead['email']}")
    if lead.get("source_url"):
        print(f"     URL: {lead['source_url'][:80]}")

# Print machine-readable markers
print("\n---LEADSCAN_START---")
print("LEAD GEN SCAN COMPLETE")
print(f"Date: {summary['scan_date']}")
print(f"Niche: {summary['niche']}")
print(f"Total leads: {summary['unique_leads']}")
print(f"With email: {summary['with_email']}")
print(f"High quality: {summary['high_quality']}")
print()
print("TOP LEADS:")
for i, lead in enumerate(unique[:10], 1):
    print(f"{i}. [{lead.get('score', 0)}] {lead.get('title', 'Untitled')[:80]}")
    if lead.get("name"):
        print(f"   Name: {lead['name']}")
    if lead.get("email"):
        print(f"   Email: {lead['email']}")
    if lead.get("source_url"):
        print(f"   URL: {lead['source_url'][:80]}")
print("---LEADSCAN_END---")
