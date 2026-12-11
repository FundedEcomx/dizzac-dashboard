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

echo "== Starting chat proxy (lets the dashboard talk to Ollama) =="
if ! curl -s -m 2 http://127.0.0.1:11435/v1/models >/dev/null 2>&1; then
  python3 chat_proxy.py >/tmp/chat_proxy.log 2>&1 &
  echo "   chat_proxy started (pid $!)"
else
  echo "   chat_proxy already running on :11435"
fi

sleep 1
echo ""
echo "Status:"
curl -s -m 2 http://127.0.0.1:11435/v1/models >/dev/null 2>&1 && echo "   ✓ chat proxy up" || echo "   ✗ chat proxy down"
curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 && echo "   ✓ ollama up" || echo "   ✗ ollama down"
echo ""
echo "Now open the dashboard > Chat tab."
echo ""
echo "Now open the dashboard > Chat tab."
