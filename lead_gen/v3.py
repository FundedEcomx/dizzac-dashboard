#!/usr/bin/env python3
"""Lead Gen Scanner — uses web_search tool directly from this Hermes session."""
import json, csv, os, re
from datetime import datetime
from hermes_tools import web_search, web_extract

TARGET_NICHE = "crypto traders interested in trading bots and automation"
TARGET_LOCATIONS = ["UK", "United States", "global"]
MAX_LEADS = 50
OUTPUT_FILE = "/Users/DylansTemple/Desktop/Dizzac-Workspace/leads/latest_leads.json"
OUTPUT_CSV = "/Users/DylansTemple/Desktop/Dizzac-Workspace/leads/latest_leads.csv"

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

def scrape_details(urls, char_limit=8000):
    results = []
    if not urls:
        return results
    filtered = [u for u in urls if not any(s in u for s in [
        "reddit.com", "twitter.com", "instagram.com", "tiktok.com",
        "facebook.com", "youtube.com", "pinterest.com"
    ])]
    for url in filtered[:5]:
        try:
            extracted = web_extract(urls=[url], char_limit=char_limit)
            results.append({
                "url": url,
                "content": extracted.get("results", [{}])[0].get("content", "")[:2000] if extracted.get("results") else ""
            })
        except Exception as e:
            results.append({"url": url, "content": f"Error: {e}", "error": True})
    return results

print("=" * 60)
print("LEAD GEN SCANNER")
print(f"Niche: {TARGET_NICHE}")
print(f"Max leads: {MAX_LEADS}")
print("=" * 60)

all_leads = []
seen_urls = set()

# Phase 1
print(f"\nPhase 1: {len(SEARCH_QUERIES)} search queries...")
for i, query in enumerate(SEARCH_QUERIES, 1):
    print(f"  [{i}/{len(SEARCH_QUERIES)}] {query[:60]}...", flush=True)
    try:
        result = web_search(query, limit=5)
        items = result.get("data", {}).get("web", [])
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
            print(f"    -> {title[:50]}", flush=True)
    except Exception as e:
        print(f"    ERROR: {e}", flush=True)

print(f"\nPhase 1 done: {len(all_leads)} raw leads")

# Phase 2
print(f"\nPhase 2: Extracting details...")
ranked = sorted(all_leads, key=lambda x: len(x.get("description", "")), reverse=True)
top_urls = [l["source_url"] for l in ranked[:min(5, len(all_leads))]
            if l["source_url"] not in ["reddit.com","twitter.com","instagram.com","tiktok.com","facebook.com","youtube.com","pinterest.com"]]

for url in top_urls:
    print(f"  Extracting: {url[:60]}...", flush=True)
    try:
        extracted = web_extract(urls=[url], char_limit=6000)
        content = extracted.get("results", [{}])[0].get("content", "")[:2000] if extracted.get("results") else ""
        
        for lead in all_leads:
            if lead["source_url"] == url:
                lead["extracted_content"] = content[:1500]
                lead["type"] = "company" if any(kw in content.lower() for kw in [
                    "company", "inc", "llc", "ltd", "business", "solutions", "software"
                ]) else "source"
                emails = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', content)
                if emails:
                    lead["email"] = emails[0]
                    lead["notes"] += f"Email found: {emails[0]}. "
                score = 30
                if lead.get("name"): score += 15
                if lead.get("email"): score += 25
                if any(kw in content.lower() for kw in ["contact", "about", "team"]): score += 10
                lead["score"] = min(score, 100)
                print(f"    -> Score: {lead['score']}, Email: {lead.get('email','none')}", flush=True)
                break
    except Exception as e:
        print(f"    Error: {e}", flush=True)

# Phase 3
print(f"\nPhase 3: {len(CONTACT_QUERIES)} contact queries...")
for query in CONTACT_QUERIES:
    print(f"  -> {query[:60]}...", flush=True)
    try:
        result = web_search(query, limit=5)
        for item in result.get("data", {}).get("web", []):
            url = item.get("url", "")
            if url in seen_urls: continue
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
    except Exception as e:
        print(f"    ERROR: {e}", flush=True)

# Deduplicate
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
with open(OUTPUT_CSV, "w", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=[
        "score", "type", "title", "name", "email", "website", "social",
        "source_url", "description", "notes", "found_date"
    ])
    writer.writeheader()
    for lead in unique:
        writer.writerow({k: lead.get(k, "") for k in writer.fieldnames})

print(f"\n{'='*60}")
print(f"RESULTS")
print(f"{'='*60}")
print(f"  Total raw found:   {summary['total_found']}")
print(f"  Unique leads:      {summary['unique_leads']}")
print(f"  With email:        {summary['with_email']}")
print(f"  With name:         {summary['with_name']}")
print(f"  High quality:      {summary['high_quality']} (score >= 50)")
print()
for i, lead in enumerate(unique[:10], 1):
    print(f"  {i}. [{lead.get('score', 0)}] {lead.get('title', 'Untitled')[:70]}")
    if lead.get("name"): print(f"     Name: {lead['name']}")
    if lead.get("email"): print(f"     Email: {lead['email']}")
    if lead.get("source_url"): print(f"     URL: {lead['source_url'][:80]}")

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
    if lead.get("name"): print(f"   Name: {lead['name']}")
    if lead.get("email"): print(f"   Email: {lead['email']}")
    if lead.get("source_url"): print(f"   URL: {lead['source_url'][:80]}")
print("---LEADSCAN_END---")
