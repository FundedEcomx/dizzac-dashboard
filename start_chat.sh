#!/bin/bash
# Start Ollama + the search proxy so the dashboard chat works (with web search).
# Usage: ./start_chat.sh
cd "$(dirname "$0")"

# start ollama if not running
if ! curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
  echo "Starting Ollama..."
  ollama serve >/tmp/ollama.log 2>&1 &
  sleep 3
fi

# start the passthrough chat proxy on :11435
if ! curl -s -m 2 http://127.0.0.1:11435/v1/models >/dev/null 2>&1; then
  echo "Starting chat proxy on :11435..."
  python3 chat_proxy.py >/tmp/chat_proxy.log 2>&1 &
  sleep 1
fi

# serve the dashboard locally so the phone can open it on the LAN
if ! curl -s -m 2 http://127.0.0.1:8931/dashboard.html >/dev/null 2>&1; then
  python3 -m http.server 8931 --bind 0.0.0.0 >/tmp/dashboard_serve.log 2>&1 &
  echo "   dashboard server started (pid $!) on :8931"
fi

echo ""
echo "Status:"
curl -s -m 2 http://127.0.0.1:11435/v1/models >/dev/null 2>&1 && echo "   ✓ chat proxy up" || echo "   ✗ chat proxy down"
curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 && echo "   ✓ ollama up" || echo "   ✗ ollama down"
echo ""
echo "Open the dashboard > Chat tab."