#!/usr/bin/env python3
"""Test the 2024 Grand Junction Transit Study caveat (sec. 4.9, p. 4-16):
the regional model has Kendall-area employment growing ~17% over 2016 by 2040,
while CRA data show planned commercial development alone is ~50% over 2016.

We measure commercial (office, lab/R&D, retail/restaurant) floor area added in the
Kendall area since 2016 from the City of Cambridge Development Log, and compare it
with a 2016 base built from the city's BEUDO energy-disclosure filings for data
year 2016 (self-reported gross floor area by use, buildings >= 25,000 sf).

Areas:
  A. "half_mile": within 0.5 mile (2,640 ft) of the proposed Kendall Square stop
     (42.365359, -71.089645), the usual walk-up station area.
  B. "east_cambridge_area2": CDD neighborhoods 1 (East Cambridge) and 2 (Area 2/MIT),
     point-in-polygon on the city's official boundary file. Broader; includes
     Cambridge Crossing (North Point), CambridgeSide and the MIT campus.

Run:  python3 kendall_growth.py            (uses cached JSON in work-dev/ if present)
      python3 kendall_growth.py --refresh  (re-download)
"""
import json, math, os, re, sys, urllib.request, datetime, collections

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, "work-dev")
OUT = os.path.join(HERE, "kendall_growth.json")
UA = {"User-Agent": "open-data-client/1.0"}
SODA = "https://data.cambridgema.gov/resource/{}.json"
KENDALL = (42.365359, -71.089645)
HALF_MILE_FT = 2640.0

SOURCES = {
    "devlog_current_projects": ("wjwg-93qh", "Development Log Current Edition 2026 Q3"),
    "devlog_current_uses": ("5nqm-2ns2", "Development Log Current Edition Project Use Data 2026 Q2"),
    "devlog_hist_projects": ("a5ud-8kjv", "Development Log Historical Projects 1997 - 2025"),
    "devlog_hist_uses": ("r5mv-isth", "Development Log Historical Projects Use Data 1997 - 2025"),
    "devlog_hist_details": ("5432-hmix", "Development Log Historical Projects Additional Details 2011 - 2025"),
    "beudo": ("72g6-j7aq", "Cambridge Building Energy Use Disclosure Ordinance (BEUDO) Data 2015-2025"),
}
NBHD_URL = ("https://raw.githubusercontent.com/cambridgegis/cambridgegis_data/main/"
            "Boundary/CDD_Neighborhoods/BOUNDARY_CDDNeighborhoods.geojson")

# Development Log use types counted as commercial
DEV_COMMERCIAL = {"Office/R&D": "office_lab", "Lab/R&D": "office_lab",
                  "Retail": "retail", "Restaurant": "retail"}
# BEUDO (ENERGY STAR Portfolio Manager) property uses counted as commercial
BEUDO_COMMERCIAL = {
    "Office": "office_lab", "Financial Office": "office_lab", "Laboratory": "office_lab", "Medical Office": "office_lab",
    "Other - Technology/Science": "office_lab", "Mixed Use Property": "office_lab",
    "Retail Store": "retail", "Restaurant": "retail", "Fast Food Restaurant": "retail",
    "Other - Restaurant/Bar": "retail", "Bar/Nightclub": "retail", "Strip Mall": "retail",
    "Enclosed Mall": "retail", "Supermarket/Grocery Store": "retail", "Bank Branch": "retail",
    "Convenience Store without Gas Station": "retail", "Food Sales": "retail",
    "Food Service": "retail", "Other - Mall": "retail", "Lifestyle Center": "retail",
    "Personal Services (Health/Beauty, Dry Cleaning, etc)": "retail",
    "Wholesale Club/Supercenter": "retail", "Other - Specialty Hospital": None,
}
TYPE_FALLBACK = {"Office": "office_lab", "Technology/Science": "office_lab", "Retail": "retail"}
NEW_TYPES = {"New Construction", "New Construction/Alteration", "Addition", "Master Plan"}


def fetch(url, path, refresh):
    if os.path.exists(path) and not refresh:
        return json.load(open(path))
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        data = json.loads(r.read())
    json.dump(data, open(path, "w"))
    return data


def ft_from_kendall(lat, lon):
    dy = (lat - KENDALL[0]) * 364000.0
    dx = (lon - KENDALL[1]) * 364000.0 * math.cos(math.radians(KENDALL[0]))
    return math.hypot(dx, dy)


def in_poly(lon, lat, ring):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def main():
    refresh = "--refresh" in sys.argv
    os.makedirs(WORK, exist_ok=True)
    accessed = datetime.date.today().isoformat()
    d = {}
    for k, (rid, _) in SOURCES.items():
        if k == "beudo":
            url = SODA.format(rid) + "?$limit=50000&$where=data_year%20in('2015','2016','2017','2025')"
            d[k] = fetch(url, os.path.join(WORK, "beudo_2015_2016_2017_2025.json"), refresh)
        else:
            d[k] = fetch(SODA.format(rid) + "?$limit=50000", os.path.join(WORK, rid + ".json"), refresh)
    nb = fetch(NBHD_URL, os.path.join(WORK, "cdd_neighborhoods.geojson"), refresh)
    rings = [f["geometry"]["coordinates"][0] for f in nb["features"]
             if f["properties"]["N_HOOD"] in ("1", "2")]

    def areas(lat, lon):
        out = []
        if ft_from_kendall(lat, lon) <= HALF_MILE_FT:
            out.append("half_mile")
        if any(in_poly(lon, lat, r) for r in rings):
            out.append("east_cambridge_area2")
        return out

    # ---------------- 2016 base from BEUDO ----------------
    by_year = collections.defaultdict(dict)
    for r in d["beudo"]:
        by_year[r["data_year"]].setdefault(r["reporting_id"], r)
    unknown_uses = collections.Counter()

    def commercial_sf(r):
        out = collections.Counter()
        for m in re.finditer(r"([^,]+?) \(([\d.]+)\)", r.get("all_property_uses") or ""):
            use = m.group(1).strip()
            cat = BEUDO_COMMERCIAL.get(use, "skip")
            if cat == "skip":
                unknown_uses[use] += float(m.group(2))
            elif cat:
                out[cat] += float(m.group(2))
        return out

    def beudo_total(year, fallback=()):
        res = {a: collections.Counter() for a in ("half_mile", "east_cambridge_area2")}
        filled, missing = [], []
        for rid, r in by_year[year].items():
            if not r.get("latitude"):
                continue
            ar = areas(float(r["latitude"]), float(r["longitude"]))
            if not ar:
                continue
            src = r
            if not r.get("all_property_uses"):
                src = None
                for fy in fallback:
                    alt = by_year[fy].get(rid)
                    yb = int(r.get("year_built") or 0)
                    if alt and alt.get("all_property_uses") and (fy <= year or 0 < yb < int(year)):
                        src = alt
                        filled.append({"reporting_id": rid, "address": r.get("address"), "from_year": fy})
                        break
                if src is None and r.get("beudo_property_type") in TYPE_FALLBACK and r.get("property_gfa_self_reported_ft2"):
                    cat = TYPE_FALLBACK[r["beudo_property_type"]]
                    sf = float(r["property_gfa_self_reported_ft2"])
                    for a in ar:
                        res[a][cat] += sf
                    filled.append({"reporting_id": rid, "address": r.get("address"),
                                   "from": "self-reported GFA, BEUDO type " + r["beudo_property_type"], "sf": sf})
                    continue
                if src is None:
                    missing.append({"reporting_id": rid, "address": r.get("address"),
                                    "owner": r.get("owner"), "beudo_property_type": r.get("beudo_property_type"),
                                    "parcel_living_area": r.get("pd_parcel_living_area"), "areas": ar})
                    continue
            c = commercial_sf(src)
            for a in ar:
                res[a].update(c)
        return res, filled, missing

    base, base_filled, base_missing = beudo_total("2016", fallback=("2015", "2017"))
    now25, _, now25_missing = beudo_total("2025", fallback=())

    # ---------------- Development Log additions ----------------
    hist_uses = collections.defaultdict(list)
    for u in d["devlog_hist_uses"]:
        hist_uses[u["projectid"]].append(u)
    details = {r["projectid"]: r for r in d["devlog_hist_details"]}
    cur_uses = collections.defaultdict(list)
    for u in d["devlog_current_uses"]:
        cur_uses[u["project_id"]].append(u)

    projects = []
    for r in d["devlog_hist_projects"]:
        yr = int(r["yrcomplete"])
        if yr < 2016:
            continue
        uses = [(u["use_type"], float(u.get("gfa") or 0)) for u in hist_uses.get(r["projectid"], [])]
        if not uses:
            uses = [(r["use_type"], float(r.get("total_gfa") or 0))]
        ptype = details.get(r["projectid"], {}).get("project_type")
        bucket = "completed_2016" if yr == 2016 else "completed_2017_2025"
        projects.append(dict(id=r["projectid"], name=r["project_name"], address=r["address"],
                             status=r["status"], year_complete=yr, bucket=bucket, project_type=ptype,
                             lat=float(r["latitude"]), lon=float(r["longitude"]), uses=uses))
    cur_bucket = {
        "Complete": "completed_2026",
        "Building Permit Granted": "building_permit_or_under_construction",
        "Zoning Permit Granted or As of Right": "zoning_permit_granted",
        "Approved PUD/Master Plan Development Remaining": "approved_master_plan_remaining",
        "Design Review": "proposed_not_permitted",
        "Pre-Permitting": "proposed_not_permitted",
    }
    for r in d["devlog_current_projects"]:
        uses = [(u["use_type"], float(u.get("gfa") or 0)) for u in cur_uses.get(r["project_id"], [])]
        if not uses:
            uses = [(r["primary_use"], float(r.get("total_gfa") or 0))]
        projects.append(dict(id=r["project_id"], name=r["project_name"], address=r["address"],
                             status=r["status"], year_complete=r.get("year_complete"),
                             bucket=cur_bucket.get(r["status"], "other:" + r["status"]),
                             project_type=r.get("project_type"),
                             lat=float(r["latitude"]), lon=float(r["longitude"]), uses=uses))

    BUCKETS = ["completed_2016", "completed_2017_2025", "completed_2026",
               "building_permit_or_under_construction", "zoning_permit_granted",
               "approved_master_plan_remaining", "proposed_not_permitted"]
    results = {}
    for area in ("half_mile", "east_cambridge_area2"):
        tab = {b: {"office_lab": 0.0, "retail": 0.0, "hotel": 0.0,
                   "alteration_or_change_of_use_commercial": 0.0} for b in BUCKETS}
        plist = []
        for p in projects:
            if area not in areas(p["lat"], p["lon"]):
                continue
            is_new = p["project_type"] in NEW_TYPES or p["project_type"] is None
            com = 0.0
            for use, sf in p["uses"]:
                cat = DEV_COMMERCIAL.get(use)
                if use == "Hotel":
                    tab[p["bucket"]]["hotel"] += sf
                if cat:
                    com += sf
                    if is_new:
                        tab[p["bucket"]][cat] += sf
                    else:
                        tab[p["bucket"]]["alteration_or_change_of_use_commercial"] += sf
            if com > 0:
                plist.append(dict(name=p["name"], address=p["address"], status=p["status"],
                                  bucket=p["bucket"], year_complete=p["year_complete"],
                                  project_type=p["project_type"], commercial_sf=round(com),
                                  new_or_addition=is_new))
        b = base[area]
        base_total = b["office_lab"] + b["retail"]

        def s(bs, alt=False):
            t = sum(tab[x]["office_lab"] + tab[x]["retail"] for x in bs)
            if alt:
                t += sum(tab[x]["alteration_or_change_of_use_commercial"] for x in bs)
            return t
        built = ["completed_2017_2025", "completed_2026"]
        uc = built + ["building_permit_or_under_construction"]
        permitted = uc + ["zoning_permit_granted"]
        approved = permitted + ["approved_master_plan_remaining"]
        cum = {}
        for label, bs in [("built_2017_2026", built), ("plus_under_construction", uc),
                          ("plus_zoning_permits", permitted), ("plus_master_plan_remaining", approved)]:
            lo, hi = s(bs), s(bs, alt=True)
            cum[label] = {"sf_new_or_addition_only": round(lo), "sf_incl_alterations_changes_of_use": round(hi),
                          "pct_of_2016_base_low": round(100 * lo / base_total, 1) if base_total else None,
                          "pct_of_2016_base_high": round(100 * hi / base_total, 1) if base_total else None}
        b25 = now25[area]["office_lab"] + now25[area]["retail"]
        results[area] = {
            "sf_by_bucket_and_use": {k: {u: round(v) for u, v in vv.items()} for k, vv in tab.items()},
            "base_2016_beudo_commercial_sf": {"office_lab": round(b["office_lab"]), "retail": round(b["retail"]),
                                              "total": round(base_total)},
            "beudo_2025_commercial_sf": {"office_lab": round(now25[area]["office_lab"]),
                                         "retail": round(now25[area]["retail"]), "total": round(b25),
                                         "pct_change_vs_2016": round(100 * (b25 - base_total) / base_total, 1)
                                         if base_total else None},
            "cumulative_additions_vs_2016_base": cum,
            "largest_projects": sorted(plist, key=lambda x: -x["commercial_sf"])[:15],
        }

    out = {
        "question": "Is Kendall-area commercial growth since 2016 closer to the model's ~17% employment growth "
                    "or the CRA's ~50% planned commercial increase (2024 GJ Transit Study sec. 4.9, p. 4-16)?",
        "area_definitions": {
            "half_mile": "Within 2,640 ft of proposed Kendall Square stop (42.365359, -71.089645).",
            "east_cambridge_area2": "CDD neighborhoods 1 East Cambridge + 2 Area 2/MIT (official boundary file).",
            "study_meaning": "The study says only 'the Kendall Square area' citing CRA data; it does not define "
                             "the boundary. Neither area here is guaranteed to match it.",
        },
        "method": {
            "additions": "Development Log gross floor area for Office/R&D, Lab/R&D, Retail, Restaurant uses "
                         "(per-use rows where available, else project total and primary use). Completed "
                         "2017-2026 count as growth over 2016; 2016 completions reported separately. "
                         "'Low' counts new construction and additions only; 'high' also counts "
                         "alterations/changes of use, which may convert space that was already commercial.",
            "base_2016": "BEUDO data year 2016, deduplicated by reporting_id, commercial property uses "
                         "(Office, Laboratory, Medical Office, Other - Technology/Science, retail and "
                         "restaurant uses) by self-reported GFA. Reports with no use breakdown filled from "
                         "2015 (or 2017 if built before 2016), else from total self-reported GFA when the "
                         "BEUDO property type is Office, Technology/Science or Retail. College/University, hotel, parking, data "
                         "center, residential and industrial uses excluded.",
            "not_netted": "Development Log GFA is gross; demolished space is not subtracted.",
        },
        "results": results,
        "base_2016_reports_filled_from_other_year": base_filled,
        "base_2016_reports_without_use_data_in_area": base_missing,
        "beudo_uses_seen_but_not_classified_citywide_sf": {k: round(v) for k, v in unknown_uses.most_common(40)},
        "public_2016_commercial_base_found": "No published 2016 commercial floor area for the Kendall area was "
                                             "found on cambridgema.gov or cambridgeredevelopment.org; the BEUDO "
                                             "sum is our own reconstruction.",
        "sources": [{"name": n, "url": "https://data.cambridgema.gov/d/" + rid, "api": SODA.format(rid),
                     "accessed": accessed} for rid, n in SOURCES.values()] +
                   [{"name": "CDD neighborhood boundaries (City of Cambridge GIS)", "url": NBHD_URL,
                     "accessed": accessed},
                    {"name": "2024 Grand Junction Transit Study, sec. 4.9 Caveats, p. 4-16",
                     "url": None, "accessed": accessed}],
    }
    json.dump(out, open(OUT, "w"), indent=1)
    for area, r in results.items():
        print(area, json.dumps(r["base_2016_beudo_commercial_sf"]), json.dumps(r["beudo_2025_commercial_sf"]))
        for k, v in r["cumulative_additions_vs_2016_base"].items():
            print("  ", k, v)
        print("   2016 completions:", r["sf_by_bucket_and_use"]["completed_2016"])
        print("   proposed:", r["sf_by_bucket_and_use"]["proposed_not_permitted"])
        for p in r["largest_projects"][:10]:
            print("    ", p["commercial_sf"], p["bucket"], p["project_type"], p["name"])
    print("unclassified:", out["beudo_uses_seen_but_not_classified_citywide_sf"])
    print("missing base:", [(m["address"], m["beudo_property_type"]) for m in base_missing])


if __name__ == "__main__":
    main()
