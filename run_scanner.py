#!/usr/bin/env python3
"""Run the lead gen scanner and print results."""
import sys
sys.path.insert(0, "/Users/DylansTemple/Desktop/Dizzac-Workspace")
from lead_gen.scanner import run

result = run()
print("\n---LEADSCAN_START---")
print(f"LEAD GEN SCAN COMPLETE")
print(f"Date: {result['summary']['scan_date']}")
print(f"Niche: {result['summary']['niche']}")
print(f"Total leads: {result['summary']['unique_leads']}")
print(f"With email: {result['summary']['with_email']}")
print(f"High quality: {result['summary']['high_quality']}")
print()
print("TOP LEADS:")
for i, lead in enumerate(result['leads'][:10], 1):
    print(f"{i}. [{lead.get('score', 0)}] {lead.get('title', 'Untitled')[:80]}")
    if lead.get("name"):
        print(f"   Name: {lead['name']}")
    if lead.get("email"):
        print(f"   Email: {lead['email']}")
    if lead.get("source_url"):
        print(f"   URL: {lead['source_url'][:80]}")
print("---LEADSCAN_END---")
