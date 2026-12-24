"""Build src/data/best-fit/geo.json for the "Find my best fit" wizard (Neil 2026-12-24).

Inputs (Census Gazetteer 2024, free, offline): 2024_Gaz_zcta_national.txt and 2024_Gaz_place_national.txt
(optional 2024_Gaz_cousubs_national.txt: towns/townships that are not Census places, e.g. New England towns)
  https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/
Usage: python scripts/best-fit-geo.py <gazetteer dir>

Writes: zip3 -> [lat, lng, state] (centroid of the 3-digit zip area; state = nearest place's state),
state -> [lat, lng, name] (mean of the state's places), place "City, ST" -> [lat, lng] for every city
a guide uses (ECNL profiles, MLS academies, plus scripts/best-fit-cities.txt for new guides).
"""
import html, json, math, os, re, sys, unicodedata
from collections import defaultdict

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
gaz = sys.argv[1]
STATES = {"AL":"Alabama","AK":"Alaska","AZ":"Arizona","AR":"Arkansas","CA":"California","CO":"Colorado","CT":"Connecticut","DE":"Delaware","DC":"District of Columbia","FL":"Florida","GA":"Georgia","HI":"Hawaii","ID":"Idaho","IL":"Illinois","IN":"Indiana","IA":"Iowa","KS":"Kansas","KY":"Kentucky","LA":"Louisiana","ME":"Maine","MD":"Maryland","MA":"Massachusetts","MI":"Michigan","MN":"Minnesota","MS":"Mississippi","MO":"Missouri","MT":"Montana","NE":"Nebraska","NV":"Nevada","NH":"New Hampshire","NJ":"New Jersey","NM":"New Mexico","NY":"New York","NC":"North Carolina","ND":"North Dakota","OH":"Ohio","OK":"Oklahoma","OR":"Oregon","PA":"Pennsylvania","RI":"Rhode Island","SC":"South Carolina","SD":"South Dakota","TN":"Tennessee","TX":"Texas","UT":"Utah","VT":"Vermont","VA":"Virginia","WA":"Washington","WV":"West Virginia","WI":"Wisconsin","WY":"Wyoming","PR":"Puerto Rico"}
# Outside the US Gazetteer (Canadian MLS academies).
FIXED = {"Montreal, QC": [45.50, -73.57], "Toronto, ON": [43.65, -79.38], "Vancouver, BC": [49.28, -123.12]}
# Guide cities that aren't Census places (New England towns, unincorporated areas, typos): nearest place.
ALIAS = {"Baldwin, MD": "Fallston, MD", "Bethany, CT": "New Haven, CT", "Boise, ID": "Boise City, ID", "Elma, NY": "Elma Center, NY",
  "Farmington, CT": "New Britain, CT", "Glastonbury, CT": "Glastonbury Center, CT", "Greenbrae, CA": "Kentfield, CA",
  "Hanover, MA": "Brockton, MA", "Lancaster, MA": "Leominster, MA", "Norton, MA": "Norton Center, MA", "Penascola, FL": "Pensacola, FL",
  "Randolph, NJ": "Dover, NJ", "St. Johns, FL": "Fruit Cove, FL", "West Henrietta, NY": "Rochester, NY", "Woodland Hills, CA": "Los Angeles, CA", "Indianapolis, IN": "Indianapolis, IN"}

def norm(c):
    c = html.unescape(c).replace("\u2019", "'").replace("\ufffd", "'")
    c = unicodedata.normalize("NFKD", c).encode("ascii", "ignore").decode()
    c = re.sub(r"\s+,", ",", re.sub(r"\s+", " ", c)).strip()
    c = re.sub(r"^(Mt\.?) ", "Mount ", c); c = re.sub(r"^St\.? ", "St. ", c)
    return ALIAS.get(c, c)

SUFFIX = re.compile(r"\s+(city|town|village|borough|CDP|municipality|township|city and borough|metropolitan government \(balance\)|consolidated government \(balance\)|unified government \(balance\)|urban county|metro government \(balance\))$", re.I)

def rows(name):
    with open(os.path.join(gaz, name), encoding="utf-8", errors="replace") as f:
        head = [h.strip() for h in f.readline().split("\t")]
        for line in f:
            yield dict(zip(head, [v.strip() for v in line.split("\t")]))

places, by_state = {}, defaultdict(list)
for r in rows("2024_Gaz_place_national.txt"):
    st = r["USPS"]; lat = float(r["INTPTLAT"]); lng = float(r["INTPTLONG"])
    nm = re.sub(r"\s*\(balance\)$", "", r["NAME"]).strip()
    nm = SUFFIX.sub("", nm).split("-")[0].strip() if "(balance)" in r["NAME"] else SUFFIX.sub("", nm).strip()
    key = f"{nm}, {st}".lower()
    # Keep the largest place when a name repeats in a state.
    land = float(r["ALAND"] or 0)
    if key not in places or land > places[key][2]: places[key] = (lat, lng, land)
    by_state[st].append((lat, lng))

state = {st: [round(sum(p[0] for p in v) / len(v), 3), round(sum(p[1] for p in v) / len(v), 3), STATES[st]] for st, v in by_state.items() if st in STATES}
grid = defaultdict(list)  # coarse 1-degree grid of places for nearest-state lookups
for key, (lat, lng, _) in places.items(): grid[(int(lat), int(lng))].append((lat, lng, key[-2:].upper()))

def nearest_state(lat, lng):
    best = (1e9, "")
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for plat, plng, st in grid.get((int(lat) + dx, int(lng) + dy), []):
                d = (plat - lat) ** 2 + ((plng - lng) * math.cos(math.radians(lat))) ** 2
                if d < best[0]: best = (d, st)
    return best[1]

z = defaultdict(list)
for r in rows("2024_Gaz_zcta_national.txt"):
    z[r["GEOID"][:3]].append((float(r["INTPTLAT"]), float(r["INTPTLONG"])))
zip3 = {}
for k, v in sorted(z.items()):
    lat = sum(p[0] for p in v) / len(v); lng = sum(p[1] for p in v) / len(v)
    zip3[k] = [round(lat, 2), round(lng, 2), nearest_state(lat, lng)]

cities = set(FIXED)
for side in json.load(open(os.path.join(root, "src/data/ecnl-profiles.json"), encoding="utf-8")).values():
    for c in side:
        if c.get("l"): cities.add(c["l"])
cities |= set(json.load(open(os.path.join(root, "src/data/best-fit/mls-cities.json"), encoding="utf-8")).values())
extra = os.path.join(root, "scripts/best-fit-cities.txt")
if os.path.exists(extra):
    cities |= {l.strip() for l in open(extra, encoding="utf-8") if l.strip() and not l.startswith("#")}

# Fallback: county subdivisions (New England towns, PA/NJ/OH townships) for cities that aren't places.
cousubs = {}
if os.path.exists(os.path.join(gaz, "2024_Gaz_cousubs_national.txt")):
    for r in rows("2024_Gaz_cousubs_national.txt"):
        nm = re.sub(r"\s+(town|township|city|village|borough|plantation|charter township|gore|grant|location|purchase|unorganized territory)$", "", r["NAME"], flags=re.I).strip()
        key = f"{nm}, {r['USPS']}".lower()
        if key not in cousubs: cousubs[key] = (float(r["INTPTLAT"]), float(r["INTPTLONG"]), 0)

place, missing = {}, []
for c in sorted(cities - {"Not listed"}):
    if c in FIXED: place[c] = FIXED[c]; continue
    n = norm(c).lower()
    hit = places.get(n) or places.get(n.replace("st. ", "saint ")) or places.get(n.replace("mount ", "mt. ")) or cousubs.get(n) or cousubs.get(n.replace(" township", ""))
    if hit: place[c] = [round(hit[0], 3), round(hit[1], 3)]
    else: missing.append(c)

out = os.path.join(root, "src/data/best-fit/geo.json")
json.dump({"zip3": zip3, "state": state, "place": place}, open(out, "w", encoding="utf-8"), separators=(",", ":"))
print(f"zip3 {len(zip3)}  states {len(state)}  places {len(place)}  missing {len(missing)}: {missing[:80]}")
