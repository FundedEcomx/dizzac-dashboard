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

echo ""
echo "Status:"
curl -s -m 2 http://127.0.0.1:11435/v1/models >/dev/null 2>&1 && echo "   ✓ chat proxy up" || echo "   ✗ chat proxy down"
curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 && echo "   ✓ ollama up" || echo "   ✗ ollama down"
echo ""
echo "Open the dashboard > Chat tab."