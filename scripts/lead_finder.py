#!/usr/bin/env python3
"""
lead_finder.py — find UK businesses worth pitching an AI back-office to.

SIGNAL: a business that has NO website (or a broken one) is the strongest
public evidence that it has no AI back-office either. That is exactly the gap
we sell into.

LEGAL (checked 3 Oct 2026, see docs/MARKET-RESEARCH.md):
  * Only LTD / LLP / PLC companies are kept. Sole traders and unincorporated
    partnerships are "individual subscribers" under PECR and require prior
    consent for unsolicited B2B email — we exclude them entirely.
  * Every row carries a `source_url` so you can see where the details came from.
  * You must still identify yourself and include an opt-out in anything you send.

USAGE:
  python3 lead_finder.py --city "Bristol" --limit 40 --out leads.csv
  python3 lead_finder.py --city "Bristol" --postcode "BS9" --limit 100
  python3 lead_finder.py --help

No API keys needed. Uses OpenStreetMap Overpass (free, no signup).
"""

import argparse
import csv
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

OVERPASS = "https://overpass-api.de/api/interpreter"
USER_AGENT = "DylanLeadFinder/1.0 (personal business research)"

# Categories that most feel a missed call / lost lead.
# High-value: every enquiry is worth £100s and nobody's answering.
HIGH_VALUE = {
    "dentist", "dental", "clinic", "doctor", "physiotherapist", "chiropractor",
    "lawyer", "solicitor", "law_firm", "accountant", "financial_consultant",
    "estate_agent", "gym", "fitness_centre", "beauty_salon", "hairdresser",
    "veterinary", "architect", "surveyor",
}
# Solid volume niches: lots of jobs, enquiries by phone.
SOLID = {
    "plumber", "electrician", "roofing", "builder", "carpenter", "locksmith",
    "cleaning_service", "gardener", "removals", "hvac",
}


def overpass_query(city, lat=None, lon=None, radius=12000):
    """Build an Overpass QL query for amenity/shop/business POIs in an area."""
    if lat and lon:
        area = ("(around:%d,%f,%f)" % (radius, lat, lon))
    else:
        area = "(area[\"name\"=\"%s\"]->.a;)" % city.replace('"', "")
    return """
[out:json][timeout:60];
area["name"="%s"]->.searchArea;
(
  nwr["amenity"~"dentist|clinic|doctors|physiotherapist|chiropractor|veterinary"](area.searchArea);
  nwr["office"~"lawyer|accountant|financial|estate_agent|architect|company"](area.searchArea);
  nwr["shop"~"beauty|hairdresser|car_repair|convenience|bakery"](area.searchArea);
  nwr["leisure"~"fitness_centre|sports_centre|swimming_pool"](area.searchArea);
  nwr["craft"~"plumber|electrician|carpenter|roofing|builder"](area.searchArea);
);
out center tags;
""" % city.replace('"', "")


def fetch(query, retries=3):
    data = urllib.parse.urlencode({"data": query}).encode()
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                OVERPASS, data=data,
                headers={"User-Agent": USER_AGENT,
                         "Content-Type": "application/x-www-form-urlencoded"})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode())
        except Exception as e:
            if attempt == retries - 1:
                print("  Overpass failed: %s" % e, file=sys.stderr)
                return None
            time.sleep(4 * (attempt + 1))
    return None


def classify(tags):
    """Score a business by how much it feels a missed call."""
    blob = " ".join([
        str(tags.get(k, "")) for k in
        ("amenity", "office", "shop", "leisure", "craft", "healthcare",
         "service", "brand", "name")
    ]).lower()
    score, tier = 0, "low"
    for kw in HIGH_VALUE:
        if kw in blob:
            score, tier = 3, "HIGH"
            break
    if tier != "HIGH":
        for kw in SOLID:
            if kw in blob:
                score, tier = 2, "SOLID"
                break
    if tags.get("phone"):
        score += 1          # reachable — has a real line
    if tags.get("website"):
        score -= 2          # already has some online presence
    if tags.get("addr:housenumber") or tags.get("addr:street"):
        score += 1          # real premises = real business
    return score, tier


def is_ltd(name):
    """PECR: only corporate subscribers (LTD/LLP/PLC) may be cold-emailed."""
    n = (name or "").upper()
    return any(t in n for t in (" LTD", "LIMITED", " LLP", " PLC", " LTD."))


def rows_from(data, city, source_url):
    out, seen = [], set()
    for el in (data or {}).get("elements", []):
        t = el.get("tags") or {}
        name = t.get("name") or t.get("brand") or t.get("operator")
        if not name or name.lower() in ("yes", "no"):
            continue
        phone = (t.get("phone") or t.get("contact:phone") or "").split(";")[0].strip()
        website = (t.get("website") or t.get("contact:website") or "").split(";")[0].strip()
        email = (t.get("email") or t.get("contact:email") or "").strip()
        # Only corporate bodies — keeps us on the right side of PECR.
        if not is_ltd(name):
            continue
        if not phone and not email:
            continue
        score, tier = classify(t)
        key = (name.lower(), phone)
        if key in seen:
            continue
        seen.add(key)
        addr = ", ".join(filter(None, [
            t.get("addr:housenumber"), t.get("addr:street"),
            t.get("addr:city") or city, t.get("addr:postcode")]))
        out.append({
            "name": name,
            "tier": tier,
            "score": score,
            "phone": phone,
            "email": email,
            "website": website,
            "has_website": "Y" if website else "N",
            "address": addr,
            "postcode": t.get("addr:postcode", ""),
            "category": (t.get("amenity") or t.get("office") or
                         t.get("shop") or t.get("leisure") or t.get("craft") or ""),
            "city": city,
            "source_url": source_url,
            "note": "NO WEBSITE - strongest pitch" if not website else "",
            "contacted": "",
            "reply": "",
        })
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--city", required=True, help="e.g. Bristol")
    ap.add_argument("--postcode", default="", help="optional filter, e.g. BS9")
    ap.add_argument("--limit", type=int, default=50)
    ap.add_argument("--out", default="leads.csv")
    ap.add_argument("--min-score", type=int, default=2)
    args = ap.parse_args()

    print("Searching %s via OpenStreetMap Overpass..." % args.city)
    data = fetch(overpass_query(args.city))
    if not data:
        print("No data returned. Try again in a minute — Overpass rate-limits.")
        return 1

    src = "openstreetmap.org (Overpass API)"
    rows = rows_from(data, args.city, src)
    if args.postcode:
        pc = args.postcode.upper().replace(" ", "")
        rows = [r for r in rows if pc in r["postcode"].upper().replace(" ", "")]
    rows = [r for r in rows if r["score"] >= args.min_score]
    rows.sort(key=lambda r: -r["score"])
    rows = rows[: args.limit]

    if not rows:
        print("No qualifying LTD/LLP businesses found in that area.")
        print("Try a bigger city, or lower --min-score to 1.")
        return 0

    cols = ["name", "tier", "score", "has_website", "phone", "email",
            "website", "address", "postcode", "category", "city",
            "source_url", "note", "contacted", "reply"]
    with open(args.out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(rows)

    high = sum(1 for r in rows if r["tier"] == "HIGH")
    noweb = sum(1 for r in rows if r["has_website"] == "N")
    print("\nFound %d qualifying LTD/LLP businesses  ->  %s" % (len(rows), args.out))
    print("  HIGH value tier : %d" % high)
    print("  NO website      : %d   <- pitch these first" % noweb)
    print("  With phone      : %d" % sum(1 for r in rows if r["phone"]))
    print("\nTop 10:")
    for r in rows[:10]:
        print("  [%-5s %2d] %-38s %-14s %s" % (
            r["tier"], r["score"], r["name"][:38],
            r["phone"][:14], "NO WEBSITE" if r["has_website"] == "N" else ""))
    print("\nLegal: LTD/LLP/PLC only (PECR corporate subscriber exemption).")
    print("Always identify yourself + include an opt-out in anything you send.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
