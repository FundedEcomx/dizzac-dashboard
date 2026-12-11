#!/usr/bin/env python3
"""
Search proxy for the Dizzac dashboard.

Two jobs, both with CORS so a page served from GitHub Pages can call it:

  GET  /v1/models          -> passthrough to Ollama (chat still works locally)
  POST /v1/chat/completions
      Same contract as Ollama, but if the request has "web": true it runs a
      Tavily search first and appends a system message containing the
      retrieved passages, then calls Ollama. The response gains a
      "web_sources" array so the UI can show where the answer came from.

  GET  /health            -> {"ok": true, "tavily": bool, "ollama": bool}

Run:  python3 search_proxy.py     (listens on 0.0.0.0:11436)
Tavily key: TAVILY_API_KEY env var, or taken from ~/Desktop/projects/FounderOS/.env
"""
import json
import os
import re
import urllib.request
import urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

OLLAMA = "http://127.0.0.1:11434"
PROXY_PORT = 11436
ENV_FILE = os.path.expanduser("~/Desktop/projects/FounderOS/.env")


def tavily_key():
    k = os.environ.get("TAVILY_API_KEY")
    if k:
        return k.strip()
    try:
        with open(ENV_FILE) as f:
            for line in f:
                if line.strip().startswith("TAVILY_API_KEY="):
                    return line.split("=", 1)[1].strip().strip('"').strip("'")
    except OSError:
        pass
    return None


def tavily_search(query, max_results=5):
    key = tavily_key()
    if not key:
        raise RuntimeError("TAVILY_API_KEY not set")
    payload = {
        "query": query,
        "max_results": max_results,
        "search_depth": "advanced",
        "include_answer": True,
    }
    req = urllib.request.Request(
        "https://api.tavily.com/search",
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": "Bearer " + key},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=25) as r:
        d = json.loads(r.read())
    out = []
    for res in d.get("results", []):
        out.append({
            "title": res.get("title", ""),
            "url": res.get("url", ""),
            "content": (res.get("content") or "").strip(),
        })
    return {"answer": d.get("answer") or "", "results": out}


def ollama_chat(body, timeout=180):
    req = urllib.request.Request(
        OLLAMA + "/v1/chat/completions",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read())


class Handler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def log_message(self, format, *args):
        pass

    def _send(self, code, obj):
        raw = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self._cors()
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            ollama_up = tavily_up = False
            try:
                urllib.request.urlopen(OLLAMA + "/api/tags", timeout=2)
                ollama_up = True
            except Exception:
                pass
            tavily_up = bool(tavily_key())
            self._send(200, {"ok": True, "ollama": ollama_up, "tavily": tavily_up})
            return
        if self.path.startswith("/v1/models"):
            try:
                req = urllib.request.Request(OLLAMA + self.path)
                with urllib.request.urlopen(req, timeout=5) as r:
                    self._send(200, json.loads(r.read()))
            except Exception as e:
                self._send(502, {"error": "Ollama unreachable: " + str(e)})
            return
        self._send(404, {"error": "not found"})

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length) if length else b"{}"
        try:
            body = json.loads(raw)
        except Exception:
            self._send(400, {"error": "invalid json"})
            return

        if self.path != "/v1/chat/completions":
            self._send(404, {"error": "not found"})
            return

        if not body.get("web"):
            # plain passthrough: identical behaviour to before
            try:
                self._send(200, ollama_chat(body))
            except urllib.error.HTTPError as e:
                self._send(e.code, json.loads(e.read() or b"{}"))
            except Exception as e:
                self._send(502, {"error": "Ollama unreachable: " + str(e)})
            return

        # --- web path ---
        messages = body.get("messages") or []
        user_turns = [m for m in messages if m.get("role") == "user"]
        query = user_turns[-1]["content"] if user_turns else ""
        if not query:
            self._send(400, {"error": "no user message"})
            return

        try:
            search = tavily_search(query, max_results=int(body.get("max_results") or 5))
        except Exception as e:
            self._send(200, {
                "choices": [{"message": {"content":
                    "I couldn't search the web right now (%s). Answer from what I already know, and say so." % e}}],
                "web_sources": [],
            })
            return

        sources = search["results"]
        if not sources:
            self._send(200, {
                "choices": [{"message": {"content":
                    "No useful sources came back for that. I don't want to guess — tell me the specific thing you need."}}],
                "web_sources": [],
            })
            return

        ctx_lines = []
        for i, s in enumerate(sources, 1):
            ctx_lines.append("[%d] %s\n%s\n%s" % (i, s["title"], s["url"], s["content"][:1800]))
        ctx = "\n\n".join(ctx_lines)

        sys_msg = {
            "role": "system",
            "content": (
                "You are answering using ONLY the retrieved sources below. "
                "Cite them as [1], [2] etc. next to claims. "
                "If the sources don't contain the answer, say plainly that you couldn't find it "
                "and what you'd need. Do not invent scores, prices, dates or facts. "
                "Be concise and concrete.\n\nSOURCES:\n" + ctx
            ),
        }
        new_body = dict(body)
        new_body["messages"] = [sys_msg] + [m for m in messages if m.get("role") != "system"]
        new_body.pop("web", None)
        new_body.pop("max_results", None)

        try:
            result = ollama_chat(new_body)
        except urllib.error.HTTPError as e:
            self._send(e.code, json.loads(e.read() or b"{}"))
            return
        except Exception as e:
            self._send(502, {"error": "Ollama unreachable: " + str(e)})
            return

        result["web_sources"] = [{"title": s["title"], "url": s["url"]} for s in sources]

        # Reasoning models (gemma4 etc.) can spend the whole budget thinking and
        # return an empty content with finish_reason=length. Retry once without
        # the thinking cap by asking for a brief answer, otherwise tell the user.
        msg = result.get("choices", [{}])[0].get("message", {})
        if not (msg.get("content") or "").strip():
            retry_body = dict(new_body)
            retry_body["messages"] = new_body["messages"] + [
                {"role": "user", "content": "Answer in under 60 words using only the sources. Start now."}
            ]
            retry_body.pop("max_tokens", None)
            try:
                result = ollama_chat(retry_body, timeout=180)
                result["web_sources"] = [{"title": s["title"], "url": s["url"]} for s in sources]
                msg2 = result.get("choices", [{}])[0].get("message", {})
                if not (msg2.get("content") or "").strip():
                    result["choices"][0]["message"]["content"] = (
                        "I found sources but the model wouldn't produce an answer. "
                        "Try asking a narrower question, or turn off Search web."
                    )
            except Exception:
                result["choices"][0]["message"]["content"] = (
                    "I found sources but the model failed to answer. Try again or turn off Search web."
                )

        self._send(200, result)


if __name__ == "__main__":
    print("search proxy on http://0.0.0.0:%d -> %s" % (PROXY_PORT, OLLAMA))
    print("  tavily:", "yes" if tavily_key() else "NO - set TAVILY_API_KEY")
    ThreadingHTTPServer(("0.0.0.0", PROXY_PORT), Handler).serve_forever()