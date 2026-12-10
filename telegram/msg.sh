#!/bin/bash
# Simple shell script to send Telegram message
# Uses curl directly - no Python -c needed

BOT_TOKEN="8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg"
CHAT_ID="996815240"
MSG_FILE="/tmp/crypto_msg.txt"

# Read message and escape for JSON
MSG=$(cat "$MSG_FILE" | python3 -c "
import sys, json
print(json.dumps(sys.stdin.read()))
" 2>/dev/null)

if [ -z "$MSG" ]; then
    echo "FAILED: Could not read message"
    exit 1
fi

# Send via curl
RESPONSE=$(curl -s -X POST "https://api.telegram.org/bot${BOT_TOKEN}/sendMessage" \
  -H "Content-Type: application/json" \
  -d "{\"chat_id\": ${CHAT_ID}, \"text\": ${MSG}, \"parse_mode\": \"Markdown\"}")

echo "$RESPONSE" | python3 -c "
import sys, json
d = json.loads(sys.stdin.read())
if d.get('ok'):
    print(f'SUCCESS: message_id={d[\"result\"][\"message_id\"]}')
else:
    print(f'FAILED: {d.get(\"error_code\")}: {d.get(\"description\")}')
" 2>/dev/null
