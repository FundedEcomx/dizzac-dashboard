#!/bin/bash
# Search proxy: Tavily -> Ollama. Lets the dashboard chat do real web searches.
# Also serves /v1/chat/completions without search (passthrough) when web=false.
cd "$(dirname "$0")"
if ! curl -s -m 2 http://127.0.0.1:11436/health >/dev/null 2>&1; then
  echo "Starting search proxy on :11436..."
  python3 search_proxy.py >/tmp/search_proxy.log 2>&1 &
  sleep 1
else
  echo "search proxy already on :11436"
fi
echo ""
curl -s -m 2 http://127.0.0.1:11436/health && echo ""
echo "Chat in the dashboard now uses this. 'Search web' toggles Tavily on/off."
