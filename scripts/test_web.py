#!/usr/bin/env python3
import sys
sys.path.insert(0, '/Users/DylansTemple/.hermes/hermes-agent')
from tools.web_tools import web_search_tool
import json
raw = web_search_tool(query='crypto news today', limit=3)
print(raw[:1000])
