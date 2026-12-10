#!/usr/bin/env python3
"""
Crypto Narrative Monitor — scans crypto news every 30 minutes.
Sends one clean Telegram message per scan when something's worth knowing.
Timestamped. Clear. No fluff.
"""

import os
import re
from datetime import datetime
from pathlib import Path

WORKSPACE = Path("/Users/DylansTemple/Desktop/Dizzac-Workspace")
ALERTS_LOG = WORKSPACE / "scripts" / "alerts.log"
SCRIPTS_DIR = WORKSPACE / "scripts"

# --- Telegram ---
TELEGRAM_BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
TELEGRAM_CHAT_ID = "996815240"

# --- Watchlist ---
WATCHLIST = [
    "axiom", "bittensor", "ta o", "zcash", "zec", "stonk", "bobo",
    "pepe", "wif", "bonk", "doge", "shib", "pump", "cati",
    "solfed", "jup", "ray", "orca", "wen", "me", "coi",
    "popcat", "michi", "mog", "moo", "pnut", " Brett",
]

# --- Search queries (used by the agent at runtime) ---
# These cover: market movers, memecoin pumps, narrative formation,
# political/celebrity catalysts, volume spikes, and watchlist coins.
# The agent runs each one and evaluates the results.

SEARCH_QUERIES = [
    # ── Market movers / biggest gainers ──
    "crypto biggest gainers today",
    "top crypto gainers today percentage",
    "cryptocurrency volume spikes today",
    "what coins are pumping right now",

    # ── Memecoin pumps & narratives ──
    "memecoin pumping now",
    "solana memecoin trending",
    "memecoin narrative today",
    "new memecoin pump why",
    "memecoin pumping 200k market cap",
    "memecoin pump catalyst story",

    # ── Narrative formation & tracking ──
    "what crypto narrative is running",
    "new crypto narrative forming",
    "narrative crypto play",
    "top crypto stories today",
    "crypto narrative trending",

    # ── Political / celebrity catalysts (like Trump SI pump) ──
    "Trump crypto announcement today",
    "politics crypto narrative pump",
    "celebrity crypto mention pump",
    "Trump Truth Social crypto today",
    "political crypto catalyst today",

    # ── Big volume / sector rotation ──
    "big volume crypto today",
    "sector rotation crypto today",
    "Solana vs Ethereum volume today",
    "memecoin sector volume today",

    # ── AI × Crypto / Tech catalysts ──
    "AI crypto narrative today",
    "artificial intelligence crypto pump",
    "superintelligence crypto today",
    "Bittensor TAO latest today",

    # ── Watchlist coin-specific ──
    "Axiom crypto token today",
    "Zcash ZEC latest today",
    "STONK crypto token today",
    "BOBO crypto token today",
    "TAO Bittensor price today",
]

# --- Max message length (Telegram limit) ---
MAX_LEN = 4096


def log(msg: str) -> None:
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{ts}] {msg}")


def utc_now() -> datetime:
    return datetime.utcnow()


def format_ts(dt: datetime) -> str:
    return dt.strftime("%a %d %b %Y, %H:%M UTC")


def strip_html(text: str) -> str:
    return re.sub(r"<[^>]+>", "", text)


def clean_text(text: str) -> str:
    text = strip_html(text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def build_scan_summary(results: list[dict]) -> str:
    """
    Build one clean scan summary from search results.
    Each result should have: title, snippet, url (optional).
    Format: numbered list with bold title + emoji, then details.
    """
    if not results:
        return "Nothing notable this scan."

    symbols = ["🔍", "📊", "⚡", "🪙", "📈"]
    lines = []
    for i, r in enumerate(results[:5], 1):  # top 5 only
        sym = symbols[(i - 1) % len(symbols)]
        title = clean_text(r.get("title", f"Result {i}"))
        snippet = clean_text(r.get("snippet", ""))
        if len(snippet) > 180:
            snippet = snippet[:177] + "..."
        lines.append(f"{i}. {sym} **{title}**")
        if snippet:
            lines.append(f"   {snippet}")
        lines.append("")

    return "\n".join(lines)


def format_alert_message(scan_summary: str, timestamp: str) -> str:
    """One clean Telegram message."""
    header = f"Crypto scan — {timestamp}"
    footer = "\n\n— Hermes"

    body = scan_summary

    full = f"{header}\n\n{body}{footer}"

    if len(full) > MAX_LEN:
        # Trim body to fit
        excess = len(full) - MAX_LEN
        body = body[:-excess]

    return f"{header}\n\n{body}{footer}"


def log_alert(message: str) -> None:
    """Append alert to log file."""
    ALERTS_LOG.parent.mkdir(parents=True, exist_ok=True)
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with open(ALERTS_LOG, "a") as f:
        f.write(f"[{ts}] {message}\n")


def send_telegram_message(text: str) -> bool:
    """Send a text message to Sir via Telegram Bot API."""
    if not TELEGRAM_BOT_TOKEN:
        log("No TELEGRAM_BOT_TOKEN — cannot send. In cron context, Hermes handles delivery.")
        return False

    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    import urllib.request
    import urllib.parse
    import json as json_mod

    data = json_mod.dumps({
        "chat_id": TELEGRAM_CHAT_ID,
        "text": text,
        "parse_mode": "Markdown",
    }).encode()

    req = urllib.request.Request(url, data=data, headers={
        "Content-Type": "application/json",
    })

    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            result = json_mod.loads(resp.read().decode())
            if result.get("ok"):
                log(f"Sent to Telegram (msg_id: {result['result']['message_id']})")
                return True
            else:
                log(f"Telegram error: {result.get('description', 'unknown')}")
                return False
    except Exception as e:
        log(f"Failed to send: {e}")
        return False


def run_scan() -> str:
    """
    Main scan function — called by the Hermes agent at runtime.
    The agent executes web searches and passes results here.
    Returns the formatted Telegram message (or empty string if nothing).
    """
    # In production, the agent calls web_search for each query in SEARCH_QUERIES
    # and passes the results to this function as a list of dicts.
    # For now, this is a hook for the agent to call.
    log("Scan hook ready — agent should call web_search and pass results here.")
    return ""


def main():
    """Standalone test mode."""
    log("=== Crypto Narrative Monitor Standalone Test ===")
    ts = format_ts(utc_now())
    message = format_alert_message("Nothing notable this scan.", ts)
    print(message)
    log(f"Test message:\n{message}")
    log("=== Done ===")


if __name__ == "__main__":
    main()
