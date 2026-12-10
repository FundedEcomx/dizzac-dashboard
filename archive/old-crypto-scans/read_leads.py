#!/usr/bin/env python3
import json
with open("/Users/DylansTemple/Desktop/Dizzac-Workspace/leads/latest_leads.json") as f:
    data = json.load(f)
s = data['summary']
print(f"Date: {s['scan_date']}")
print(f"Niche: {s['niche']}")
print(f"Total leads: {s['unique_leads']}")
print(f"With email: {s['with_email']}")
print(f"With name: {s['with_name']}")
print(f"High quality: {s['high_quality']}")
print()
print("TOP 10 LEADS:")
for i, lead in enumerate(data['leads'][:10], 1):
    print(f"{i}. [{lead.get('score', 0)}] {lead.get('title', 'Untitled')[:80]}")
    if lead.get('name'):
        print(f"   Name: {lead['name']}")
    if lead.get('email'):
        print(f"   Email: {lead['email']}")
    if lead.get('source_url'):
        print(f"   URL: {lead['source_url'][:80]}")
