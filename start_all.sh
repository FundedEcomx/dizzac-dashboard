#!/bin/bash
# Start everything the dashboard needs: Ollama + chat proxy.
# Run this once, leave the terminal windows open (or use start_chat.sh for just chat).
cd "$(dirname "$0")"
echo "== Starting Ollama (local model server) =="
if ! curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
  ollama serve >/tmp/ollama.log 2>&1 &
  echo "   ollama serve started (pid $!)"
else
  echo "   ollama already running"
fi
sleep 2

echo "== Starting search proxy (Tavily -> Ollama; chat passthrough when web=false) =="
if ! curl -s -m 2 http://127.0.0.1:11436/health >/dev/null 2>&1; then
  python3 search_proxy.py >/tmp/search_proxy.log 2>&1 &
  echo "   search_proxy started (pid $!)"
else
  echo "   search_proxy already running on :11436"
fi

sleep 1
echo ""
echo "Status:"
curl -s -m 2 http://127.0.0.1:11436/health >/dev/null 2>&1 && echo "   ✓ search proxy up" || echo "   ✗ search proxy down"
curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 && echo "   ✓ ollama up" || echo "   ✗ ollama down"
echo ""
echo "Dashboard > Chat: toggle 'Search web' to use real-time sources."
echo ""
echo "Now open the dashboard > Chat tab."
