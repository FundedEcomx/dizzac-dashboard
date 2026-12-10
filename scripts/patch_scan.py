#!/usr/bin/env python3
import json, sys, subprocess

VENV_PY = "/Users/DylansTemple/.hermes/hermes-agent/venv/bin/python3"
SCRIPT = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/log_web_search.py"

# Patch the script to write results to a file instead of returning JSON string
patch_code = '''
import json as _json
results_copy = list(all_results)
with open("/tmp/crypto_raw_results.json", "w") as f:
    _json.dump(results_copy, f, indent=2)
print(f"WROTE {len(results_copy)} results to /tmp/crypto_raw_results.json")
'''

with open(SCRIPT, "r") as f:
    original = f.read()

if "WROTE" not in original:
    modified = original.replace(
        'print("DONE")',
        patch_code + '\nprint("DONE")'
    )
    with open(SCRIPT, "w") as f:
        f.write(modified)
    print("Patched script to write results")
else:
    print("Already patched")
