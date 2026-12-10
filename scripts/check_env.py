#!/usr/bin/env python3
import os
for k, v in os.environ.items():
    if 'TELEGRAM' in k.upper() or 'HERMES' in k.upper() or 'BOT' in k.upper():
        val = v if len(v) < 30 else v[:20] + '...'
        print(f"{k}={val}")
print("---")
print("All env vars with TOKEN:", [k for k in os.environ if 'TOKEN' in k.upper()])
