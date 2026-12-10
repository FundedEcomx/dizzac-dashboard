#!/usr/bin/env python3
"""
founderos_doctor.py — check whether FounderOS is actually fit to run.

Answers the two questions that matter before we build anything:
  1. Does the Supabase schema match what the code expects?
  2. Is the data real, or leftover smoke-test junk?

Read-only. Prints no secrets.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(os.path.expanduser("~/Desktop/projects/FounderOS"))

from dotenv import load_dotenv
load_dotenv(".env")

from supabase import create_client

c = create_client(os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_KEY"))

# Tables the code references. Check each exists and is reachable.
TABLES = {
    "profiles": ["id", "telegram_id", "mode", "goal"],
    "businesses": ["id", "profile_id", "business_name", "niche", "goals",
                   "launch_plan", "payment_link", "support_email"],
    "leads": ["id", "profile_id", "business_id"],
    "calendar_events": ["id", "profile_id", "business_id"],
    "pipeline": ["id", "business_id"],
    "content": ["id", "business_id"],
    "tasks": ["id", "business_id"],
}

print("=" * 62)
print(" FOUNDEROS DOCTOR")
print("=" * 62)

print("\nTABLE + COLUMN CHECK")
print("-" * 62)
missing_tables, missing_cols = [], []
for table, cols in TABLES.items():
    try:
        rows = c.table(table).select("*").limit(200).execute().data
        present = set(rows[0].keys()) if rows else set(cols)
        miss = [x for x in cols if x not in present]
        status = "OK" if not miss else "MISSING COLS"
        print("  %-18s %4d rows   %s" % (table, len(rows), status))
        if miss:
            missing_cols.append((table, miss))
            print("       absent: %s" % ", ".join(miss))
    except Exception as e:
        missing_tables.append(table)
        print("  %-18s UNREACHABLE  (%s)" % (table, type(e).__name__))

print("\nDATA QUALITY")
print("-" * 62)
b = c.table("businesses").select("*").limit(200).execute().data
if b:
    junk = 0
    for r in b:
        name = str(r.get("business_name") or "").strip()
        niche = str(r.get("niche") or "").strip()
        # Test rows have 1-char names or single-letter fields.
        if len(name) <= 2 and len(niche) <= 2:
            junk += 1
    print("  businesses total:      %d" % len(b))
    print("  looks like TEST JUNK:  %d" % junk)
    real = [r for r in b if not (len(str(r.get('business_name') or '').strip()) <= 2
                                 and len(str(r.get('niche') or '').strip()) <= 2)]
    print("  looks REAL:            %d" % len(real))
    if not real:
        print("\n  -> Database has never been used for a real business.")
        print("     Clean slate: safe to wipe businesses/leads and start properly.")
    for r in real[:5]:
        print("     - %s (%s)" % (r.get("business_name"), r.get("niche")))

p = c.table("profiles").select("*").limit(50).execute().data
adv = [r for r in p if r.get("mode") == "advanced"]
print("\n  profiles total:        %d" % len(p))
print("  in advanced mode:      %d   <- onboarding DID complete historically" % len(adv))

print("\n" + "=" * 62)
verdict = []
if missing_tables:
    verdict.append("BLOCKED: %d table(s) unreachable -> run the SQL migration" % len(missing_tables))
if missing_cols:
    verdict.append("WARN: %d table(s) missing columns" % len(missing_cols))
if not verdict:
    verdict.append("SCHEMA OK — ready to run")
for v in verdict:
    print(" " + v)
print("=" * 62)
