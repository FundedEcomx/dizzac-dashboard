#!/usr/bin/env python3
"""
Lead Gen Scanner — finds leads for a given niche/target.
Uses Hermes web_search + web_extract to find people, companies, contact info.
Outputs a CSV/JSON lead list.
"""
import json
import csv
import os
from datetime import datetime
from hermes_tools import web_search, web_extract

# ── Configuration ──────────────────────────────────────────────────────────
# Change THESE to target different niches
TARGET_NICHE = "crypto traders interested in trading bots and automation"
TARGET_LOCATIONS = ["UK", "United States", "global"]  # broad = more leads
MAX_LEADS = 50
OUTPUT_FILE = "/Users/DylansTemple/Desktop/Dizzac-Workspace/leads/latest_leads.json"
OUTPUT_CSV = "/Users/DylansTemple/Desktop/Dizzac-Workspace/leads/latest_leads.csv"

# Ensure output dir exists
os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)

# ── Search Queries ─────────────────────────────────────────────────────────
# These find people/companies in the target niche
SEARCH_QUERIES = [
    # People discussing/seeking trading bots, automation
    f"{TARGET_NICHE} forum discussion 2025 2026",
    f"best crypto trading bot for {TARGET_LOCATIONS[0]} traders 2025",
    f"automated forex trading software review {TARGET_LOCATIONS[0]}",
    f"crypto trading bot community discord {TARGET_LOCATIONS[1]}",
    f"people looking for automated trading solutions {TARGET_LOCATIONS[0]}",
    # Companies/businesses in the space
    f"crypto trading bot companies {TARGET_LOCATIONS[1]} 2025",
    f"forex automation software companies {TARGET_LOCATIONS[0]}",
    f"trading signal services {TARGET_LOCATIONS[1]} reviews",
    # Social proof / discussions
    f"reddit crypto trading bot recommendations {TARGET_LOCATIONS[1]}",
    f"twitter crypto trading automation discussion",
    f"telegram crypto trading groups {TARGET_LOCATIONS[0]}",
    # Competitor/adjacent
    f"alternative to crypto trading bot {TARGET_LOCATIONS[1]}",
    f"trading bot vs manual trading discussion {TARGET_LOCATIONS[0]}",
]

# Queries specifically for finding contact info / companies
CONTACT_QUERIES = [
    f"crypto trading bot companies UK contact email 2025",
    f"forex signal service providers USA contact",
    f"trading automation software companies contact information",
]


def scrape_details(urls, char_limit=8000):
    """Extract content from URLs to find contact info, names, etc."""
    results = []
    if not urls:
        return results
    
    # Take top URLs (skip social media giant sites that won't have specific leads)
    filtered = [u for u in urls if not any(s in u for s in [
        "reddit.com", "twitter.com", "instagram.com", "tiktok.com",
        "facebook.com", "youtube.com", "pinterest.com"
    ])]
    
    for url in filtered[:5]:  # limit extractions
        try:
            extracted = web_extract(urls=[url], char_limit=char_limit)
            results.append({
                "url": url,
                "content": extracted.get("results", [{}])[0].get("content", "")[:2000] if extracted.get("results") else ""
            })
        except Exception as e:
            results.append({"url": url, "content": f"Extraction error: {e}", "error": True})
    return results


def run():
    print(f"🔍 Lead Gen Scanner starting")
    print(f"   Niche: {TARGET_NICHE}")
    print(f"   Max leads: {MAX_LEADS}")
    print()

    all_leads = []
    seen_urls = set()

    # Phase 1: Run search queries to find lead sources
    print(f"📡 Phase 1: Running {len(SEARCH_QUERIES)} search queries...")
    for i, query in enumerate(SEARCH_QUERIES, 1):
        print(f"   [{i}/{len(SEARCH_QUERIES)}] {query[:70]}...")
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
                
                # Extract potential lead info from title/description
                lead = {
                    "source_query": query,
                    "source_url": url,
                    "title": title,
                    "description": desc[:300],
                    "found_date": datetime.now().isoformat(),
                    "type": "source",  # will be refined later
                    "name": "",
                    "email": "",
                    "website": "",
                    "social": "",
                    "notes": "",
                    "score": 0,
                }
                
                # Try to extract name/company from title
                # (basic heuristics — refine later)
                if "by" in title.lower():
                    parts = title.split("by")
                    if len(parts) > 1:
                        lead["name"] = parts[-1].strip()[:100]
                
                all_leads.append(lead)
                print(f"     → {title[:60]}")
                
        except Exception as e:
            print(f"     ⚠ Error: {e}")

    print(f"\n📊 Phase 1 complete: {len(all_leads)} raw leads found")

    # Phase 2: Extract details from promising URLs
    print(f"\n🔍 Phase 2: Extracting details from top sources...")
    # Sort by likely relevance (heuristic: longer descriptions = more content)
    ranked = sorted(all_leads, key=lambda x: len(x.get("description", "")), reverse=True)
    top_urls = [l["source_url"] for l in ranked[:10] if l["source_url"] not in [
        "reddit.com", "twitter.com", "instagram.com", "tiktok.com",
        "facebook.com", "youtube.com", "pinterest.com"
    ]]
    
    details = scrape_details(top_urls, char_limit=6000)
    
    for detail in details:
        url = detail.get("url", "")
        content = detail.get("content", "")
        
        # Find the lead with this URL and enrich it
        for lead in all_leads:
            if lead["source_url"] == url:
                lead["extracted_content"] = content[:1500]
                lead["type"] = "company" if any(kw in content.lower() for kw in [
                    "company", "inc", "llc", "ltd", "business", "solutions", "software"
                ]) else "source"
                
                # Try to extract email
                import re
                emails = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', content)
                if emails:
                    lead["email"] = emails[0]
                    lead["notes"] += f"Email found: {emails[0]}. "
                
                # Score based on extracted info
                score = 30  # base
                if lead.get("name"):
                    score += 15
                if lead.get("email"):
                    score += 25
                if any(kw in content.lower() for kw in ["contact", "about", "team"]):
                    score += 10
                lead["score"] = min(score, 100)
                break

    print(f"   Enriched {len(details)} leads with extracted details")

    # Phase 3: Also run contact-specific queries
    print(f"\n📡 Phase 3: Running contact discovery queries...")
    for query in CONTACT_QUERIES:
        print(f"   → {query[:70]}...")
        try:
            result = web_search(query, limit=5)
            for item in result.get("data", {}).get("web", []):
                url = item.get("url", "")
                if url in seen_urls:
                    continue
                seen_urls.add(url)
                
                title = item.get("title", "")
                desc = item.get("description", "")
                
                # Check if this adds a new lead or enriches existing
                existing = next((l for l in all_leads if l["source_url"] == url), None)
                if existing:
                    existing["description"] = desc[:300]
                else:
                    all_leads.append({
                        "source_query": query,
                        "source_url": url,
                        "title": title,
                        "description": desc[:300],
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
            print(f"     ⚠ Error: {e}")

    # Deduplicate and sort by score
    seen = set()
    unique = []
    for lead in sorted(all_leads, key=lambda x: x.get("score", 0), reverse=True):
        key = lead["source_url"]
        if key not in seen:
            seen.add(key)
            unique.append(lead)

    # Trim to MAX_LEADS
    unique = unique[:MAX_LEADS]

    # Add summary stats
    summary = {
        "scan_date": datetime.now().isoformat(),
        "niche": TARGET_NICHE,
        "total_found": len(all_leads),
        "unique_leads": len(unique),
        "with_email": sum(1 for l in unique if l.get("email")),
        "with_name": sum(1 for l in unique if l.get("name")),
        "high_quality": sum(1 for l in unique if l.get("score", 0) >= 50),
    }

    output = {
        "summary": summary,
        "leads": unique,
    }

    # Write JSON
    with open(OUTPUT_FILE, "w") as f:
        json.dump(output, f, indent=2)
    print(f"\n💾 JSON written: {OUTPUT_FILE}")

    # Write CSV
    with open(OUTPUT_CSV, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=[
            "score", "type", "title", "name", "email", "website", "social",
            "source_url", "description", "notes", "found_date"
        ])
        writer.writeheader()
        for lead in unique:
            writer.writerow({k: lead.get(k, "") for k in writer.fieldnames})
    print(f"💾 CSV written: {OUTPUT_CSV}")

    # Print summary
    print(f"\n📊 LEAD GEN RESULTS")
    print(f"   Total raw:     {summary['total_found']}")
    print(f"   Unique leads:  {summary['unique_leads']}")
    print(f"   With email:    {summary['with_email']}")
    print(f"   With name:     {summary['with_name']}")
    print(f"   High quality:  {summary['high_quality']} (score ≥ 50)")
    print()
    print(f"   Top 5 leads:")
    for i, lead in enumerate(unique[:5], 1):
        print(f"   {i}. [{lead.get('score', 0)}] {lead.get('title', 'Untitled')[:70]}")
        if lead.get("name"):
            print(f"      Name: {lead['name']}")
        if lead.get("email"):
            print(f"      Email: {lead['email']}")
        if lead.get("source_url"):
            print(f"      URL: {lead['source_url'][:80]}")

    return output


if __name__ == "__main__":
    run()
