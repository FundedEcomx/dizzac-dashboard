#!/usr/bin/env python3
"""Lead Gen Scanner — direct Hermes agent import edition."""
import json, csv, os, re, sys
from datetime import datetime

# Bootstrap Hermes
sys.path.insert(0, '/Users/DylansTemple/.hermes/hermes-agent')
os.environ['HERMES_HOME'] = '/Users/DylansTemple/.hermes'

import hermes_bootstrap  # noqa
from run_agent import AIAgent

# Use the same provider/model as the cron job
agent = AIAgent(
    base_url=None,  # auto-resolve
    model=None,     # auto-resolve
    max_iterations=50,
    enabled_toolsets=None,  # default
    platform="cron",
    workdir="/Users/DylansTemple/Desktop/Dizzac-Workspace",
)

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

def web_search_tool(query, limit=5):
    """Call web_search via the agent."""
    prompt = f'web_search("{query}", limit={limit})'
    result = agent.chat(prompt)
    try:
        return json.loads(result)
    except:
        # Agent may return natural language — try to extract JSON
        for line in result.split("\n"):
            line = line.strip()
            if line.startswith("{"):
                try:
                    return json.loads(line)
                except:
                    pass
        return {"raw": result, "error": "No JSON returned"}

print("=" * 60)
print("LEAD GEN SCANNER — Hermes Agent Edition")
print(f"Niche: {TARGET_NICHE}")
print(f"Max leads: {MAX_LEADS}")
print("=" * 60)

all_leads = []
seen_urls = set()

# Phase 1
print(f"\nPhase 1: Running {len(SEARCH_QUERIES)} search queries...")
for i, query in enumerate(SEARCH_QUERIES, 1):
    print(f"  [{i}/{len(SEARCH_QUERIES)}] {query[:60]}...")
    res = web_search_tool(query, limit=5)
    if "error" in res:
        print(f"    ERROR: {res['error']}")
        continue
    items = res.get("data", {}).get("web", [])
    if not items and "raw" in res:
        print(f"    (no structured results — agent returned text)")
        continue
    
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

# Phase 2: Extract details
print(f"\nPhase 2: Extracting details from top sources...")
ranked = sorted(all_leads, key=lambda x: len(x.get("description", "")), reverse=True)
top_urls = [l["source_url"] for l in ranked[:10] if l["source_url"] not in [
    "reddit.com", "twitter.com", "instagram.com", "tiktok.com",
    "facebook.com", "youtube.com", "pinterest.com"
]]

for url in top_urls:
    print(f"  Extracting: {url[:60]}...")
    try:
        res = agent.chat(f'web_extract(urls=["{url}"], char_limit=6000)')
        content = ""
        try:
            parsed = json.loads(res)
            content = parsed.get("results", [{}])[0].get("content", "")[:2000]
        except:
            content = res[:2000]
        
        for lead in all_leads:
            if lead["source_url"] == url:
                lead["extracted_content"] = content
                lead["type"] = "company" if any(kw in content.lower() for kw in [
                    "company", "inc", "llc", "ltd", "business", "solutions", "software"
                ]) else "source"
                emails = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', content)
                if emails:
                    lead["email"] = emails[0]
                    lead["notes"] += f"Email found: {emails[0]}. "
                score = 30
                if lead.get("name"):
                    score += 15
                if lead.get("email"):
                    score += 25
                if any(kw in content.lower() for kw in ["contact", "about", "team"]):
                    score += 10
                lead["score"] = min(score, 100)
                break
    except Exception as e:
        print(f"    Error: {e}")

# Phase 3: Contact queries
print(f"\nPhase 3: Running {len(CONTACT_QUERIES)} contact queries...")
for query in CONTACT_QUERIES:
    print(f"  -> {query[:60]}...")
    res = web_search_tool(query, limit=5)
    if "error" in res:
        print(f"    ERROR: {res['error']}")
        continue
    items = res.get("data", {}).get("web", [])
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
