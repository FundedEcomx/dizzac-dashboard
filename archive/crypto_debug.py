#!/usr/bin/env python3
"""Crypto Monitor v3 - debug version"""
import json
import subprocess
import sys
from datetime import datetime, timezone

WATCHLIST = ["TAO", "ZEC", "STONK", "BOBO", "Axiom"]

# Just test first 3 queries
TEST_QUERIES = [
    ("web", "Bittensor TAO network activity development 2026"),
    ("web", "Zcash ZEC privacy narrative surge 2026"),
    ("web", "top memecoins gaining momentum 2026"),
]

class MCPSession:
    def __init__(self):
        self.proc = None
        self.next_id = 1
        self._start()
    
    def _start(self):
        self.proc = subprocess.Popen(
            [
                "/Users/DylansTemple/.hermes/hermes-agent/venv/bin/python",
                "-m", "agent.transports.hermes_tools_mcp_server"
            ],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        self._send({
            "jsonrpc": "2.0",
            "id": self.next_id,
            "method": "initialize",
            "params": {
                "protocolVersion": "2024-10-07",
                "capabilities": {},
                "clientInfo": {"name": "crypto-monitor", "version": "1.0"}
            }
        })
        self.next_id += 1
        self._read()
        self._send({
            "jsonrpc": "2.0",
            "method": "notifications/initialized",
            "params": {}
        })
    
    def _send(self, msg):
        self.proc.stdin.write(json.dumps(msg) + "\n")
        self.proc.stdin.flush()
    
    def _read(self):
        line = self.proc.stdout.readline()
        if not line:
            return None
        try:
            return json.loads(line)
        except:
            return None
    
    def call_tool(self, tool_name, arguments):
        msg = {
            "jsonrpc": "2.0",
            "id": self.next_id,
            "method": "tools/call",
            "params": {
                "name": tool_name,
                "arguments": arguments
            }
        }
        self.next_id += 1
        self._send(msg)
        result = self._read()
        print(f"DEBUG RAW RESULT: {json.dumps(result, indent=2)[:500]}", file=sys.stderr)
        
        # Try multiple extraction paths
        if result is None:
            return None
            
        # Path 1: content[0].text
        if "content" in result and result["content"]:
            for item in result["content"]:
                if item.get("type") == "text":
                    text = item.get("text", "")
                    print(f"DEBUG TEXT LENGTH: {len(text)}", file=sys.stderr)
                    print(f"DEBUG TEXT START: {text[:200]}", file=sys.stderr)
                    return text
        
        # Path 2: result directly
        if "result" in result:
            print(f"DEBUG HAS RESULT KEY: {type(result['result'])}", file=sys.stderr)
            return result["result"]
        
        return None
    
    def close(self):
        if self.proc:
            self.proc.terminate()
            self.proc.wait()

print("🚀 Crypto Monitor starting", flush=True)

session = MCPSession()

for i, (qtype, q) in enumerate(TEST_QUERIES, 1):
    print(f"\n[{i}] ({qtype}) {q}", flush=True)
    try:
        result_text = session.call_tool("web_search", {"query": q, "limit": 3})
        
        if result_text:
            print(f"RESULT TEXT TYPE: {type(result_text)}", file=sys.stderr)
            print(f"RESULT TEXT LEN: {len(result_text) if result_text else 0}", file=sys.stderr)
            
            try:
                data = json.loads(result_text)
                items = data.get("data", {}).get("web", [])
                print(f"FOUND {len(items)} ITEMS", file=sys.stderr)
                
                for item in items[:2]:
                    title = item.get("title", "")
                    desc = item.get("description", "")
                    url = item.get("url", "")
                    print(f"  TITLE: {title[:80]}", file=sys.stderr)
                    print(f"  URL: {url}", file=sys.stderr)
                    print(f"  DESC: {desc[:100]}", file=sys.stderr)
            except Exception as e:
                print(f"  PARSE ERROR: {e}", file=sys.stderr)
                print(f"  RAW: {result_text[:200] if result_text else 'None'}", file=sys.stderr)
    except Exception as e:
        print(f"  ERROR: {e}", file=sys.stderr)

session.close()
print("\nDone", flush=True)
