#!/usr/bin/env python3
"""
founderos_backup.py — export every FounderOS table to JSON + CSV.

Runs entirely against the Supabase REST API using the secret key already in
.env. No CLI, no Docker, no pg_dump needed.

Why this exists: free Supabase projects have no point-in-time restore, so the
only safe backup is one you make yourself BEFORE wiping test data.

Read-only. Prints row counts, never row contents.
"""
import csv
import json
import os
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.expanduser("~/Desktop/projects/FounderOS")
ENV = os.path.join(ROOT, ".env")
OUT = os.path.expanduser(
    "~/Desktop/Dizzac-Workspace/backups/founderos-%s" % time.strftime("%Y%m%d-%H%M%S"))

sys.path.insert(0, ROOT)
os.chdir(ROOT)
from dotenv import load_dotenv
load_dotenv(".env")
from supabase import create_client

URL = os.getenv("SUPABASE_URL")
KEY = os.getenv("SUPABASE_KEY")

TABLES = [
    "profiles", "businesses", "leads", "deals", "offers", "proposals",
    "invoices", "calendar_events", "content_library", "websites",
    "email_campaigns", "scheduled_emails", "scheduled_notifications",
    "chat_history", "support_tickets", "support_messages", "feedback",
    "business_progress", "beta_applications", "github_accounts",
    "gmail_accounts",
]

# Columns that must NEVER be written to a plaintext backup on disk.
SECRET_FIELDS = {"access_token", "refresh_token", "password", "api_key",
                 "secret", "token", "client_secret"}

os.makedirs(OUT, exist_ok=True)
os.makedirs(os.path.join(OUT, "csv"), exist_ok=True)

client = create_client(URL, KEY)
manifest = {"created": time.strftime("%Y-%m-%d %H:%M:%S"),
            "project_url": URL, "tables": {}, "redacted_fields": {}}

print("=" * 60)
print(" FOUNDEROS BACKUP")
print("=" * 60)
print(" -> %s\n" % OUT)

total = 0
for t in TABLES:
    try:
        rows = client.table(t).select("*").limit(100000).execute().data
    except Exception as e:
        print("  %-26s FAILED (%s)" % (t, type(e).__name__))
        manifest["tables"][t] = {"status": "error", "error": type(e).__name__}
        continue

    # Redact secrets — a plaintext token on disk is a liability, and these
    # OAuth rows are test leftovers that are being deleted anyway.
    redacted = set()
    for r in rows:
        for k in list(r.keys()):
            if k.lower() in SECRET_FIELDS and r[k]:
                r[k] = "<<REDACTED>>"
                redacted.add(k)

    with open(os.path.join(OUT, "%s.json" % t), "w") as f:
        json.dump(rows, f, indent=2, default=str)

    if rows:
        cols = sorted(rows[0].keys())
        with open(os.path.join(OUT, "csv", "%s.csv" % t), "w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=cols)
            w.writeheader()
            w.writerows(rows)

    manifest["tables"][t] = {"status": "ok", "rows": len(rows),
                             "columns": sorted(rows[0].keys()) if rows else []}
    if redacted:
        manifest["redacted_fields"][t] = sorted(redacted)

    total += len(rows)
    note = "  [redacted: %s]" % ", ".join(sorted(redacted)) if redacted else ""
    print("  %-26s %5d rows%s" % (t, len(rows), note))

with open(os.path.join(OUT, "MANIFEST.json"), "w") as f:
    json.dump(manifest, f, indent=2)

# A restore helper, so the backup is actually usable.
with open(os.path.join(OUT, "RESTORE-HOWTO.md"), "w") as f:
    f.write(
        "# Restoring this backup\n\n"
        "The CSVs are for spreadsheet inspection. To restore into Supabase, use the\n"
        "JSON files:\n\n"
        "```python\n"
        "import json, os\n"
        "from dotenv import load_dotenv; load_dotenv('.env')\n"
        "from supabase import create_client\n"
        "c = create_client(os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_KEY'))\n"
        "for name in os.listdir('.'):\n"
        "    if name.endswith('.json') and name not in ('MANIFEST.json',):\n"
        "        rows = json.load(open(name))\n"
        "        for r in rows:\n"
        "            r.pop('id', None)\n"
        "            c.table(name[:-5]).insert(r).execute()\n"
        "```\n\n"
        "NOTE: `id` is stripped so Postgres generates fresh UUIDs and you do not\n"
        "collide with existing rows. Secret fields are redacted, so OAuth tokens\n"
        "must be re-authorised rather than restored.\n")

print("\n" + "=" * 60)
print(" %d rows across %d tables -> %s" % (total, len(manifest["tables"]), OUT))
print("=" * 60)
size = sum(os.path.getsize(os.path.join(dp, f))
           for dp, _, fs in os.walk(OUT) for f in fs)
print(" size: %.1f KB" % (size / 1024))
print(" Secrets redacted: %s" % (manifest["redacted_fields"] or "none needed"))
