"""Local places in Cambridge: City food establishment and food truck permits placed on the map,
with OpenStreetMap opening hours and websites where one listing clearly matches, plus shops,
bookstores, cinemas and theaters that need no food permit and come from OpenStreetMap alone.

Fetch once into a folder outside the repository, then build from those files. The build makes
no requests. A permit says the City approved a business to serve or sell food on a date. It does
not show that the business is open today. Hours are never filled in from a guess. A food place
found only in OpenStreetMap is left out and counted: a food business needs a City permit, and many
of those listings repeat a permit holder under another name. Some open places can be missing.

    python -m layers.storefronts --fetch /path/to/inputs
    python -m layers.storefronts /path/to/inputs --checked 2026-12-25 --write data/storefronts.json
"""
import argparse
from collections import Counter, defaultdict
import csv
from datetime import date
from difflib import SequenceMatcher
import gzip
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

from layers.shapes import BOUNDARY_COMMIT, BOUNDARY_URL, inside, load_boundary, local

ROOT = Path(__file__).resolve().parents[1]
FOOD_ID, TRUCK_ID = "iect-ma2e", "qweb-m8r8"
PORTAL = "https://data.cambridgema.gov"
OVERPASS = "https://overpass-api.de/api/interpreter"
AGENT = "open-cambridge-build/1.0"
DAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
SHORT = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
# Only the columns the map uses are requested. Applicant names and food truck business
# addresses, which can be a person's home, are never downloaded.
FOOD_FIELDS = ["id", "dba", "business_name", "full_address", "latitude", "longitude", "issue_date",
               "food_est_permit_type", "mbl"] + [d + "_hours" for d in DAYS]
TRUCK_FIELDS = (["id", "mobile_food_truck_name", "issue_date", "items_to_be_sold"]
                + ["hours_of_operation_" + d for d in DAYS] + ["location_of_food_truck_" + d for d in DAYS])
QUERY = """[out:json][timeout:90];
area["boundary"="administrative"]["wikidata"="Q49111"]->.c;
(
  nwr(area.c)["amenity"~"^(restaurant|cafe|fast_food|bar|pub|ice_cream|pharmacy|food_court|biergarten|fuel|cinema|theatre|nightclub|music_venue|arts_centre)$"]["name"];
  nwr(area.c)["shop"]["name"];
  nwr(area.c)["tourism"="hotel"]["name"];
);
out center tags;
"""
# A permit counts as current for one annual renewal cycle plus three months.
CURRENT_MONTHS = 15
KINDS = {"Non Alcohol": "Food service, no alcohol", "Alcohol": "Food and alcohol service",
         "Retail": "Food retail", "Package": "Package store", "Bakery": "Bakery"}
# Permit holders that are not storefronts a passerby can walk into: schools, child care, meal
# programs, places of worship, care homes, workplace and campus food service, and private clubs.
# A name rule can miss some and can be wrong, so the excluded count is published.
NOT_PUBLIC = re.compile(
    r"\b(school|preschool|schools|academy|montessori|child ?care|child development|day ?care|children'?s? "
    r"(center|village)|nursery|head start|after ?school|kindercare|youth center|youth on fire|shelter|"
    r"pantry|pantries|meals?|church|temple|parish|synagogue|hillel|salvation army|womanplace|clinic|"
    r"elder services|assisted living|nursing|hospital|huds|dining|cafeteria|micro ?market|micro ?mart|"
    r"eurest|aramark|sodexo(magic)?|compass group|flik|fooda|employee|google|takeda|novartis|moderna|"
    r"sanofi|amgen|astra ?zeneca|biogen|merck|bright horizons|apartments|porcellian|owl club|signet society|"
    r"delta kappa)\b|^cha\b|"
    r"\bschoolhouse\b", re.I)
JUNK_NAME = re.compile(r"^\s*(n/?a|none|same|institution/cafeteria|[\d/.-]+)?\s*$", re.I)
# City land use for care homes and boarding houses, whose dining rooms serve residents.
RESIDENT_ONLY = "Boarding House/Assisted Living"
# Listings of these kinds are not where a food permit is used, however alike the names are.
NOT_FOOD = {"tailor", "hairdresser", "beauty", "clothes", "shoes", "laundry", "dry_cleaning", "optician",
            "mobile_phone", "bicycle", "car_repair", "car", "estate_agent", "massage", "tattoo", "jewelry",
            "furniture", "copyshop", "travel_agency"}

# Everyday categories and the short label a card shows, by OpenStreetMap kind.
LABELS = {
    "cafe": {"cafe": "Cafe", "bakery": "Bakery", "pastry": "Bakery", "ice_cream": "Ice cream", "tea": "Tea shop",
             "confectionery": "Sweets", "chocolate": "Chocolate shop"},
    "food": {"restaurant": "Restaurant", "fast_food": "Quick bites", "bar": "Bar", "pub": "Pub",
             "food_court": "Food hall", "biergarten": "Beer garden", "nightclub": "Nightclub", "hotel": "Hotel dining"},
    "grocery": {"convenience": "Convenience store", "supermarket": "Supermarket", "grocery": "Grocery",
                "alcohol": "Wine & spirits", "wine": "Wine & spirits", "deli": "Deli", "cheese": "Cheese shop",
                "butcher": "Butcher", "seafood": "Fish market", "spices": "Spice shop", "health_food": "Health food",
                "fuel": "Gas station shop"},
    "books": {"books": "Bookstore"},
    "shop": {"pharmacy": "Pharmacy", "chemist": "Pharmacy", "department_store": "Department store",
             "clothes": "Clothing", "shoes": "Shoes", "jewelry": "Jewelry", "watches": "Watches",
             "fashion_accessories": "Accessories", "leather": "Leather goods", "gift": "Gifts",
             "stationery": "Stationery", "florist": "Florist", "toys": "Toys", "games": "Games",
             "music": "Records & music", "musical_instrument": "Musical instruments", "hifi": "Audio",
             "craft": "Craft supplies", "art": "Art gallery", "frame": "Framing", "photo": "Photo shop",
             "antiques": "Antiques", "second_hand": "Secondhand", "charity": "Thrift store",
             "bicycle": "Bike shop", "outdoor": "Outdoor gear", "sports": "Sporting goods",
             "electronics": "Electronics", "computer": "Computers", "mobile_phone": "Phone shop",
             "optician": "Eyewear", "cosmetics": "Cosmetics", "houseware": "Home goods",
             "interior_decoration": "Home goods", "furniture": "Furniture", "bed": "Bedding", "carpet": "Rugs",
             "hardware": "Hardware", "doityourself": "Hardware", "paint": "Paint", "garden_centre": "Garden center",
             "pet": "Pet supplies", "variety_store": "Variety store", "general": "General store"},
    "arts": {"cinema": "Cinema", "theatre": "Theater", "arts_centre": "Arts center"},
}
BY_KIND = {kind: (category, label) for category, kinds in LABELS.items() for kind, label in kinds.items()}
# Categories that need no food permit, so OpenStreetMap is the only source for them here.
LISTED = ("books", "shop", "arts")
# For a permit with no matched listing, words in the business name, first hit wins. Without one the
# permit type decides. This only picks an icon and a label.
BY_NAME = [(re.compile(rf"\b({words})\b", re.I), found) for words, found in (
    (r"coop|bookstore|bookshop", ("books", "Bookstore")),
    (r"diner|taqueria", ("food", "Restaurant")),
    (r"cinemas?", ("arts", "Cinema")),
    (r"theat(?:er|re)s?|comedy studio|arts?|museum", ("arts", "Arts & culture")),
    (r"cvs|walgreens|pharmacy|apothecary", ("shop", "Pharmacy")),
    (r"gift shop", ("shop", "Gifts")),
    (r"staples|t\.?j\.? ?maxx", ("shop", "Shop")),
    (r"ice cream|licks|ben & jerry'?s", ("cafe", "Ice cream")),
    (r"baker(?:y|ies)|boulangerie|bread|bagels?|donuts?|doughnuts?|cookies|macaron|dough", ("cafe", "Bakery")),
    (r"chocolates?|confections?", ("cafe", "Sweets")),
    (r"tea|teazzi|matcha|wantea|bestea|gong cha", ("cafe", "Tea shop")),
    (r"cafes?|caf\u00e9|caffe|coffee(?:house)?|starbucks|dunkin", ("cafe", "Cafe")),
    (r"sushi|genji|kikka", ("food", "Sushi counter")),
    (r"restaurant|taqueria|pizza|ramen|grille?|kitchen|bistro|diner|tacos?", ("food", "Restaurant")),
    (r"mobil|drive shell", ("grocery", "Gas station shop")),
    (r"convenience|markets?|marts?", ("grocery", "Market")),
)]
BY_TYPE = {"Food service, no alcohol": ("food", "Food & drink"), "Food and alcohol service": ("food", "Food & drink"),
           "Food retail": ("grocery", "Market"), "Package store": ("grocery", "Wine & spirits"),
           "Bakery": ("cafe", "Bakery")}


def category_of(permit_type, name, kind=None):
    """(category, label) from the matched listing, else the name, else the permit type."""
    if kind in BY_KIND:
        return BY_KIND[kind]
    for pattern, found in BY_NAME:
        if pattern.search(name):
            return found
    return BY_TYPE[permit_type]


def months_before(day, months):
    total = day.year * 12 + day.month - 1 - months
    return date(total // 12, total % 12 + 1, min(day.day, 28))


def clean(text, limit=None):
    """One line of plain text. Markup characters and control characters are removed."""
    text = re.sub(r"[\x00-\x1f<>]", " ", str(text or ""))
    text = re.sub(r"\s+", " ", text.replace("\u2013", "-").replace("\u2014", "-")).strip()
    if limit and len(text) > limit:
        text = text[:limit].rsplit(" ", 1)[0].rstrip(" ,;.") + "..."
    return text


def street_key(text):
    """'904 Massachusetts Avenue, Unit 2' and '904 Massachusetts Ave' name the same door."""
    s = str(text or "").split(",")[0].lower()
    s = re.sub(r"\b(unit|suite|ste|apt|floor|fl|rm|room)\b.*$|#.*$", "", s)
    for long, short in (("street", "st"), ("avenue", "ave"), ("road", "rd"), ("drive", "dr"), ("square", "sq"),
                        ("parkway", "pkwy"), ("place", "pl"), ("massachusetts", "mass"), ("mount", "mt"),
                        ("boulevard", "blvd"), ("court", "ct"), ("lane", "ln")):
        s = re.sub(rf"\b{long}\b", short, s)
    s = re.sub(r"^(\d+)-[a-z]\b", r"\1", s)
    return re.sub(r"[^a-z0-9-]", "", s)


def door_keys(text):
    """The address as written, then the first number of a range such as 97-99."""
    key = street_key(text)
    first = re.sub(r"^(\d+)[a-z]?-\d+[a-z]?", r"\1", key)
    return [key] if first == key else [key, first]


def words(name):
    s = unicodedata.normalize("NFKD", str(name or "")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"['`]", "", s.replace("\u2019", "").replace("&", " and "))
    return [w for w in re.findall(r"[a-z0-9]+", s)]


FILLER = {"the", "and", "inc", "llc", "co", "corp", "of", "at", "in", "restaurant", "cafe", "cambridge", "harvard",
          "square", "sq", "central", "kendall", "porter", "inman", "store", "shop", "food", "foods", "market",
          "bar", "kitchen", "grill", "house", "company", "ma", "mass", "ave", "st", "city", "new"}


def name_score(a, b):
    """2 for the same name, 1 when the distinctive words of one begin the other, else 0."""
    # "X @ Y" and "X kiosk in Y" name the host, such as a supermarket, after X.
    own = lambda name: words(re.split(r"@|\bkiosk in\b", str(name or ""), flags=re.I)[0])
    a, b = own(a), own(b)
    a = [w for w in a if not w.isdigit()] or a
    b = [w for w in b if not w.isdigit()] or b
    if not a or not b:
        return 0
    if "".join(a).removeprefix("the") == "".join(b).removeprefix("the"):
        return 2
    x = [w for w in a if w not in FILLER]
    y = [w for w in b if w not in FILLER]
    if not x or not y or x[0] != y[0] or len(x[0]) < 3:
        return 0
    short, long = sorted((x, y), key=len)
    return 1 if set(short) <= set(long) else 0


def segment_gap(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    length2 = dx * dx + dy * dy
    k = 0.0 if not length2 else max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length2))
    return math.hypot(a[0] + k * dx - p[0], a[1] + k * dy - p[1])


def polygon_gap(p, polygons):
    """Feet from a point to a footprint or lot in the walk's tenth-foot rings. Zero inside."""
    best = math.inf
    for rings in polygons:
        points = [[(r[i] / 10, r[i + 1] / 10) for i in range(0, len(r), 2)] for r in rings]
        if inside(p, points[0]) and not any(inside(p, hole) for hole in points[1:]):
            return 0.0
        for ring in points:
            for i in range(len(ring)):
                best = min(best, segment_gap(p, ring[i - 1], ring[i]))
    return best


class City:
    """Parcels, footprints and the City address list, as the map already ships them."""

    def __init__(self, parcels, buildings, addresses):
        self.parcels, self.buildings, self.boxes = parcels, buildings, None
        codes = Counter(p[1] for p in parcels)
        self.lot_of = {p[1]: i for i, p in enumerate(parcels) if codes[p[1]] == 1 and p[1].strip("- ")}
        self.doors = defaultdict(list)
        for a in addresses:
            self.doors[street_key(a["full_addr"])].append(a)
        self.on_lot, self.by_id = defaultdict(list), defaultdict(list)
        for b in buildings:
            if b[2] != "BLDG":
                continue
            self.by_id[b[0]].append(b)
            for lot, _share in b[5]:
                self.on_lot[lot].append(b)

    @classmethod
    def load(cls, root=ROOT):
        data = json.loads(gzip.decompress((root / "walk/sites.dat").read_bytes()))
        with (root / "data/addresses.csv").open(encoding="utf-8", newline="") as stream:
            return cls(data["P"], data["B"], list(csv.DictReader(stream)))

    def door(self, address):
        for key in door_keys(address):
            if key in self.doors:
                found = self.doors[key]
                # Two entries for one door must agree on the lot.
                if len({a["maplot"] for a in found}) == 1:
                    ids = {a["building_id"] for a in found}
                    point = local(float(found[0]["longitude"]), float(found[0]["latitude"])) if found[0]["latitude"] else None
                    return {"maplot": found[0]["maplot"], "building": ids.pop() if len(ids) == 1 else "",
                            "point": point}
        return None

    def match(self, point, address, maplot):
        """(lot index, footprint row), each None when the records do not agree."""
        door = self.door(address)
        lot = None
        for code in (maplot, door and door["maplot"]):
            i = self.lot_of.get(code or "")
            if i is not None and polygon_gap(point, self.parcels[i][8]) <= 100:
                lot = i
                break
        if lot is None:
            return None, None
        here = self.on_lot.get(lot, [])
        building = None
        named = [b for b in self.by_id.get(door["building"], []) if b in here] if door and door["building"] else []
        if len(named) == 1:
            building = named[0]
        else:
            under = [b for b in here if polygon_gap(point, b[3]) == 0]
            if len(under) == 1:
                building = under[0]
            elif len(here) == 1:
                building = here[0]
        if building is not None and polygon_gap(point, building[3]) > 150:
            building = None
        return lot, building[4] if building is not None else None

    def under(self, point):
        """The one footprint a point falls in and its only lot, for a listing with no usable address."""
        if self.boxes is None:
            self.boxes = []
            for b in (b for same in self.by_id.values() for b in same):
                ring = [v / 10 for rings in b[3] for v in rings[0]]
                self.boxes.append((min(ring[::2]), min(ring[1::2]), max(ring[::2]), max(ring[1::2]), b))
        x, y = point
        found = [b for west, south, east, north, b in self.boxes
                 if west <= x <= east and south <= y <= north and polygon_gap(point, b[3]) == 0]
        if len(found) != 1 or len(found[0][5]) != 1:
            return None, None
        return found[0][5][0][0], found[0][4]


def filed_hours(row, prefix):
    """The hours text exactly as filed, with identical neighboring days grouped."""
    groups = []
    for i, day in enumerate(DAYS):
        value = clean(row.get(prefix.format(day)), 40)
        if re.fullmatch(r"(?i)\s*(n/?a|none|0|tbd|-)?\s*", value):
            value = "Closed" if value == "0" else ""
        if value.lower() == "closed":
            value = "Closed"
        if groups and groups[-1][1] == value and groups[-1][2] == i - 1:
            groups[-1][2] = i
        else:
            groups.append([i, value, i])
    text = "; ".join(f"{SHORT[a] if a == b else SHORT[a] + '-' + SHORT[b]} {v}" for a, v, b in groups if v)
    return text or None


def by_id(rows):
    """The City keeps one ID through yearly renewals, renames and moves, so the newest
    filing under an ID replaces the older ones."""
    newest = {}
    for r in sorted(rows, key=lambda r: (r.get("issue_date", ""), int(r["id"]))):
        newest[r["id"]] = r
    return sorted(newest.values(), key=lambda r: (r.get("issue_date", ""), int(r["id"])))


def current_food(rows, since):
    """The latest recent permit for each business at each street address."""
    latest = {}
    for r in by_id(rows):
        if r.get("issue_date", "")[:10] < since:
            continue
        name = r.get("dba", "")
        if JUNK_NAME.match(name or ""):
            name = r.get("business_name", "")
        name = clean(name, 80)
        if not name or JUNK_NAME.match(name):
            continue
        key = (street_key(r.get("full_address")), "".join(words(name)))
        latest[key] = dict(r, name=name)
    # "La Saison" and "La Saison Bakery" at one door are one business.
    for door, name in sorted(latest):
        if (door, name) in latest and len(name) >= 5:
            for other_door, other in list(latest):
                if other_door == door and other != name and other.startswith(name):
                    pair = [latest[(door, name)], latest[(door, other)]]
                    keep = max(pair, key=lambda r: (r["issue_date"], int(r["id"])))
                    del latest[(door, other)]
                    latest[(door, name)] = keep
                    break
    return sorted(latest.values(), key=lambda r: int(r["id"]))


def osm_places(data):
    found = []
    for e in data.get("elements", []):
        tags = e.get("tags", {})
        at = e if "lat" in e else e.get("center")
        if not at or not tags.get("name"):
            continue
        found.append({"ref": f"{e['type']}/{e['id']}", "tags": tags, "point": local(at["lon"], at["lat"]),
                      "names": [tags[k] for k in ("name", "brand", "alt_name") if tags.get(k)],
                      "door": street_key(f"{tags.get('addr:housenumber', '')} {tags.get('addr:street', '')}")
                      if tags.get("addr:housenumber") and tags.get("addr:street") else None,
                      "kind": tags.get("amenity") or tags.get("shop") or tags.get("tourism")})
    return found


def match_osm(places, listings):
    """Pair a permit and a listing only when name and position agree and nothing else competes."""
    pairs = []
    for i, p in enumerate(places):
        near = []
        for j, o in enumerate(listings):
            if o["kind"] in NOT_FOOD:
                continue
            gap = math.hypot(o["point"][0] - p["point"][0], o["point"][1] - p["point"][1])
            same_door = o["door"] is not None and o["door"] in door_keys(p["address"])
            if gap > (400 if same_door else 200):
                continue
            if o["door"] and not same_door and gap > 80:
                continue
            # A hotel's company name also covers its restaurants, which keep their own listings.
            hotel = o["kind"] == "hotel"
            # The same goes for a counter filed under its host's company name.
            hosted = re.search(r"@|\bkiosk in\b", p["name"], re.I)
            mine = (p["name"],) if hotel or hosted else (p["name"], p.get("legal"))
            score = max(name_score(a, b) for a in mine if a for b in (o["names"][:1] if hotel else o["names"]))
            if score:
                near.append((score, same_door, -gap, j))
        near.sort(reverse=True)
        if not near:
            continue
        # Two listings that fit equally well leave the permit unmatched.
        if len(near) > 1 and near[0][:2] == near[1][:2] and abs(near[0][2] - near[1][2]) < 50:
            continue
        score, same_door, gap, j = near[0]
        pairs.append((score, same_door, gap, i, j))
    taken_p, taken_o, out = set(), set(), {}
    for score, same_door, gap, i, j in sorted(pairs, reverse=True):
        if i not in taken_p and j not in taken_o:
            taken_p.add(i)
            taken_o.add(j)
            out[i] = listings[j]
    return out


def website(tags):
    value = str(tags.get("website") or tags.get("contact:website") or "").split(";")[0].strip()
    if len(value) > 200 or re.search(r"[\s\"'<>\\]", value):
        return None
    url = urlsplit(value)
    return value if url.scheme in ("http", "https") and url.hostname and not url.username and not url.password else None


def point_of(row, city, ring):
    """The permit's own coordinates inside Cambridge, else the City's point for that address."""
    try:
        p = local(float(row["longitude"]), float(row["latitude"]))
        if inside(p, ring):
            return p, "permit"
    except (KeyError, ValueError):
        pass
    door = city.door(row.get("full_address"))
    if door and door["point"] and inside(door["point"], ring):
        return door["point"], "address"
    return None, None


def rounded(point):
    return [round(point[0], 1), round(point[1], 1)]


def build_places(rows, listings, city, ring, since, counts):
    places = []
    for r in current_food(rows, since):
        kind = KINDS.get(r.get("food_est_permit_type"))
        if not kind or NOT_PUBLIC.search(r["name"]):
            counts["excluded_not_public"] += 1
            continue
        point, _source = point_of(r, city, ring)
        if point is None:
            counts["excluded_no_location"] += 1
            continue
        address = clean(str(r.get("full_address", "")).split(",")[0], 60)
        lot, row = city.match(point, address, r.get("mbl"))
        if lot is not None and city.parcels[lot][7] == RESIDENT_ONLY:
            counts["excluded_not_public"] += 1
            continue
        places.append({"id": r["id"], "name": r["name"], "legal": clean(r.get("business_name"), 80), "type": kind,
                       "address": address, "issued": r["issue_date"][:10], "point": point, "lot_index": lot,
                       "row": row, "filed": filed_hours(r, "{}_hours")})
    matched = match_osm(places, listings)
    out = []
    for i, p in enumerate(places):
        o = matched.get(i)
        tags = o["tags"] if o else {}
        # A hotel's front desk hours are not the hours of a restaurant inside it.
        hours = None if tags.get("tourism") == "hotel" else clean(tags.get("opening_hours")) or None
        if hours and len(hours) > 255:
            hours = None
        category, label = category_of(p["type"], p["name"], o and o["kind"])
        record = {"id": p["id"], "name": p["name"], "category": category, "label": label, "type": p["type"], "address": p["address"], "issued": p["issued"],
                  "point": rounded(p["point"]),
                  "lot": city.parcels[p["lot_index"]][2] if p["lot_index"] is not None else None,
                  "row": p["row"], "opening_hours": hours, "website": website(tags), "osm": None, "filed": p["filed"]}
        if o:
            record["osm"] = {"ref": o["ref"], "name": clean(tags["name"], 80), "kind": o["kind"],
                             "hours_checked": clean(tags.get("check_date:opening_hours"), 10) or None}
        out.append(record)
    return out


def same_business(place, name, addresses, gap, reach):
    """True when a listing is a place already on the map, allowing for reordered words
    (Harvard Law Coop, The COOP Harvard Law) and small spelling differences at one door."""
    distinct = lambda text: [w for w in words(text) if w not in FILLER and not w.isdigit()]
    a, b = distinct(place["name"]), distinct(name)
    door = bool(place["address"]) and any(street_key(x) in door_keys(place["address"]) for x in addresses)
    if not door and gap > reach:
        return False
    if name_score(place["name"], name) or (a and set(a) == set(b)):
        return True
    return door and bool(a and b) and (
        a[0] == b[0] and len(a[0]) > 3 or SequenceMatcher(None, " ".join(a), " ".join(b)).ratio() > 0.85)


def build_listings(listings, places, city, ring, counts):
    """Shops, bookstores and arts venues that only OpenStreetMap records, one per name and spot."""
    used = {p["osm"]["ref"] for p in places if p["osm"]}
    out = []
    for o in sorted(listings, key=lambda o: o["ref"]):
        category, label = BY_KIND.get(o["kind"], (None, None))
        tags = o["tags"]
        if o["ref"] in used or category is None or tags.get("access") in ("private", "no"):
            continue
        if category not in LISTED:
            counts["excluded_osm_food_unmatched"] += 1
            continue
        if not inside(o["point"], ring):
            continue
        street = clean(str(tags.get("addr:street", "")).split(";")[0], 50)
        numbers = [clean(n, 12) for n in str(tags.get("addr:housenumber", "")).split(";") if n.strip()]
        addresses = [f"{n} {street}" for n in numbers] if street else []
        address = addresses[0] if addresses else None
        hours, site = clean(tags.get("opening_hours")) or None, website(tags)
        if hours and len(hours) > 255:
            hours = None
        # A bare name on a dot is too little to send someone to.
        if not (address or hours or site):
            counts["excluded_osm_bare_name"] += 1
            continue
        name = clean(tags["name"], 80)
        gap = lambda p: math.hypot(p["point"][0] - o["point"][0], p["point"][1] - o["point"][1])
        # A venue whose concession holds the permit under another name is one venue.
        if any(same_business(p, name, addresses, gap(p), 600) for p in places) or any(
                same_business(p, name, addresses, gap(p), 150) for p in out) or (
                category == "arts" and any(p["category"] == "arts" and gap(p) <= 150 for p in places)):
            counts["excluded_osm_duplicate"] += 1
            continue
        lot, row = city.match(o["point"], address, None) if address else (None, None)
        if lot is None:
            lot, row = city.under(o["point"])
        out.append({"id": o["ref"], "name": name, "category": category, "label": label, "address": address,
                    "point": rounded(o["point"]), "lot": city.parcels[lot][2] if lot is not None else None, "row": row,
                    "opening_hours": hours, "website": site, "kind": o["kind"],
                    "checked": clean(tags.get("check_date:opening_hours") or tags.get("check_date"), 10) or None})
    return out


ADDRESS_IN_TEXT = re.compile(
    r"\b\d+[A-Za-z]?\s+(?:[A-Za-z][A-Za-z.']*\s+){0,3}?(?:st|street|ave|avenue|dr|drive|rd|road|sq|square|way|pl|"
    r"place|pkwy|parkway|blvd|park|wharf|ct|court|ln|lane)\b", re.I)


def stop_location(text, city, ring):
    """A point only when the filed text holds exactly one street address the City lists."""
    if re.search(r"\b(somerville|boston|watertown|arlington)\b", text, re.I):
        return None
    doors = {}
    for found in ADDRESS_IN_TEXT.findall(text):
        door = city.door(found)
        if door and door["point"] and inside(door["point"], ring):
            doors[street_key(found)] = (clean(found), door["point"])
    return next(iter(doors.values())) if len(doors) == 1 else None


def build_trucks(rows, city, ring, since):
    latest = {}
    for r in by_id(rows):
        name = clean(r.get("mobile_food_truck_name"), 80)
        if name and not JUNK_NAME.match(name) and r.get("issue_date", "")[:10] >= since:
            latest["".join(words(name))] = dict(r, name=name)
    trucks = []
    for r in sorted(latest.values(), key=lambda r: (r["name"].lower(), int(r["id"]))):
        stops = {}
        for i, day in enumerate(DAYS):
            where = clean(r.get("location_of_food_truck_" + day), 120)
            hours = clean(r.get("hours_of_operation_" + day), 40)
            if not where or re.fullmatch(r"(?i)(n/?a|none|no|yes|closed|tbd|-|0)", where):
                continue
            stops.setdefault((where, hours), []).append(SHORT[i])
        out = []
        for (where, hours), days in stops.items():
            at = stop_location(where, city, ring)
            out.append({"days": days, "where": where, "hours": hours or None,
                        "address": at[0] if at else None, "point": rounded(at[1]) if at else None})
        trucks.append({"id": r["id"], "name": r["name"], "sells": clean(r.get("items_to_be_sold"), 120) or None,
                       "issued": r["issue_date"][:10], "stops": out})
    return trucks


def build(food, trucks, osm, boundary, checked, city=None):
    city = city or City.load()
    ring, boundary_digest = load_boundary(Path(boundary))
    read = lambda path: json.loads(Path(path).read_text(encoding="utf-8"))
    digest = lambda path: sha256(Path(path).read_bytes()).hexdigest()
    since = months_before(date.fromisoformat(checked), CURRENT_MONTHS).isoformat()
    listings = read(osm) if osm else None
    counts = Counter(excluded_not_public=0, excluded_no_location=0)
    found = osm_places(listings or {})
    places = build_places(read(food), found, city, ring, since, counts)
    counts.update(excluded_osm_food_unmatched=0, excluded_osm_bare_name=0, excluded_osm_duplicate=0)
    shops = build_listings(found, places, city, ring, counts)
    vans = build_trucks(read(trucks), city, ring, since)
    counts.update(places=len(places), matched_lot=sum(p["lot"] is not None for p in places),
                  matched_building=sum(p["row"] is not None for p in places),
                  matched_osm=sum(p["osm"] is not None for p in places),
                  with_opening_hours=sum(p["opening_hours"] is not None for p in places),
                  with_website=sum(p["website"] is not None for p in places),
                  with_filed_hours=sum(p["filed"] is not None for p in places),
                  listings=len(shops), listings_with_hours=sum(s["opening_hours"] is not None for s in shops),
                  listings_matched_building=sum(s["row"] is not None for s in shops),
                  trucks=len(vans), trucks_on_map=sum(any(s["point"] for s in t["stops"]) for t in vans))
    source = lambda ident, name, path: {"dataset": ident, "name": name, "publisher": "City of Cambridge Open Data",
                                        "url": f"{PORTAL}/d/{ident}", "license": "PDDL 1.0", "sha256": digest(path)}
    return {
        "schema_version": 1,
        "layer": "storefronts",
        "checked": checked,
        "current_since": since,
        "meaning": ("Food establishment and mobile food truck permits issued since current_since, one record per "
                    "business and street address. A permit is the City's approval on its issued date, not proof the "
                    "business is open. places and trucks are City permits. listings are shops, bookstores and arts "
                    "venues found only in OpenStreetMap, which no City record here confirms. category and label come "
                    "from the OpenStreetMap kind, else from words in the name or the permit type, and only choose an "
                    "icon and a heading. opening_hours and website come from a matched OpenStreetMap listing and are "
                    "null without one. filed is the hours text the applicant wrote on the permit, unverified. lot "
                    "and row are null unless the City's parcel number or address list agrees with the coordinates. "
                    "Schools, child care, meal programs, care homes, workplace and campus food service and private "
                    "clubs are left out by name and land use rules that can miss cases."),
        "grid": {"crs": "EPSG:2249", "unit": "US survey foot", "origin_east_north": [761000, 2963000],
                 "order": ["east", "north"], "precision_ft": 0.1},
        "sources": {
            "food": source(FOOD_ID, "Food Establishment Permits", food),
            "trucks": source(TRUCK_ID, "Mobile Food Truck Permits", trucks),
            "osm": {"name": "OpenStreetMap", "publisher": "OpenStreetMap contributors",
                    "url": "https://www.openstreetmap.org/copyright", "license": "ODbL 1.0",
                    "base": listings.get("osm3s", {}).get("timestamp_osm_base"), "sha256": digest(osm),
                    "fields": "all of listings; opening_hours, website and osm in places"} if listings else None,
            "boundary": {"url": BOUNDARY_URL, "publisher": "City of Cambridge GIS", "license": "PDDL 1.0",
                         "commit": BOUNDARY_COMMIT[0], "sha256": boundary_digest},
        },
        "counts": dict(sorted(counts.items())),
        "categories": dict(sorted(Counter([p["category"] for p in places + shops] + ["truck"] * len(vans)).items())),
        "places": places,
        "listings": shops,
        "trucks": vans,
    }


def dumps(data):
    """Compact and deterministic, with one record per line so changes can be reviewed."""
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    return (re.sub(r'\},\{"id":', '},\n{"id":', text) + "\n").encode("utf-8")


def get(url, data=None):
    with urlopen(Request(url, data=data, headers={"User-Agent": AGENT}), timeout=120) as response:
        return response.read()


def fetch(folder):
    folder.mkdir(parents=True, exist_ok=True)
    for name, ident, fields in (("food", FOOD_ID, FOOD_FIELDS), ("trucks", TRUCK_ID, TRUCK_FIELDS)):
        limit = 50000
        query = urlencode({"$select": ",".join(fields), "$order": ":id", "$limit": limit})
        raw = get(f"{PORTAL}/resource/{ident}.json?{query}")
        rows = json.loads(raw)
        if not rows or len(rows) >= limit:
            raise SystemExit(f"{name}: got {len(rows)} rows. Review the source before updating.")
        (folder / f"{name}.json").write_bytes(raw)
        print(f"{name}: {len(rows)} permit rows")
    (folder / "boundary.geojson").write_bytes(get(BOUNDARY_URL))
    try:
        raw = get(OVERPASS, urlencode({"data": QUERY}).encode())
        if not json.loads(raw).get("elements"):
            raise ValueError("no elements")
        (folder / "osm.json").write_bytes(raw)
        print(f"osm: {len(json.loads(raw)['elements'])} named listings")
    except (OSError, ValueError) as error:
        # Permits still build. Every opening_hours and website stays null.
        print(f"osm: unavailable ({error})")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("inputs", type=Path, nargs="?", help="Folder with food.json, trucks.json and boundary.geojson")
    parser.add_argument("--fetch", type=Path, help="Download the inputs into this folder")
    parser.add_argument("--checked", default=date.today().isoformat(), help="Date the sources were read")
    parser.add_argument("--write", type=Path, help="Write the JSON record here")
    args = parser.parse_args()
    if args.fetch:
        fetch(args.fetch)
    folder = args.inputs or args.fetch
    if not folder:
        parser.error("Give an input folder or --fetch")
    osm = folder / "osm.json"
    data = build(folder / "food.json", folder / "trucks.json", osm if osm.is_file() else None,
                 folder / "boundary.geojson", args.checked)
    if args.write:
        args.write.write_bytes(dumps(data))
    print(json.dumps(data["counts"], indent=2))
    print(f"{len(dumps(data))} bytes")


if __name__ == "__main__":
    main()
