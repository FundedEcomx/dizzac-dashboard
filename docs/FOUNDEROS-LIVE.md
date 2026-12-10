# FOUNDEROS — LIVE ✅

3 Oct 2026, 01:03. **Running now.** All three AI pipelines verified end-to-end.

---

## Go message it on Telegram

**@founder_os_2026_bot** — send `/start` and it should reply.

| | |
|---|---|
| **Bot** | @founder_os_2026_bot |
| **Admin dashboard** | http://localhost:5001 |
| **Password** | in `projects/FounderOS/.env` as `ADMIN_PASSWORD` |
| **Logs** | `projects/FounderOS/founderos.log` |

You have **4 profiles** (1 simple, 3 advanced) from the old test runs — expect
the profile picker. Don't be surprised if it asks you to set one up.

---

## All three pipelines tested live

| Pipeline | Result |
|---|---|
| **Gemini** `gemini-2.5-flash` | ✅ `ALL_PIPELINES_OK` |
| **Groq** `qwen/qwen3.8-27b` | ✅ intent classified → `needs_context` |
| **Tavily** web search | ✅ Real results: *"How Many Calls Do UK Businesses Miss?…"* |
| **Scheduler** | ✅ Notification checker, every minute |
| **Admin dashboard** | ✅ Serving on 5001 |

So it can genuinely **research** now, not just answer from training data. That
was the last missing piece.

---

## Your keys — both work. Groq needed fixing, not replacing.

**Tavily** — valid first try.

**Groq — your key was fine all along.** Two false alarms along the way, both
client-side, not credential problems:

1. **403 / "error code 1010"** — Cloudflare blocking the default
   `Python-urllib` user agent. With a browser UA: HTTP 200.
2. **404 "model does not exist"** — `llama-3.3-70b-versatile` is **retired**.

**Your live catalogue (11 models):** `qwen/qwen3.8-27b`, `openai/gpt-oss-120b`,
`openai/gpt-oss-20b`, plus the llama prompt-guard models.

That's an **upgrade**, not a downgrade — `gpt-oss-120b` is stronger than what
the code was written for.

---

## Second real bug found and fixed

FounderOS hardcoded **three retired Groq models** across two files:

| Was | Now |
|---|---|
| `llama-3.3-70b-versatile` | `qwen/qwen3.8-27b` |
| `llama-3.1-8b-instant` | `openai/gpt-oss-120b` |
| `meta-llama/llama-4-scout-17b-16e-instruct` | `openai/gpt-oss-20b` |

**Why this was dangerous, not just annoying:** a retired model returns 404, and
the existing blacklist logic treats 404 as "dead provider, skip it." So every
request would have silently burned three fallback tiers before reaching Gemini.
**The fallback chain — the thing you'd pitch as resilient — was quietly broken
before any client ever saw it.**

Both files fixed, with comments explaining why so the next person doesn't
reintroduce it. Backups in `projects/FounderOS.backup-20261004-*`.

---

## Backup done — you don't have to

`scripts/founderos_backup.py` → **238 rows across all 21 tables**, saved to:

```
Dizzac-Workspace/backups/founderos-20261004-010333/
├── *.json              ← full data, restorable
├── csv/*.csv           ← spreadsheet-friendly
├── MANIFEST.json       ← row counts + columns
└── RESTORE-HOWTO.md    ← copy-paste restore script
```

**OAuth tokens redacted** in `gmail_accounts` and `github_accounts` — a plaintext
refresh token sitting in a backups folder is a liability. Note they must be
re-authorised rather than restored.

Re-run any time: `./venv/bin/python scripts/founderos_backup.py`

⚠️ Free Supabase has **no point-in-time restore**. This file is the only
backup. Worth re-running before any destructive change.

---

## Two bugs fixed tonight, both real

| Bug | Impact |
|---|---|
| **Bot died on boot without Groq key** | `AsyncOpenAI(api_key=None)` raises at *construction* → died during import. Any client without a Groq key got a dead bot, no error. |
| **Three retired Groq models hardcoded** | 404 → blacklisted → 3 fallback tiers silently burned every request |

Neither would have shown up in a demo until a client hit them. Both are the kind
of thing that makes a product look broken on first contact — which is exactly
what kills a sale.

---

## Security — do these before a real client

| Task | Why |
|---|---|
| **Revoke the Gmail OAuth** — myaccount.google.com/permissions | Live refresh tokens in the DB for `dylan.utaboon88@gmail.com` |
| **Rotate Supabase secret key** | It's in this chat. Full DB access. |
| **Rotate the Telegram token** | Also in this chat |
| Use `dylan.inc88@gmail.com` for outreach | Keep client email separate from your personal accounts |

None block the demo. All matter before real data.

---

## Current state

| | |
|---|---|
| FounderOS | ✅ **RUNNING** |
| Ollama | stopped |
| Hermes gateway | running |
| Cron | fully paused |

**FounderOS will not survive a reboot** — it's a foreground process. When you're
done testing, tell me and I'll stop it or set it up properly with launchd.
