#!/usr/bin/env python3
import sys, os, json

# Use the hermes-agent venv python directly
venv_python = "/Users/DylansTemple/.hermes/hermes-agent/venv/bin/python3"

# Write a script that the venv python will run
script = '''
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
'''

script_path = "/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/_test_ws.py"
with open(script_path, "w") as f:
    f.write(script)

import subprocess
result = subprocess.run(
    [venv_python, script_path],
    capture_output=True, text=True, timeout=30,
    env={**os.environ, "PYTHONPATH": "/Users/DylansTemple/.hermes/hermes-agent"}
)
print("STDOUT:", result.stdout)
print("STDERR:", result.stderr[:500] if result.stderr else "")
print("RC:", result.returncode)
