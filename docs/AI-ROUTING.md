# Mac AI Infrastructure — Routing & Fallback

Last updated: 3 Oct 2026
Owner: Dylan's Mac (Apple M4, 16 GiB RAM, macOS 15.6)

---

## 1. What this is

A shared model pool for **Hermes** and **StarNet**: free cloud providers first,
local Ollama models as the guaranteed floor. The goal is **maximum practical
free usage with automatic failover** — not unlimited access. Every provider
below has a real quota, listed honestly in §5.

---

## 2. Current system

| Component | Status |
|---|---|
| Mac | Apple M4, 16 GiB RAM, 164 GiB free, macOS 15.6 (24G84) |
| Hermes | v0.21.5+6610.gdb45b44, git install at `~/.hermes/hermes-agent` |
| Hermes Desktop | **Same install** — the app bundles `apps/desktop/release/mac-arm64/Hermes.app` and shares `~/.hermes/`. Nothing is installed twice. |
| Hermes profiles | `default` + `crypto` (isolated config/skills/cron under `~/.hermes/profiles/crypto/`) |
| StarNet | v0.12.5, `ai.skynet.harness`, at `~/Desktop/applications/StarNet.app` |
| Ollama | 0.34.0, running on `127.0.0.1:11434`, Metal accel, 10.7 GiB GPU budget |
| Docker | Installed (29.5.3) but **daemon not running** — only needed if you self-host a router |

### Local models (already installed — do not re-pull)

| Model | Size | Use |
|---|---|---|
| `gemma4:12b` | 7.6 GB | Primary local fallback. Tool-calling capable. |
| `huihui_ai/qwen2.5-abliterate:14b` | 9.0 GB | Secondary local. Alternate personality/style. |

Both fit comfortably in 16 GiB with room for the OS. **A 3B/4B model is not
worth downloading** — `gemma4:12b` already covers the fallback role and a
smaller model would be materially worse at tool use.

---

## 3. Hermes configuration

Config lives in **`~/.hermes/config.yaml`** (settings only).
Secrets live in **`~/.hermes/.env`** (API keys only). Never mix these.

### Fallback chain (live)

```
1. stealth/space-bunny-alpha  (nous)      ← primary
2. gemma4:12b                 (custom)    ← local Ollama, http://127.0.0.1:11434/v1
3. gemini-2.5-flash           (gemini)    ← free cloud, ~1500 req/day
4. nvidia/nemotron-3-super-120b-a12b:free (openrouter)  ← 50 req/day, often exhausted
```

Verified working: when the primary is forced to fail, Hermes activates entry 2
and completes the turn on the local model.

### ⚠️ The local entry MUST use `provider: custom` + an explicit `base_url`

There is **no `ollama` provider plugin** in Hermes — only `ollama-cloud`
(a hosted product, unrelated). A chain entry written as `provider: ollama`
fails at runtime with:

```
Fallback to ollama failed: provider not configured
```

The correct form is:

```json
{"provider": "custom", "model": "gemma4:12b", "base_url": "http://127.0.0.1:11434/v1"}
```

This is the single most important gotcha in this setup.

**Nuance:** a *primary* model may use `provider: ollama` as long as `base_url`
is also set — your `crypto` profile does exactly that and works. What breaks is
a **fallback chain entry** with `provider: ollama` and no `base_url`, which is
where the "provider not configured" error came from. In the chain, always use
`custom` + explicit `base_url`.

### Model aliases (pick a tier with `/model <alias>`)

| Alias | Resolves to | Tier |
|---|---|---|
| `local-gemma` | `ollama/gemma4:12b` | Local, fast, private |
| `local-qwen` | `ollama/huihui_ai/qwen2.5-abliterate:14b` | Local, alternate style |
| `cloud-free` | `openrouter/nvidia/nemotron-3-super-120b-a12b:free` | Free cloud |

### Changing things safely

```bash
hermes config set fallback_providers '[...]'   # never hand-edit config.yaml
hermes fallback list                           # verify
cp ~/.hermes/config.yaml ~/.hermes/backups/config.yaml.$(date +%s)   # backup first
```

A backup of the pre-router config is at
`~/.hermes/backups/config.yaml.pre-router-20261003-165543`.

---

## 4. StarNet configuration

**Status: FIXED AND VERIFIED — both agents run on local Ollama.**

### What was actually wrong

Both crew entries were pinned to `model: "openrouter/free"`, `provider:
"openrouter"` — the dead route throwing every 429 in `diag.errors.json`.

### The fix (and why the obvious approaches failed)

**Changing it in StarNet's own UI is the fix.** Everything else loses. StarNet's
frontend holds the roster in memory and re-pushes the *whole* set to
`POST /api/roster` on many triggers (`app.js:1455pushRoster()`, called from
~15 sites, including every persist), stamping `updatedAt: Date.now()`. So the
browser's copy always wins over any server-side or on-disk edit.

Three layers were tried and each got overwritten within seconds:

| Layer edited | Result |
|---|---|
| `POST /api/roster` (server) | HTTP 200, then reverted by the next browser push |
| `workspaces/agent.roster.json` on disk | Reverted — app rewrites it from memory on quit |
| `workspaces/agent.save.json` on disk | Reverted — same reason |
| webview `localStorage` (`starnet.byok.prov`) | *Did* persist, but is the station default, not the per-agent pin |
| **StarNet's UI** | **Held.** The UI is what everything else re-seeds from. |

Lesson: with a desktop app whose UI is the source of truth, change the state in
the app. Do not try to win a write race against its own persistence layer.

### Final state

| agentId | model | provider |
|---|---|---|
| `agent` (ULTRON) | `gemma4:12b` | `ollama` |
| `strategist` | `gemma4:12b` | `ollama` |

System prompts, skills, approval modes and reasoning effort preserved; only
model/provider changed. Cron jobs carry no model, so they inherit the roster.

**Verified live:** HTTP 200, `STARNET_OLLAMA_OK`, `usd 0.00`, 454 tokens in /
51 out, model `gemma4:12b`.

### Gotchas worth knowing

- **The roster is read at boot.** No file-watch — a restart is needed for
  on-disk changes to load.
- **`handleRun` reads the model from the request body only**; it does *not* fall
  back to the roster for the primary model. Any headless/scripted call must pass
  `model` and `provider` explicitly or it returns `400 no model selected`.
- **The sidecar picks a NEW random port on every launch** (seen: 55048, 60803,
  60929, 61204, 61476). Never hardcode `8787` — read it from the sidecar's
  `ps` env or `lsof`. A stale port looks exactly like "app not responding".
- **API auth header is `x-starnet-token`**, not `Authorization: Bearer`.
- Backups from the attempt: `agent.roster.json.pre-ollama-*` and
  `agent.save.json.pre-ollama-*` in the workspaces dir, plus
  `localstorage.sqlite3.pre-ollama-*` under `~/Library/WebKit/ai.skynet.harness/`.

### If you later add FreeLLMAPI

StarNet's saved fallback chain (`workspaces/fallback.json`, `{"models":[...]}`)
hard-forces entries onto `openrouter` (`index.js:17487`), so it cannot give
cross-provider failover on its own. A pooling router has to be the **primary**
endpoint — set it in the UI: Settings → Providers → **Custom**, base URL
`http://127.0.0.1:3001/v1`.

What the inspection established (read from StarNet's own source, nothing changed):

- StarNet's provider registry (`sidecar/providers/registry.js`) already ships
  profiles for `ollama` (`http://127.0.0.1:11434/v1`, no key) and `custom`
  (any OpenAI-compatible `/v1` endpoint). **Both are supported today.**
- Its fallback chain persists to a plain JSON file:
  `~/Library/Application Support/ai.skynet.harness/workspaces/fallback.json`
  Shape: `{"models": ["<slug>", ...]}`, max 8 entries. It does not exist yet.
- **Constraint (important):** when the saved chain is used, StarNet hard-forces
  every entry onto the `openrouter` provider
  (`index.js:17487`, `savedProviderFallbacks`). So a saved chain gives you
  *more OpenRouter models* — it does **not** give you cross-provider failover.
- Its live failures are all one cause, recorded in `diag.errors.json`:
  `openrouter http 429 — free-models-per-day`.

### The fix that actually breaks the OpenRouter dependency

Point StarNet's primary at a **local OpenAI-compatible endpoint** rather than
OpenRouter. Two ways:

**Option A — local Ollama (simplest, zero new software)**
In StarNet: Settings → Providers → Ollama, model `gemma4:12b`.
Trade-off: 12B local quality vs frontier cloud. Fine for chat and light tasks.

**Option B — a local pooling router (best free-usage, needs setup)**
Run an OpenAI-compatible router on `localhost`, give it several free provider
keys, then point StarNet at it via Settings → Providers → Custom with
base URL `http://127.0.0.1:PORT/v1`. StarNet then transparently fails over
across Gemini / Groq / Cerebras / OpenRouter / Ollama behind one endpoint.

The Instagram-posted service is **FreeLLMAPI**
(`github.com/tashfeenahmed/freellmapi`). Verified assessment:

| Question | Answer |
|---|---|
| Legitimate? | **Yes.** Open source, MIT licence, ~24k stars, self-hosted. |
| What is it? | A router **you run yourself** that pools free tiers behind one `/v1`. |
| Is it a scraping/proxy? | **No.** It calls each provider's official free tier with keys you supply. |
| "No API key needed"? | **False.** It mints one local key; you still add upstream provider keys. |
| Keys leave your machine? | **No.** Keys stay local, stored encrypted. The optional $19/yr tier only buys a faster model catalog — it does not proxy your traffic. |
| Real limits? | Whatever each provider's free tier is. The "7.4B tokens/month" figure is an aggregate estimate, not a guarantee. No frontier models (no real Claude Opus / GPT-5 class). |
| Risk | You are adding a third-party service to the path. It sees your prompts. Self-hosting keeps keys local but not prompts. |

**My recommendation: Option B is worth it, but not today.** It only pays off
once you have added 2+ free provider keys, and right now you have exactly one
(OpenRouter). Adding Gemini alone would already multiply your free capacity.
I did **not** install it — Docker's daemon isn't running and it would be a new
service in your request path on no evidence of benefit yet.

---

## 5. Honest quota picture

| Provider | Model | Free? | Real limit | Configured? |
|---|---|---|---|---|
| Nous Portal | `stealth/space-bunny-alpha` | Yes (subscription/OAuth) | Your plan's usage; currently healthy | ✅ primary |
| Local Ollama | `gemma4:12b` | **Truly free, unmetered** | Only your hardware: ~15s first byte, ~4 min for a 14k-token tool prompt | ✅ fallback 2 + StarNet |
| Local Ollama | `qwen2.5-abliterate:14b` | **Truly free, unmetered** | Same | ✅ alias only |
| Google Gemini | `gemini-2.5-flash` | Yes | ~1500 req/day, 1M tokens/min free tier | ✅ fallback 3 |
| OpenRouter | `nvidia/nemotron-3-super-120b-a12b:free` | Yes | **50 req/day** on free models without credits. Resets 01:00 UTC. **Currently 0 remaining.** | ✅ fallback 4 |
| Groq | `llama-3.3-70b` etc. | Yes | ~30 req/min, 14400/day | ❌ optional |
| Cerebras | `llama-3.3-70b` | Yes | ~60 req/min, 1M/day | ❌ optional |

**Nothing here is unlimited.** With Gemini added, the daily ceiling went from
~50 requests to roughly 1550 across two independent providers.

---

## 5b. Ollama at login

`~/Library/LaunchAgents/com.ollama.server.plist` runs `ollama serve` under
launchd: `RunAtLoad`, `KeepAlive on failure`, logs to `~/.ollama/logs/`, and
`OLLAMA_KEEP_ALIVE=24h` so a model stays resident instead of re-loading ~8 GB
per request.

- Status: bootstrapped and verified running (state = running).
- The manually-started `ollama serve` was stopped first, so there is exactly
  one instance — never two on the same port.
- Manage it: `launchctl kickstart -k gui/$(id -u)/com.ollama.server`
- Logs: `tail -f ~/.ollama/logs/server.err.log`

---

## 5c. Should you download another local model?

**No — not now. You have the right two.**

Measured on this machine: 16 GiB total, ~7.8 GiB free+speculative, **3.7 GiB of
swap already in use**. Both installed models are near the practical ceiling:

| Model | Size | Verdict |
|---|---|---|
| `gemma4:12b` | 7.6 GB | The right primary local. Tool-calling works. Runs alone in the memory you have. |
| `qwen2.5-abliterate:14b` | 9.0 GB | Keep as the alternate. **Running both at once will thrash swap** — pick one per session. |

Reasons not to add a third:
- **Disk/VRAM is the constraint, not model count.** A third model competes for
  the same ~8–10 GiB; it does not add capacity.
- **A smaller model (3B/4B) would be worse at tool use**, which is the entire
  job of a fallback.
- **A 30B+ model would not fit** — it would page to swap and take minutes per
  token, which is worse than useless as an automatic fallback.

If you ever want a genuinely *better* local model rather than a third one, the
move is `gemma4:31b` (~20 GB) — but only after closing heavy apps, and
accepting it becomes your sole local model.

---

## 6. Status command

```bash
ai-status
```

Shows live: Ollama running + installed models, Hermes fallback chain, a real
one-token probe against each cloud provider (reports OK / QUOTA EXHAUSTED /
AUTH FAIL), and StarNet's sidecar state and last recorded error. Read-only;
never prints API keys. Path: `~/bin/ai-status` (added to PATH in `~/.zshrc`).

---

## 7. Manual actions required

**Nothing is blocking you right now.** All three items below are done:

1. ~~Create a Gemini API key~~ — **DONE.** Key stored in `~/.hermes/.env` as
   `GOOGLE_API_KEY` (file perms `600`, backed up before edit). Verified live and
   wired into the chain as fallback 3.
2. ~~Repoint StarNet~~ — **DONE.** Both agents on `gemma4:12b` / `ollama`,
   verified with a real run.
3. ~~Ollama at login~~ — **DONE.** LaunchAgent bootstrapped and running.

### ⚠️ One thing only you can do: rotate the Gemini key

You pasted the key in chat. It is now in `~/.hermes/.env`, but it has also been
through a chat channel. Treat it as exposed:

1. Go to https://aistudio.google.com/apikey
2. **Delete** the key beginning `AQ.Ab8RN6Ip`
3. Create a new one
4. Tell me and I'll swap it into `~/.hermes/.env` (or paste it in yourself —
   one line: `GOOGLE_API_KEY=...`)

The free tier needs no card, so a rotation costs you nothing.

### Optional, only if you want more

- **FreeLLMAPI** — now genuinely worthwhile: you have 2 working providers to
  pool (OpenRouter + Gemini). Say the word and I'll self-host it on
  `localhost:3001`, then repoint StarNet's provider at it.
- **Groq / Cerebras keys** — each adds another independent daily allowance.

---

## 8. Test results

| Test | Result |
|---|---|
| Hermes → primary cloud (nous) | **PASS** — live turn, 2.6s, 100% cache hit |
| Hermes → local Ollama (direct curl) | **PASS** — valid completion from `gemma4:12b` |
| Hermes → fallback on controlled failure | **PASS** — primary forced to a guaranteed-429 provider; Hermes logged `Fallback activated: … → gemma4:12b (custom)` and returned the correct answer |
| Hermes → fallback with `provider: ollama` | **FAIL (by design)** — no such plugin; must use `custom` + `base_url`. Documented above. |
| **StarNet → reconfigured provider** | **PASS** — live run streamed `STARNET_LOCAL_OK` from `gemma4:12b`, usd 0.00, no 429 |
| Gemini key validity | **PASS** — HTTP 200 from `gemini-2.5-flash` |
| Ollama at login | **PASS** — launchd `com.ollama.server`, state = running |
| Persistence across restart | **PASS for config** (YAML on disk, launchd plist linted + bootstrapped). Full reboot not yet exercised. |

---

## 9. Honest limitations

- **The local fallback is slow.** `gemma4:12b` took ~4 minutes for a
  one-line reply in testing, because Hermes sends a ~14k-token prompt with the
  full toolset. It is a safety net, not a replacement for a frontier model.
- **Tool-calling quality on a 12B model is well below frontier.** The fallback
  keeps the session alive; it does not make the work as good.
- **Cache is lost on fallback.** Prompt caches are keyed per model, so the
  first turn after a failover re-reads full history at undiscounted token price.
- **OpenRouter's 50/day is per-account and resets at 01:00 UTC.** A second
  OpenRouter key raises the ceiling but does not multiply it — a different
  *provider* is the only real fix.
- **StarNet's saved fallback chain cannot cross providers** (see §4), so until
  its primary is repointed it remains OpenRouter-dependent.
- Nothing here bypasses, evades, or circumvents any provider's limits.
