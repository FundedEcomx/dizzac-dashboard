#!/usr/bin/env python3
"""
Local proxy so the dashboard (file:// or GitHub Pages) can talk to Ollama.
Ollama doesn't send CORS headers; this does, and forwards /v1/chat/completions.
Run:  python3 chat_proxy.py   (listens on http://127.0.0.1:11435)
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json, urllib.request, urllib.error

OLLAMA = "http://127.0.0.1:11434"
PROXY_PORT = 11435

class Handler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def log_message(self, *a):
        pass  # quiet

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        # health / model list passthrough
        if self.path.startswith("/v1/models") or self.path == "/health":
            try:
                req = urllib.request.Request(OLLAMA + self.path)
                with urllib.request.urlopen(req, timeout=5) as r:
                    body = r.read()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self._cors()
                self.end_headers()
                self.wfile.write(body)
            except Exception as e:
                self.send_response(502)
                self.send_header("Content-Type", "application/json")
                self._cors()
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e)}).encode())
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        if self.path != "/v1/chat/completions":
            self.send_response(404)
            self.end_headers()
            return
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length) if length else b"{}"
        try:
            req = urllib.request.Request(
                OLLAMA + "/v1/chat/completions",
                data=raw,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=180) as r:
                body = r.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._cors()
            self.end_headers()
            self.wfile.write(body)
        except urllib.error.HTTPError as e:
            self.send_response(e.code)
            self.send_header("Content-Type", "application/json")
            self._cors()
            self.end_headers()
            self.wfile.write(e.read())
        except Exception as e:
            self.send_response(502)
            self.send_header("Content-Type", "application/json")
            self._cors()
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Ollama unreachable: " + str(e)}).encode())

if __name__ == "__main__":
    print(f"chat proxy on http://127.0.0.1:{PROXY_PORT} -> {OLLAMA}")
    # Bind 0.0.0.0 so phones on the same Wi-Fi can reach it (127.0.0.1 = laptop only)
    ThreadingHTTPServer(("0.0.0.0", PROXY_PORT), Handler).serve_forever()
