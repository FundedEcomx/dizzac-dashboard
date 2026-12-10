
import sys, json
sys.path.insert(0, "/Users/DylansTemple/.hermes/hermes-agent")

from hermes_agent.tools.registry import discover_tools

tools = discover_tools(logger=None)
for t in tools:
    if t.name == "web_search":
        print(f"FOUND:{t.name}")
        try:
            result = t.call(query="Bitcoin price today", limit=2)
            print(json.dumps(result, indent=2, default=str)[:500])
        except Exception as e:
            print(f"CALL_ERROR:{e}")
        break
else:
    print("NOT_FOUND")
