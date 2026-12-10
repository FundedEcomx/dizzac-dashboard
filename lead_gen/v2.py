#!/usr/bin/env python3
"""Lead Gen Scanner — uses hermes chat -q with structured JSON output prompts."""
import json, csv, os, re, subprocess
from datetime import datetime

HERMES_CMD = "/Users/DylansTemple/.hermes/hermes-agent/venv/bin/hermes"
WORKSPACE = "/Users/DylansTemple/Desktop/Dizzac-Workspace"
OUTPUT_FILE = f"{WORKSPACE}/leads/latest_leads.json"
OUTPUT_CSV = f"{WORKSPACE}/leads/latest_leads.csv"
os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)

TARGET_NICHE = "crypto traders interested in trading bots and automation"
TARGET_LOCATIONS = ["UK", "United States", "global"]
MAX_LEADS = 50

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

def run_hermes(query, timeout=60):
    """Run hermes chat -q and return stdout."""
    try:
        result = subprocess.run(
            [HERMES_CMD, "chat", "-q", query],
            capture_output=True, text=True, timeout=timeout,
            cwd=WORKSPACE
        )
        return result.stdout + result.stderr
    except subprocess.TimeoutExpired:
        return "TIMEOUT"
    except Exception as e:
        return f"ERROR: {e}"

def parse_web_search_results(text):
    """Extract URLs, titles, descriptions from hermes web_search output."""
    results = []
    # Try to find JSON blocks first
    for match in re.finditer(r'\{[^}]*"url"[^}]*\}', text):
        try:
            obj = json.loads(match.group())
            if "url" in obj:
                results.append({
                    "url": obj.get("url", ""),
                    "title": obj.get("title", obj.get("name", "")),
                    "description": obj.get("description", obj.get("snippet", ""))
                })
        except:
            pass
    
    # If no JSON found, the agent returned natural language
    # Try to extract from bullet points / numbered lists with URLs
    if not results:
        # Pattern: numbered list with URL in parentheses or after
        lines = text.split("\n")
        current = None
        for line in lines:
            line = line.strip()
            # Skip Hermes UI framing
            if any(x in line for x in ["╭─", "╰─", "┌─", "┘", "Query:", "Initializing", "Resume this", "Session:", "Title:", "Duration:", "Messages:"]):
                continue
            if not line or line.startswith("What's") or line.startswith("Three") or line.startswith("Quick") or line.startswith("1.") or line.startswith("2.") or line.startswith("3."):
                # These are summaries — try to find URLs within
                urls = re.findall(r'https?://[^\s\)]+', line)
                if urls and current:
                    current["url"] = urls[0]
                    results.append(current)
                    current = None
                continue
            # Look for URL patterns
            url_match = re.search(r'(https?://[^\s\)]+)', line)
            if url_match:
                if current:
                    current["url"] = url_match.group(1)
                    results.append(current)
                current = {"url": url_match.group(1), "title": "", "description": ""}
                # Try to get title from preceding context
                title_match = re.match(r'^[\\d]+\\.\\s+(.+?)(?:\s*—|--|\s*$)', line)
                if title_match:
                    current["title"] = title_match.group(1).strip()
            elif current and line.startswith("-") or line.startswith("*"):
                current["description"] += " " + line.lstrip("- *").strip()
    
    # Deduplicate by URL
    seen = set()
    unique = []
    for r in results:
        if r["url"] and r["url"] not in seen:
            seen.add(r["url"])
            unique.append(r)
    return unique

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
    print(f"  [{i}/{len(SEARCH_QUERIES)}] {query[:60]}...")
    text = run_hermes(f'web_search("{query}", limit=5)', timeout=45)
    items = parse_web_search_results(text)
    
    if not items:
        # Check if there's an error
        if "ERROR" in text or "TIMEOUT" in text:
            print(f"    Error/timeout")
        else:
            print(f"    (no structured results parsed)")
        # Still try to extract anything useful from raw text
        raw_urls = re.findall(r'https?://[^\s\)]+', text)
        for url in raw_urls:
            if url not in seen_urls:
                seen_urls.add(url)
                # Get surrounding context for title
                idx = text.find(url)
                context = text[max(0,idx-100):idx+100] if idx >= 0 else ""
                title_match = re.search(r'([A-Z][^.\n]{10,80})', context)
                title = title_match.group(1).strip() if title_match else ""
                all_leads.append({
                    "source_query": query,
                    "source_url": url,
                    "title": title[:100],
                    "description": "",
                    "found_date": datetime.now().isoformat(),
                    "type": "source",
                    "name": "",
                    "email": "",
                    "website": "",
                    "social": "",
                    "notes": "extracted from raw output",
                    "score": 10,
                })
                print(f"    -> [raw] {url[:60]}")
        continue
    
    for item in items:
        url = item.get("url", "")
        if url in seen_urls:
            continue
        seen_urls.add(url)
        lead = {
            "source_query": query,
            "source_url": url,
            "title": item.get("title", "")[:100],
            "description": item.get("description", "")[:300],
            "found_date": datetime.now().isoformat(),
            "type": "source",
            "name": "",
            "email": "",
            "website": "",
            "social": "",
            "notes": "",
            "score": 0,
        }
        if "by" in (item.get("title", "") or "").lower():
            parts = (item.get("title", "") or "").split("by")
            if len(parts) > 1:
                lead["name"] = parts[-1].strip()[:100]
        all_leads.append(lead)
        print(f"    -> {item.get('title','')[:50]}")

print(f"\nPhase 1 done: {len(all_leads)} raw leads")

# Phase 2: Extract details
print(f"\nPhase 2: Extracting details...")
ranked = sorted(all_leads, key=lambda x: len(x.get("description", "")), reverse=True)
top_urls = [l["source_url"] for l in ranked[:min(5, len(all_leads))] 
            if l["source_url"] not in ["reddit.com","twitter.com","instagram.com","tiktok.com","facebook.com","youtube.com","pinterest.com"]]

for url in top_urls:
    print(f"  Extracting: {url[:60]}...")
    text = run_hermes(f'web_extract(urls=["{url}"], char_limit=6000)', timeout=60)
    content = ""
    try:
        # Look for content in the output
        content_match = re.search(r'content["\']?\s*:\s*["\']([^"]+)["\']', text)
        if content_match:
            content = content_match.group(1)
        else:
            # Take text after the tool result section
            parts = text.split("Extracting")
            if len(parts) > 1:
                content = parts[-1][:2000]
            else:
                content = text[:2000]
    except:
        content = text[:2000]
    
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
            print(f"    -> Score: {lead['score']}, Email: {lead.get('email','none')}")
            break

# Phase 3
print(f"\nPhase 3: {len(CONTACT_QUERIES)} contact queries...")
for query in CONTACT_QUERIES:
    print(f"  -> {query[:60]}...")
    text = run_hermes(f'web_search("{query}", limit=5)', timeout=45)
    items = parse_web_search_results(text)
    for item in items:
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
