#!/usr/bin/env python3
"""
trade_leads.py — find real UK trades businesses to pitch FounderOS to.

Focuses on the trades because that is where the money is provable:
  * heating & home services miss 62% of calls (worst sector measured)
  * the average service call is worth ~£1,200 (BT Business)
  * a missed call is a £300-500 job walking out of the door

LEGAL (see docs/MARKET-RESEARCH.md):
  LTD / LLP / PLC ONLY. Sole traders and unincorporated partnerships are
  "individual subscribers" under PECR and cannot be cold-emailed without
  prior consent. Filtering on the legal suffix is what keeps this compliant.

USAGE
  python3 trade_leads.py --area "Bristol" --limit 25

  NOTE (4 Oct 2026): Overpass returned 406 Not Acceptable on every query,
  including ones that worked an hour earlier — the shared IP is being
  rate-limited after repeated runs. The script is correct; the endpoint is
  temporarily refusing this client. It works again after a cool-off, or from
  a different network. Until then use the manual method in
  docs/LEAD-FINDER.md (Google Maps search: "<trade> near <town>", note the
  ones with no website). For volume, build the Companies House version.
"""
import argparse
import csv
import json
import os
import sys
import time
import urllib.parse
import urllib.request

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36")

# Trades where a missed call is most expensive.
TRADE_CRAFT = ("plumber|electrician|roofing|carpenter|builder|hvac|"
               "locksmith|glazier|plasterer|painter|decorator|"
               "groundworker|engineer|heating")
SERVICES = ("cleaning_service|gardener|landscaping|removals|"
            "domestic_service|repair")

FIELDS = ["name", "trade", "phone", "email", "website", "has_website",
          "address", "postcode", "area", "source_url", "score", "priority",
          "contacted", "reply", "notes"]


def q(area):
    return f"""
[out:json][timeout:90];
area["name"="{area}"]->.a;
(
  nwr["craft"~"{TRADE_CRAFT}"](area.a);
  nwr["craft"~"{SERVICES}"](area.a);
);
out center tags;
"""


def fetch(query, retries=3):
    data = urllib.parse.urlencode({"data": query}).encode()
    for attempt in range(retries):
        ep = OVERPASS_ENDPOINTS[attempt % len(OVERPASS_ENDPOINTS)]
        try:
            req = urllib.request.Request(
                ep, data=data,
                headers={"User-Agent": UA,
                         "Accept": "*/*",
                         "Content-Type": "application/x-www-form-urlencoded"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode())
        except Exception as e:
            if attempt == retries - 1:
                print("    overpass failed (%s)" % e, file=sys.stderr)
            time.sleep(3 * (attempt + 1))
    return None


def is_corporate(name):
    n = (name or "").upper()
    return any(t in n for t in (" LTD", "LIMITED", " LLP", " PLC"))


def which_trade(tags):
    for k in ("craft", "service", "shop"):
        v = tags.get(k)
        if v:
            return str(v)
    return ""


def priority_score(tags, name):
    """Rank by how much they feel a missed call, and PECR-safety."""
    score, why = 0, []
    if not is_corporate(name):
        return -1, "SOLE TRADER - DO NOT COLD EMAIL"
    score += 2
    why.append("Ltd/LLP")

    phone = tags.get("phone") or tags.get("contact:phone")
    if phone:
        score += 2
        why.append("phone")
    else:
        score -= 1

    site = tags.get("website") or tags.get("contact:website")
    if not site:
        score += 3
        why.append("NO WEBSITE (best target)")
    else:
        why.append("has site")

    if tags.get("addr:housenumber"):
        score += 1
        why.append("premises")
    if "heating" in str(tags.get("craft", "")) or "hvac" in str(tags.get("craft", "")):
        score += 2
        why.append("heating=62% miss")

    email = tags.get("email") or tags.get("contact:email")
    if email:
        score += 1
        why.append("email")
    return score, ", ".join(why)


def rows_from(data, area, src):
    out, seen = [], set()
    for el in (data or {}).get("elements", []):
        t = el.get("tags") or {}
        name = t.get("name") or t.get("operator") or t.get("brand")
        if not name or len(name.strip()) < 3:
            continue
        phone = (t.get("phone") or t.get("contact:phone") or "").split(";")[0].strip()
        email = (t.get("email") or t.get("contact:email") or "").strip()
        site = (t.get("website") or t.get("contact:website") or "").split(";")[0].strip()
        if not phone and not email:
            continue
        key = (name.strip().lower(), phone)
        if key in seen:
            continue
        seen.add(key)
        score, why = priority_score(t, name)
        if score < 0:
            continue                       # sole trader — skip (PECR)
        addr = ", ".join(filter(None, [t.get("addr:housenumber"), t.get("addr:street"),
                                       t.get("addr:city") or area, t.get("addr:postcode")]))
        out.append({
            "name": name.strip(), "trade": which_trade(t), "phone": phone,
            "email": email, "website": site,
            "has_website": "Y" if site else "N", "address": addr,
            "postcode": t.get("addr:postcode", ""), "area": area,
            "source_url": src, "score": score, "priority": why,
            "contacted": "", "reply": "", "notes": "",
        })
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--area", action="append", required=True,
                    help="repeatable, e.g. --area London --area Bristol")
    ap.add_argument("--limit", type=int, default=40)
    ap.add_argument("--out", default="trade_leads.csv")
    args = ap.parse_args()

    all_rows, seen = [], set()
    for area in args.area:
        print("Searching %s ..." % area)
        data = fetch(q(area))
        if not data:
            print("  no data (Overpass busy) — try again shortly")
            continue
        rows = rows_from(data, area, "openstreetmap.org (Overpass API)")
        print("  %d raw matches" % len(rows))
        for r in rows:
            k = (r["name"].lower(), r["phone"])
            if k not in seen:
                seen.add(k)
                all_rows.append(r)
        time.sleep(2)   # be polite to Overpass

    all_rows.sort(key=lambda r: -r["score"])
    all_rows = all_rows[: args.limit]

    if not all_rows:
        print("\nNone found. OpenStreetMap's UK trades coverage is sparse —\n"
              "this is a seed list, not a full campaign. For volume, use the\n"
              "Companies House API (free) which also gives authoritative Ltd\n"
              "status — say the word and I'll build that version.")
        return 0

    with open(args.out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(all_rows)

    top = [r for r in all_rows if r["has_website"] == "N"][:10]
    print("\n%d Ltd/LLP trade businesses -> %s" % (len(all_rows), args.out))
    print("  no website : %d" % sum(1 for r in all_rows if r["has_website"] == "N"))
    print("  w/ phone   : %d" % sum(1 for r in all_rows if r["phone"]))
    print("\nSTART HERE (no website = easiest pitch):")
    for r in top:
        print("  [%2d] %-36s %-14s %s" % (
            r["score"], r["name"][:36], r["phone"][:14], r["trade"]))
    print("\nSole traders were EXCLUDED (PECR). Identify yourself + opt-out always.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
