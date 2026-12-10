#!/usr/bin/env python3
"""Check Python version and Hermes tools availability."""
import sys
print(f"Python: {sys.version}")
print(f"Executable: {sys.executable}")

try:
    from hermes_tools import web_search
    print("hermes_tools.web_search: OK")
except Exception as e:
    print(f"hermes_tools.web_search: FAILED - {e}")

try:
    import json
    print("json: OK")
except Exception as e:
    print(f"json: FAILED - {e}")
