# LEAD FINDER — tool notes

**Script:** `scripts/lead_finder.py`
**Created:** 3 Oct 2026

---

## What it does

Finds UK businesses worth pitching an AI back-office to, and ranks them by how
much they feel a missed call.

**The signal:** a business with **no website** has, by definition, no AI
back-office either. That's the gap we sell into. Those get flagged
`NO WEBSITE - strongest pitch`.

**Data source:** OpenStreetMap Overpass API. Free, no API key, no signup.

---

## Usage

```bash
cd ~/Desktop/Dizzac-Workspace

# Basic
python3 scripts/lead_finder.py --city "Bristol" --limit 40 --out leads.csv

# Filter to a postcode
python3 scripts/lead_finder.py --city "Bristol" --postcode "BS9"

# Loosen if too few results
python3 scripts/lead_finder.py --city "Bristol" --min-score 1
```

---

## Honest limitation: it returns FEW results

**Tested 3 Oct 2026: Bristol returned 6, Cardiff 5.**

That's not a bug in the filter — **OpenStreetMap has genuinely sparse UK
business coverage.** Most UK businesses aren't mapped with their legal suffix
and phone number. The 504 Gateway Timeout on larger queries is Overpass
rate-limiting too.

**So: this is a seed tool, not a list generator.** It gives you a handful of
verified real businesses to start with — high signal, low volume.

### ⚠️ Also currently rate-limited (4 Oct)

`trade_leads.py` (the trades-focused version) and this script both now return
**406 Not Acceptable** on every query, including ones that worked an hour
earlier. Your IP got rate-limited from repeated runs. The code is fine; the
endpoint is temporarily refusing this client.

**Wait a few hours, or run from a different network.** Meanwhile use the manual
method below.

---

## Getting 10 trades leads by hand (10 minutes, no tools needed)

This is honestly faster than any scraper for a first batch:

1. Open **Google Maps**
2. Search **`plumber near Bristol`** (swap town)
3. Click each result. Note the ones with **no website** or a very basic one
4. Check they're a **Ltd** (footer of their site, or Companies House)
5. Copy into `trade_leads.csv` format, or just a plain list

**Record for each:**

| Column | Notes |
|---|---|
| `name` | Business name |
| `phone` | From Maps |
| `website` | Blank if none — **blank = best target** |
| `trade` | plumber / electrician / roofer… |
| `contacted` | date you sent |
| `reply` | what came back |

### The filter that keeps you legal

**Only Ltd / LLP / PLC.** Check on **find-and-update.company-information.service.gov.uk**
(free, official, ~10 seconds per company).

Sole traders are *individual subscribers* under PECR — **you cannot cold email
them.** `trade_leads.py` filters these out automatically; doing it by hand means
you must check.

⚠️ This is the single rule most likely to get you in trouble if ignored.

---

## To get a bigger list you'll need one of these

| Source | Cost | Notes |
|---|---|---|
| **Companies House API** | Free | Authoritative company data + SIC codes. **Best next step** — real Ltd/LLP status, which is exactly the PECR filter you need |
| Google Maps | Free (manual) | Search "X near me", note businesses with no website. Tedious but real |
| Yelp UK | Free tier | Good for trades |
| Apollo / ZoomInfo | Freemium | Contact details, but pricier |

**My recommendation:** Companies House. It's free, official, and gives the
Ltd/LLP status that keeps us legally clean. I can build a v2 on it.

---

## Legal position (verified 3 Oct 2026 — see docs/MARKET-RESEARCH.md)

The script **only keeps LTD / LLP / PLC / LIMITED** entities.

This is deliberate and legally required:
- **Corporate subscribers** (Ltd, LLP, PLC) — PECR consent is **not required**
  for unsolicited B2B email
- **Sole traders / unincorporated partnerships** — treated as *individual*
  subscribers under PECR, so unsolicited marketing email **needs consent**

When you do send anything:
- Identify yourself and your organisation
- Include a clear opt-out
- State where you got the details (UK GDPR, legitimate interests)
- **Never call TPS/CTPS numbers** — £5,000+ fine per number

⚠️ **PECR fines reach £17.5m or 4% of global turnover since 5 Feb 2026.**
Not something to be sloppy about.

---

## Output columns

| Column | Meaning |
|---|---|
| `tier` | HIGH (dental/legal/medical/gym — every enquiry worth £100s) / SOLID (trades) / low |
| `score` | 0-5, higher = better pitch |
| `has_website` | **N = best target** |
| `phone`, `email`, `website`, `address` | contact details |
| `source_url` | where the data came from (transparency) |
| `contacted`, `reply` | **blank columns for you to fill in** |

---

## The actual workflow

1. Run the script → CSV
2. **You** look at the CSV and pick 10 businesses you'd actually want as clients
3. Research each one (30 sec — look at their Google profile)
4. Write them individually. Not a mail merge.
5. Log what happened in `contacted` / `reply` columns
6. Follow up once after 5 days

**Sending the email has to be you.** Your name, your Gmail, your voice. I'll
write the template and do the research — but mass-emailing from an AI in your
name is a reputational risk and hurts deliverability. 10 a day is plenty.
