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

# start the search proxy on :11436 (Tavily -> Ollama). This is what the dashboard chat uses.
if ! curl -s -m 2 http://127.0.0.1:11436/health >/dev/null 2>&1; then
  echo "Starting search proxy on :11436..."
  python3 search_proxy.py >/tmp/search_proxy.log 2>&1 &
  sleep 1
fi

echo ""
echo "Status:"
curl -s -m 2 http://127.0.0.1:11436/health >/dev/null 2>&1 && echo "   ✓ search proxy up (search web works)" || echo "   ✗ search proxy down"
curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 && echo "   ✓ ollama up" || echo "   ✗ ollama down"
echo ""
echo "Open the dashboard > Chat tab. Tick 'Search web' to get live sources."