#!/bin/bash
# Extract token and send greeting
TOKEN=$(sed -n 's/^TELEGRAM_BOT_TOKEN=\(.*\)/\1/p' /Users/DylansTemple/.hermes/.env | head -1)
if [ -z "$TOKEN" ]; then
    echo "No token found"
    exit 1
fi
echo "Token length: ${#TOKEN}"

MSG="GM
Wednesday 30 Sep 2026

HIGH ROI TODAY
• **Shift day — 6am at Asda.** Train 5:29am, boots + high-vis + gloves + hat + 2L water. Smoothie 1500 cal. OT if offered. Post-shift gym if energy holds.
• **PT course — Module 4 tonight.** Unit 1, 3 of 9 done, 6 to go. End of September target is tight. One module this evening after shift = 1-2 hrs. Knock it out and you're at 4/9.
• **Crypto — overnight scan landed 10 findings at 23:31.** TAO AI infrastructure narrative + ETF pending is the one to watch. ZEC privacy re-igniting. TON Telegram integration. RWA tokenized treasuries. Skim the alerts.log when you wake up properly — TAO is the flag to follow today.

MEDIUM ROI
• **Meal prep check.** Batch cook was Sunday/Monday. If it's done, pack tonight for Thursday shift. If not, sort it now — beef + rice + cheese + veg, 3-4 days.
• **Pack food tonight for tomorrow (Thursday).** Same routine as Tuesday night.

LOW ROI
• Bike lock check, gear ready by the door. Bed by midnight.

First move: Pack tonight's food for Thursday shift, then crack open Module 4 after you get back from the shift at 3pm."

# Escape for JSON
MSG_ESCAPED=$(python3 -c "import json,sys; print(json.dumps(sys.argv[1]))" "$MSG")

curl -s -X POST "https://api.telegram.org/bot${TOKEN}/sendMessage" \
    -H "Content-Type: application/json" \
    -d "{\"chat_id\": \"996815240\", \"text\": ${MSG_ESCAPED}, \"parse_mode\": \"Markdown\"}" | python3 -c "import json,sys; d=json.load(sys.stdin); print('OK' if d.get('ok') else 'FAIL: '+d.get('description','?'))"
