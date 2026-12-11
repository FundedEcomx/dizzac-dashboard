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

# serve the dashboard so the phone can open it on the LAN
if ! curl -s -m 2 http://127.0.0.1:8931/dashboard.html >/dev/null 2>&1; then
  python3 -m http.server 8931 --bind 0.0.0.0 >/tmp/dashboard_serve.log 2>&1 &
  echo "   dashboard server started (pid $!) on :8931"
else
  echo "   dashboard server already running on :8931"
fi

sleep 1
echo ""
echo "Status:"
curl -s -m 2 http://127.0.0.1:11435/v1/models >/dev/null 2>&1 && echo "   ✓ chat proxy up" || echo "   ✗ chat proxy down"
curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 && echo "   ✓ ollama up" || echo "   ✗ ollama down"
echo ""
echo ""
echo "Dashboard (any device):"
echo "   Local:   http://127.0.0.1:8931/dashboard.html"
echo "   Phone:   http://<this-Mac's-LAN-IP>:8931/dashboard.html   (same Wi-Fi)"
echo "   Cloud:   https://fundedecomx.github.io/dizzac-dashboard/dashboard.html  (no chat there)"
echo ""
echo "Chat needs the Mac on the same Wi-Fi as the phone, with this script running."
echo "The dashboard page on 8931 is what the phone should open for chat to work."
