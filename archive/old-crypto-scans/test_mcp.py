#!/usr/bin/env python3
"""Test MCP server communication"""
import json
import subprocess
import sys

# MCP protocol: initialize -> tools/list -> tools/call
# The server expects JSON-RPC 2.0 messages on stdin

messages = [
    # Initialize
    {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {
        "protocolVersion": "2024-10-07",
        "capabilities": {},
        "clientInfo": {"name": "test", "version": "1.0"}
    }},
    # Initialized notification
    {"jsonrpc": "2.0", "method": "notifications/initialized", "params": {}},
    # Tools list
    {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}},
]

input_data = "\n".join(json.dumps(m) for m in messages)
payload = input_data.encode()

proc = subprocess.run(
    [
        "/Users/DylansTemple/.hermes/hermes-agent/venv/bin/python",
        "-m", "agent.transports.hermes_tools_mcp_server",
        "--verbose"
    ],
    input=payload,
    capture_output=True,
    timeout=30
)

print("RETURN CODE:", proc.returncode)
print("\n=== STDOUT ===")
print(proc.stdout.decode()[:2000] if proc.stdout else "empty")
print("\n=== STDERR ===")
print(proc.stderr.decode()[:2000] if proc.stderr else "empty")
