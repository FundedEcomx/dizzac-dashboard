import urllib.request, json, re

with open("/tmp/crypto_alert.txt", "r") as f:
    alert = f.read()

# Escape markdown-special characters that could cause 400
# Telegram Markdown v1: *, _, [, ], (, ), ~, `
# We use parse_mode="Markdown" so escape these in the text
def escape_md(text):
    text = text.replace("\\", "\\\\")
    text = text.replace("*", "\\*")
    text = text.replace("_", "\\_")
    text = text.replace("[", "\\[")
    text = text.replace("]", "\\]")
    text = text.replace("(", "\\(")
    text = text.replace(")", "\\)")
    text = text.replace("~", "\\~")
    text = text.replace("`", "\\`")
    return text

alert_escaped = escape_md(alert)

data = json.dumps({"chat_id": 996815240, "text": alert_escaped, "parse_mode": "Markdown"}).encode()
req = urllib.request.Request(
    "https://api.telegram.org/bot8961689006:AAESr3Sj_WGc8GWHkCICLTyGzJroQJSwDFg/sendMessage",
    data=data,
    headers={"Content-Type": "application/json"}
)
try:
    with urllib.request.urlopen(req, timeout=15) as resp:
        result = json.loads(resp.read().decode())
        if result.get("ok"):
            print(f"OK msg_id={result['result']['message_id']}")
        else:
            print(f"FAIL: {result.get('description', 'unknown')}")
except Exception as e:
    print(f"Error: {e}")
