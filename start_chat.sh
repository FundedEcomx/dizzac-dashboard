#!/bin/bash
# Starts Ollama + the proxy so the dashboard chat works.
# Usage: ./start_chat.sh
cd "$(dirname "$0")"

# start ollama if not running
if ! curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
  echo "Starting Ollama..."
  ollama serve >/tmp/ollama.log 2>&1 &
  sleep 3
fi

# start proxy if not running
if ! curl -s -m 2 http://127.0.0.1:11435/health >/dev/null 2>&1; then
  echo "Starting chat proxy on :11435..."
  python3 chat_proxy.py >/tmp/chat_proxy.log 2>&1 &
  sleep 1
fi

echo "Done. Open the dashboard and go to the Chat tab."
