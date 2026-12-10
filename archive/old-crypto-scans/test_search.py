#!/usr/bin/env python3
"""Test web_search directly"""
import json
import subprocess

payload = json.dumps({
    "name": "web_search",
    "arguments": {"query": "Bitcoin price surge March 2026", "limit": 3}
}).encode()

proc = subprocess.run(
    [
        "/Users/DylansTemple/.hermes/hermes-agent/venv/bin/python",
        "-m", "agent.transports.hermes_tools_mcp_server"
    ],
    input=payload,
    capture_output=True,
    timeout=30
)

print("RETURN CODE:", proc.returncode)
print("STDOUT:", proc.stdout[:500] if proc.stdout else "empty")
print("STDERR:", proc.stderr[:500] if proc.stderr else "empty")
