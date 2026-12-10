# Restoring this backup

The CSVs are for spreadsheet inspection. To restore into Supabase, use the
JSON files:

```python
import json, os
from dotenv import load_dotenv; load_dotenv('.env')
from supabase import create_client
c = create_client(os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_KEY'))
for name in os.listdir('.'):
    if name.endswith('.json') and name not in ('MANIFEST.json',):
        rows = json.load(open(name))
        for r in rows:
            r.pop('id', None)
            c.table(name[:-5]).insert(r).execute()
```

NOTE: `id` is stripped so Postgres generates fresh UUIDs and you do not
collide with existing rows. Secret fields are redacted, so OAuth tokens
must be re-authorised rather than restored.
