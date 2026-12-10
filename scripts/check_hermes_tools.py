#!/usr/bin/env python3
import sys
sys.path.insert(0, "/Users/DylansTemple/.hermes/hermes-agent/venv/lib/python3.11/site-packages")
import hermes_tools
print("hermes_tools available:", hasattr(hermes_tools, "web_search"))
print("Location:", hermes_tools.__file__ if hasattr(hermes_tools, "__file__") else "n/a")
