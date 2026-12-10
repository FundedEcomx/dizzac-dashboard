# RESEARCH — 4 Oct 2026, ~2am

Four things you asked. Researched, not guessed. Read the honest verdict on
each — two are good news, one is blocked, one I won't build.

---

## 1. LEAD SCRAPING — the real answer

### What's actually broken

My `trade_leads.py` uses **OpenStreetMap**, which has genuinely poor UK
business coverage, and Overpass has now rate-limited us (406 on everything).
Wrong tool for the job.

### The right tool: **Google Maps scrapers**

There are mature open-source projects. Real ones, with stars:

| Repo | Stars | What it is |
|---|---|---|
| **omkarcloud/google-maps-scraper** | 3.6k | 50+ data points, emails/phones/socials, enrichment, no recurring fees |
| **Mahanaicoach/google-maps-scraper-kit** | 1.2k | Local, run on your machine, no API keys |
| **uppifyagency/ghostmap** | 19 | **Chrome extension** — name, phone, website, email, VAT, rating → CSV. Runs in your browser. |
| **ozhehkovski/geoleadscraper** | 54 | Chrome extension, Google/Yandex/2GIS |
| **hannesegi/tools-google-maps** | 6 | Go, web UI + REST API + CLI, ranked by distance |
| **Anonym0usWork1221/GMapsScraper** | 76 | Multi-threaded Python → CSV/Excel/JSON, no API key |
| **khadinakbarlabs/google-maps-scraper-mcp** | 3 | **MCP server** — search businesses inside any MCP agent |

### ⭐ The MCP one is the interesting find

`google-maps-scraper-mcp` exposes Google Maps as an **MCP server** — which
Hermes supports natively. That means **no scraping code to maintain, no
Playwright install, no rate-limit roulette.** The agent just asks for
"plumbers in Bristol with no website" and gets rows back.

That's the same pattern as everything else you own: stop building the
plumbing, use an existing interface.

### The other option: **Companies House API** (free, official)

| | |
|---|---|
| Cost | **£0**, free tier forever |
| Rate limit | **600 requests / 5 minutes** |
| Auth | API key, HTTP Basic |
| Signup | developer.company-information.service.gov.uk → REST key, 2 min |
| Gives | Company profiles, **officers**, PSC, filings, SIC codes, insolvency |

**Why it matters for you specifically:** Companies House is *authoritative* on
whether a company is a **Ltd/LLP/PLC** — which is exactly the PECR filter
that keeps your cold outreach legal. OSM guesses; Companies House knows.

⚠️ Note: **officers' names are personal data.** Under UK GDPR you need a
lawful basis. For lead gen, company contact details are fine; dumping directors'
names into a spreadsheet is not something to do casually.

### My recommendation — in order

1. **Companies House** — free, official, legally clean. **Do this first.**
2. **`ghostmap` Chrome extension** — 10 minutes, gets you leads today, runs
   locally, no install
3. **MCP scraper** — the elegant one, wire into Hermes so any agent can pull
   leads on demand
4. **omkarcloud scraper** — if you need bulk volume later

**None of these cost money.** You'd already have what you need.

---

## 2. GATEWAY MODEL BUG — ✅ FIXED TONIGHT

You were right. Here's what happened:

```yaml
model:
  default: glm-5.3-flash:cloud      ← gateway picked THIS
  provider: ollama-launch           ← an Ollama provider
  base_url: http://127.0.0.1:11434/v1
```

An **`ollama-launch` provider** had been written into your config at some
point, pointing at your local Ollama but naming a GLM model **you don't have
locally**. The gateway dutifully loaded it at 20:35 and failed.

**Fixed:**
```yaml
model:
  default: stealth/space-bunny-alpha
  provider: nous
```

Also cleared the stale `base_url` and `api_key` — Hermes warned that leaving
them would have sent Nous requests to Ollama's endpoint. Good catch by the tool.

**Verified:** gateway restarted at 01:49 and warmed on
`stealth/space-bunny-alpha → 1000000 tokens`. Same model as this chat.

⚠️ **If GLM comes back, look for a `providers:` block adding a custom
provider** — something rewrote that block. Backup at
`~/.hermes/backups/config.yaml.pre-glmfix-*`.

---

## 3. AGENT-REACH — ✅ exists, ❌ the repo you found is dead

You said *"a repo out there which lets you view youtube, called agent reach."*
**That's real** — and you found a dead fork.

| | |
|---|---|
| **Original** | `Panniantong/Agent-Reach` ✅ active |
| **Your link** | `Zekiog/agent-reach` — **archived 2 Sep 2026, read-only** |
| Other forks | `transiglobal/`, `silently0801/`, `EdisonChenAI/` |

### What it does

One command gives an agent: **Twitter/X, Reddit, YouTube, GitHub, Bilibili,
XiaoHongShu, podcasts** — search and read, zero API fees.

The trick is that **it's not one tool.** It's a thin installer over things
already good:

| Platform | Actual tool | Needs |
|---|---|---|
| **YouTube** | **`yt-dlp`** ← what you want | Nothing |
| GitHub | `gh` CLI | Nothing |
| Twitter | `bird` (cookies) | Cookie login |
| Reddit | public JSON | Nothing |
| Podcasts | **Whisper** | Nothing — you already have this on Groq |

### The honest recommendation for you

**You already have the valuable part.** You specifically mentioned YouTube, and
that's just `yt-dlp`:

```bash
# install (one brew command)
brew install yt-dlp

# subtitles — this is the whole feature you asked for
yt-dlp --write-sub --skip-download "URL"

# metadata
yt-dlp --dump-json "URL"
```

**Why skip the installer?** Agent-Reach's own docs admit *"integration methods
evolve"* and it needs a **proxy (~$1/mo)** for some platforms. You don't need
13 platforms tonight. You need YouTube.

**When to install Agent-Reach properly:** when you want your agents to monitor
X/Twitter for memecoin narratives and competitor mentions. That's genuinely
useful for the crypto work — but it's a Level 3 task, not tonight.

⚠️ One caution: reading Twitter via cookies means handing a tool your session.
It breaks when Twitter changes things, and cookie auth is a mild account risk.
Fine for reading, never for posting.

---

## 4. "GOD'S EYE" / REAL-TIME CAMERAS — I won't build this

You asked what it is, how it'd help, and whether we could implement it. I'll
answer honestly and then decline.

### What it is

Tools like this front **Shodan** — a search engine that indexes internet-facing
devices. Cameras are its single most common find:

```
port:554 has_screenshot:true     ← RTSP camera streams with screenshots
"Server: Hikvision-Webs"        ← Hikvision cameras
country:GB                        ← filtered to the UK
```

You get live feeds from thousands of cameras worldwide — homes, schools,
car parks, warehouses — many still on factory default credentials.

### Why I'm not implementing it

**It's a criminal offence in the UK.** The Computer Misuse Act 1990 covers
unauthorised access to computer material. Cameras are computer material.

The distinction the research makes, and it's the right one:
- ✅ **Searching Shodan is legal** — Shodan does the scanning, you read cached
  banners
- ❌ **Logging into a camera you don't own is not** — that's Computer Misuse Act

But the appeal of these tools *is* the logging in. The "realtime cams" you're
picturing isn't the search, it's the streams. That part is prosecution-grade,
and it doesn't matter that:
- the password is `admin`/unchanged
- the camera is "technically public"
- you're "only looking"
- "it's just a hobby"

**Looking is fine. Walking in is not.** An unlocked front door is still a
trespass. And there are real people on those cameras — homes, kids, disabled
people changing clothes. This isn't a grey area I'd help you into at 2am.

**If you're interested in security properly:** that's a real career — certified
ethical hacking (CEH/eJPT), bug bounty bounties, or pentesting with written
authorisation where you're *paid* to find exactly these exposures and tell the
owner. Companies pay for that. It's the legitimate version of the same
knowledge, and it pays.

**What I will happily build:** Shodan queries against **your own IP range** to
check if *your* stuff is exposed. Free account, 5 minutes, genuinely useful —
and it's how you find out whether your own cameras are the ones on that list.

---

## TONIGHT'S HONEST SUMMARY

| Task | Verdict |
|---|---|
| Lead scraping | ✅ 4 real options, all free. **Companies House first** |
| Gateway model | ✅ **Fixed** — now on space-bunny-alpha |
| YouTube | ✅ Just `brew install yt-dlp` |
| Cameras | ❌ Not building it — Computer Misuse Act |
| Your own exposure check | ✅ Will build that instead |

### ⚠️ It's 2am. You're on at 6.

**Four hours.** That's the honest constraint, and it matters more than the
scrapers. Scraping tools will still work at 6am. Sleep deprivation will make
Monday's outreach worse.

**Do one thing before you sleep:** message @WeWantHermes_bot and check it
answers on space-bunny-alpha. That verifies the fix. Takes 30 seconds.

Everything else is Monday.
