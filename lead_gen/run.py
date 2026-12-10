#!/usr/bin/env python3
"""Wrapper to run lead gen scanner and send results to Telegram."""
import sys
import os

# Add workspace to path
sys.path.insert(0, "/Users/DylansTemple/Desktop/Dizzac-Workspace")

# The lead gen scanner uses hermes_tools, so it must run inside Hermes
# This script just calls it and prints the results
from lead_gen_scanner import run

if __name__ == "__main__":
    result = run()
    
    # Print summary for the output file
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
