#!/usr/bin/env python3
"""Value capture estimate for the Grand Junction passenger rail proposal.

Question: how much taxable property sits within a half mile (2,640 ft) of the
four proposed Grand Junction stops, how much has it grown since FY2017, and what
could a District Improvement Financing district (M.G.L. c. 40Q) raise toward the
2024 study's capital cost ($331M to $667M, core route, battery-electric 2-car to
4-car, 2024 dollars; Grand Junction Transit Study, Oct 2024, Table 55)?

Data
  * City of Cambridge Property Database FY2016-FY2027 (Socrata eey2-rv59), rows for
    FY2017 and FY2027, a few columns only (no owner fields). Cached in work-assess/.
    One row per building; parcel values repeat across a parcel's buildings, so rows
    are deduplicated by pid (checked: no pid has differing values).
  * Parcel location follows the repo convention: each assessing record's gisid is
    joined to data/cambridge-parcels-fy2027.csv on `ml`, and the parcel's MassGIS
    loc_id (F_x_y, Mass. State Plane NAD83 feet, EPSG:2249, a point inside the
    parcel) gives its position. Records whose gisid is not in the FY2027 parcel file
    (mostly parcels since merged or split) fall back to the database's own
    latitude/longitude. Match rates are written to the output.
  * Development Log Current Edition (wjwg-93qh), already cached in work-dev/ by
    kendall_growth.py, for the approved commercial pipeline.
  * BEUDO 2025 commercial floor area within a half mile of the Kendall stop, from
    kendall_growth.json, to turn pipeline square feet into assessed value.

Use classes (Massachusetts state class codes): 1xx and 013 residential; 3xx, 4xx,
031 and 041 commercial/industrial (Cambridge taxes C and I at one rate); 9xx exempt
(MIT, Harvard, government; PILOT payments not counted). Mixed-use parcels (013, 031,
041) are billed split in reality; the database gives no split, so each is assigned to
its primary use. Personal property (business equipment) is not in the database and
is left out, so commercial tax is understated.

Run:  python3 value_capture.py            (uses cached files in work-assess/)
      python3 value_capture.py --refresh  (re-download the two assessment years)
"""
import csv, json, math, os, sys, urllib.parse, urllib.request, collections

from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
WORK = os.path.join(HERE, "work-assess")
OUT = os.path.join(HERE, "value_capture.json")
PARCELS = os.path.join(ROOT, "data", "cambridge-parcels-fy2027.csv")
UA = {"User-Agent": "open-data-client/1.0"}
DATASET = "eey2-rv59"
COLS = ("pid,gisid,map_lot,latitude,longitude,stateclasscode,propertyclass,taxdistrict,"
        "residentialexemption,landvalue,buildingvalue,assessedvalue,yearofassessment,interior_livingarea")
HALF_MILE_FT = 2640.0
YEARS = (2017, 2027)

# Published tax rates, per $1,000 of assessed value.
RATES = {
    2027: {"residential": 6.95, "commercial": 16.99,
           "source": "City of Cambridge Finance Dept., Property Tax Information, 'FY2027 Tax Rates (per $1,000)' "
                     "https://www.cambridgema.gov/Departments/Finance/propertytaxinformation (checked 2026-12-25)"},
    2017: {"residential": 6.49, "commercial": 16.12,
           "source": "City of Cambridge, FY18 'Understanding Your Taxes' newsletter (Sept 2017), FY17 rate tables "
                     "https://cambridgema.gov/Departments/Finance/publications/2017/09/fy18understandingyourtaxesnewsletter"},
}
# FY17 residential exemption published by the city, used to check our estimate.
FY17_EXEMPTION_PUBLISHED = 315191

# Cost range from the 2024 study (Table 55, core route, battery-electric).
COST_LOW, COST_HIGH = 331.26e6, 667.26e6

# DIF scenario assumptions
HORIZON = 30
CAPTURE_SHARES = (0.10, 0.25, 0.50)
REAL_GROWTH = (0.02, 0.03)
INFLATION = 0.025          # applied so the stream is nominal, matching a nominal bond rate
BOND_RATE = 0.045          # assumed 30-year tax-exempt municipal rate (Cambridge is rated AAA)
COVERAGE = 1.25            # typical debt service coverage required for increment-backed bonds
PIPELINE_PHASE_YEAR = {    # year in which pipeline space is assumed to enter the tax roll
    "Building Permit Granted": 3,
    "Zoning Permit Granted or As of Right": 6,
    "Approved PUD/Master Plan Development Remaining": 10,
}
PIPELINE_USES = {"Office/R&D", "Lab/R&D", "Retail", "Hotel"}

TO_SP = Transformer.from_crs("EPSG:4326", "EPSG:2249", always_xy=True)


def fetch(year):
    os.makedirs(WORK, exist_ok=True)
    path = os.path.join(WORK, f"fy{year}.csv")
    if os.path.exists(path) and "--refresh" not in sys.argv:
        return path
    q = urllib.parse.urlencode({"$select": COLS, "$where": f"yearofassessment={year}", "$limit": 50000})
    url = f"https://data.cambridgema.gov/resource/{DATASET}.csv?{q}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        data = r.read()
    if len(data) > 5_000_000:
        raise SystemExit(f"FY{year} download is {len(data)} bytes, over the 5 MB limit")
    open(path, "wb").write(data)
    return path


def use_of(code):
    c = code.zfill(3)
    if c == "013" or c[0] == "1":
        return "residential"
    if c in ("031", "041") or c[0] in "34":
        return "commercial"
    if c[0] == "9":
        return "exempt"
    return "other"


def num(s):
    try:
        return float(s)
    except (TypeError, ValueError):
        return 0.0


def load_parcel_points():
    pts = {}
    for row in csv.DictReader(open(PARCELS, newline="")):
        lid = row["loc_id"]
        if not lid.startswith("F_"):
            continue
        _, x, y = lid.split("_")
        # prefer ordinary/TAX parcels over ROW records when an ml repeats
        if row["ml"] in pts and row["poly_type"] not in ("", "TAX"):
            continue
        pts[row["ml"]] = (float(x), float(y))
    return pts


def load_stations():
    st = json.load(open(os.path.join(HERE, "stations.json")))
    out = {}
    for k, v in st.items():
        if k.startswith("X "):
            continue
        out[k] = TO_SP.transform(v["lon"], v["lat"])
    return out


def load_year(year, pts, stations):
    rows = {}
    for x in csv.DictReader(open(fetch(year), newline="")):
        rows.setdefault(x["pid"], x)   # dedupe repeated building rows
    recs, how = [], collections.Counter()
    for x in rows.values():
        p = pts.get(x["gisid"])
        if p is None and x["map_lot"]:
            p = pts.get("-".join(x["map_lot"].split("-")[:2]))
        if p is not None:
            how["parcel_file_loc_id"] += 1
        elif x["latitude"] and x["longitude"]:
            p = TO_SP.transform(num(x["longitude"]), num(x["latitude"]))
            how["database_lat_lon"] += 1
        else:
            how["unlocated"] += 1
        near = []
        if p is not None:
            near = [k for k, (sx, sy) in stations.items() if math.hypot(p[0] - sx, p[1] - sy) <= HALF_MILE_FT]
        recs.append({
            "pid": x["pid"], "gisid": x["gisid"], "use": use_of(x["stateclasscode"]),
            "value": num(x["assessedvalue"]), "land": num(x["landvalue"]), "bldg": num(x["buildingvalue"]),
            "exempt_flag": x["residentialexemption"].strip().lower() == "true", "near": near,
            "unlocated_value": num(x["assessedvalue"]) if p is None else 0.0,
        })
    return recs, dict(how)


def estimate_exemption(recs):
    """City formula: 30% of the average assessed value of residential parcels."""
    vals = [r["value"] for r in recs if r["use"] == "residential" and r["value"] > 0]
    return 0.30 * sum(vals) / len(vals)


def tax(r, rates, exemption):
    if r["use"] == "residential":
        v = max(0.0, r["value"] - (exemption if r["exempt_flag"] else 0.0))
        return v * rates["residential"] / 1000
    if r["use"] == "commercial":
        return r["value"] * rates["commercial"] / 1000
    return 0.0


def summarize(recs, select, rates, exemption):
    s = collections.defaultdict(float)
    for r in recs:
        if not select(r):
            continue
        u = r["use"]
        s[f"{u}_value"] += r["value"]
        s[f"{u}_land"] += r["land"]
        s[f"{u}_building"] += r["bldg"]
        s[f"{u}_parcels"] += 1
        if u in ("residential", "commercial"):
            s[f"{u}_tax"] += tax(r, rates, exemption)
    s["taxable_value"] = s["residential_value"] + s["commercial_value"]
    s["total_tax"] = s["residential_tax"] + s["commercial_tax"]
    return {k: round(v) for k, v in sorted(s.items())}


def pipeline_sf(stations):
    """Commercial floor area in the approved pipeline within the half-mile zone. Uses the
    per-use rows (5nqm-2ns2) where a project has them, else the project total and primary use.
    Projects that replace an existing taxable building are left out (no net figure available).
    Residential pipeline space is left out (conservative)."""
    projects_raw = json.load(open(os.path.join(HERE, "work-dev", "wjwg-93qh.json")))
    uses = collections.defaultdict(list)
    for u in json.load(open(os.path.join(HERE, "work-dev", "5nqm-2ns2.json"))):
        uses[u.get("project_id")].append(u)
    out = collections.defaultdict(float)
    projects, skipped = [], []
    for p in projects_raw:
        if p.get("status") not in PIPELINE_PHASE_YEAR or not p.get("latitude"):
            continue
        x, y = TO_SP.transform(float(p["longitude"]), float(p["latitude"]))
        if not any(math.hypot(x - sx, y - sy) <= HALF_MILE_FT for sx, sy in stations.values()):
            continue
        name = p.get("project_name") or p.get("address")
        if uses.get(p["project_id"]):
            gfa = sum(num(u.get("gfa")) for u in uses[p["project_id"]] if u.get("use_type") in PIPELINE_USES)
        else:
            gfa = num(p.get("total_gfa")) if p.get("primary_use") in PIPELINE_USES else 0.0
        if gfa <= 0:
            continue
        if "replace" in (p.get("project_description") or "").lower():
            skipped.append({"name": name, "gfa_sf": gfa, "reason": "replaces an existing building"})
            continue
        out[p["status"]] += gfa
        projects.append({"name": name, "status": p["status"], "commercial_gfa_sf": gfa})
    return dict(out), projects, skipped


def dif_stream(base_value, base_comm_share, rates, growth, extra_value_by_year=None):
    """Annual tax increment (nominal) over a FY2027 base, at FY2027 rates held constant
    in real terms. Taxable value grows at `growth` real plus INFLATION; extra_value_by_year
    adds pipeline value (FY2027 dollars) from a given year on."""
    blended = (base_comm_share * rates["commercial"] + (1 - base_comm_share) * rates["residential"]) / 1000
    stream = []
    for t in range(1, HORIZON + 1):
        real_v = base_value * (1 + growth) ** t
        inc_real = (real_v - base_value) * blended
        if extra_value_by_year:
            inc_real += sum(v for yr, v in extra_value_by_year if t >= yr) * rates["commercial"] / 1000
        stream.append(inc_real * (1 + INFLATION) ** t)
    return stream


def pv(stream, rate):
    return sum(v / (1 + rate) ** (t + 1) for t, v in enumerate(stream))


def main():
    pts = load_parcel_points()
    stations = load_stations()
    data, location, exemptions = {}, {}, {}
    for y in YEARS:
        recs, how = load_year(y, pts, stations)
        data[y], location[y] = recs, how
        exemptions[y] = estimate_exemption(recs)

    zone = lambda r: bool(r["near"])
    city = lambda r: True
    res = {"by_year": {}, "by_stop_fy2027": {}}
    for y in YEARS:
        res["by_year"][f"FY{y}"] = {
            "half_mile_union": summarize(data[y], zone, RATES[y], exemptions[y]),
            "citywide": summarize(data[y], city, RATES[y], exemptions[y]),
            "half_mile_union_at_fy2027_rates": summarize(data[y], zone, RATES[2027], exemptions[2027]),
        }
    for k in stations:
        res["by_stop_fy2027"][k] = summarize(data[2027], lambda r, k=k: k in r["near"], RATES[2027], exemptions[2027])

    z17, z27 = res["by_year"]["FY2017"]["half_mile_union"], res["by_year"]["FY2027"]["half_mile_union"]
    c17, c27 = res["by_year"]["FY2017"]["citywide"], res["by_year"]["FY2027"]["citywide"]
    z17r = res["by_year"]["FY2017"]["half_mile_union_at_fy2027_rates"]
    pct = lambda a, b: round(100 * (b - a) / a, 1) if a else None

    growth = {
        "taxable_value_change": z27["taxable_value"] - z17["taxable_value"],
        "taxable_value_pct": pct(z17["taxable_value"], z27["taxable_value"]),
        "commercial_value_pct": pct(z17["commercial_value"], z27["commercial_value"]),
        "residential_value_pct": pct(z17["residential_value"], z27["residential_value"]),
        "citywide_taxable_value_pct": pct(c17["taxable_value"], c27["taxable_value"]),
        "zone_share_of_city_taxable_value_fy2017_pct": round(100 * z17["taxable_value"] / c17["taxable_value"], 1),
        "zone_share_of_city_taxable_value_fy2027_pct": round(100 * z27["taxable_value"] / c27["taxable_value"], 1),
        "zone_share_of_city_real_estate_tax_fy2027_pct": round(100 * z27["total_tax"] / c27["total_tax"], 1),
        "zone_share_of_city_commercial_value_fy2027_pct": round(100 * z27["commercial_value"] / c27["commercial_value"], 1),
        "zone_share_of_growth_in_city_taxable_value_pct": round(
            100 * (z27["taxable_value"] - z17["taxable_value"]) / (c27["taxable_value"] - c17["taxable_value"]), 1),
        "annual_tax_fy2027": z27["total_tax"],
        "annual_tax_fy2017_actual_rates": z17["total_tax"],
        "annual_tax_change_actual_rates": z27["total_tax"] - z17["total_tax"],
        "increment_at_fy2027_rates": z27["total_tax"] - z17r["total_tax"],
        "increment_at_fy2027_rates_note": (
            "What a DIF drawn in 2016 with an FY2017 base would be capturing today at 100 percent: FY2027 tax on FY2027 "
            "values minus FY2027 tax on FY2017 values. Includes appreciation of existing buildings as well as new "
            "construction."),
    }

    # New-construction proxy: commercial parcels in the zone whose building value at least doubled, or
    # parcels taxable in FY2027 that were exempt or absent in FY2017.
    b17 = {r["gisid"]: r for r in data[2017] if r["near"]}
    newc = 0.0
    for r in data[2027]:
        if not r["near"] or r["use"] != "commercial":
            continue
        o = b17.get(r["gisid"])
        if o is None or o["use"] != "commercial" or (r["bldg"] > 2 * o["bldg"] and r["bldg"] - o["bldg"] > 10e6):
            newc += r["value"] - (o["value"] if o and o["use"] == "commercial" else 0.0)
    growth["commercial_value_change_on_parcels_with_major_new_construction_proxy"] = round(newc)
    growth["commercial_value_change_total"] = z27["commercial_value"] - z17["commercial_value"]

    # DIF scenarios: new district, FY2027 base.
    base = z27["taxable_value"]
    comm_share = z27["commercial_value"] / base
    pipe_sf, pipe_projects, pipe_skipped = pipeline_sf(stations)
    kg = json.load(open(os.path.join(HERE, "kendall_growth.json")))
    beudo_sf = kg["results"]["half_mile"]["beudo_2025_commercial_sf"]["total"]
    kendall_comm_value = res["by_stop_fy2027"]["Kendall Square"]["commercial_value"]
    value_per_sf = kendall_comm_value / beudo_sf
    extra = [(PIPELINE_PHASE_YEAR[s], sf * value_per_sf) for s, sf in pipe_sf.items()]

    scenarios = []
    streams = {f"real_growth_{int(g*100)}pct": dif_stream(base, comm_share, RATES[2027], g) for g in REAL_GROWTH}
    streams["pipeline_only_no_other_growth"] = dif_stream(base, comm_share, RATES[2027], 0.0, extra)
    streams["pipeline_plus_1pct_real_growth"] = dif_stream(base, comm_share, RATES[2027], 0.01, extra)
    for name, st in streams.items():
        real = [v / (1 + INFLATION) ** (t + 1) for t, v in enumerate(st)]
        for s in CAPTURE_SHARES:
            cap = [v * s for v in st]
            pv_cap = pv(cap, BOND_RATE)
            scenarios.append({
                "growth_case": name, "capture_share": s,
                "captured_year_10_fy2027_dollars": round(real[9] * s),
                "captured_year_30_fy2027_dollars": round(real[29] * s),
                "captured_30yr_total_fy2027_dollars": round(sum(real) * s),
                "captured_30yr_total_nominal": round(sum(cap)),
                "present_value_at_bond_rate": round(pv_cap),
                "bonding_capacity_estimate": round(pv_cap / COVERAGE),
                "share_of_cost_low_pct": round(100 * pv_cap / COVERAGE / COST_LOW, 0),
                "share_of_cost_high_pct": round(100 * pv_cap / COVERAGE / COST_HIGH, 0),
            })

    out = {
        "question": "How much could Cambridge raise toward the Grand Junction rail project through value capture near the four proposed stops?",
        "label": "Estimates. Assessed values, not market values. Not a fiscal analysis by the city.",
        "area": "Union of 2,640 ft circles around the four proposed stops in stations.json (Cambridgeport, Mass. Ave, Kendall Square, Eastern Cambridge); a parcel counts once even if near two stops. Distance measured to the parcel's loc_id point.",
        "location_method": location,
        "unlocated_value": {f"FY{y}": round(sum(r["unlocated_value"] for r in data[y])) for y in YEARS},
        "tax_rates_per_1000": RATES,
        "residential_exemption": {
            "fy2027_estimate": round(exemptions[2027]), "fy2017_estimate": round(exemptions[2017]),
            "fy2017_published": FY17_EXEMPTION_PUBLISHED,
            "method": "30 percent of the mean assessed value of residential parcels (city formula), applied to parcels flagged residentialexemption=True.",
        },
        "results": res,
        "growth_since_fy2017": growth,
        "dif_assumptions": {
            "base_year": "FY2027 (a new district; the FY2017-to-FY2027 growth is already in the general fund and is not counted)",
            "base_taxable_value": round(base), "commercial_share_of_base": round(comm_share, 3),
            "rates": "FY2027 rates held constant in real terms",
            "real_growth_cases": REAL_GROWTH, "inflation": INFLATION, "bond_rate": BOND_RATE,
            "coverage_ratio": COVERAGE, "horizon_years": HORIZON,
            "bonding_capacity": "present value of the captured stream at the bond rate, divided by the coverage ratio",
            "pipeline": {
                "source": "Cambridge Development Log Current Edition, projects (Socrata wjwg-93qh) and per-use floor area (5nqm-2ns2), cached in work-dev/",
                "statuses_and_entry_year": PIPELINE_PHASE_YEAR, "uses": sorted(PIPELINE_USES),
                "gfa_sf_by_status": {k: round(v) for k, v in pipe_sf.items()},
                "projects": pipe_projects, "left_out": pipe_skipped,
                "assessed_value_per_sf": round(value_per_sf),
                "value_per_sf_method": "FY2027 commercial/industrial assessed value within a half mile of the Kendall stop divided by BEUDO 2025 commercial floor area in the same circle (kendall_growth.json). BEUDO covers buildings of 25,000 sf or more, so this average leans high; new lab buildings are often assessed above the average.",
            },
        },
        "dif_scenarios": scenarios,
        "cost_2024_study": {"low": COST_LOW, "high": COST_HIGH,
                            "source": "Grand Junction Transit Study (Oct 2024), Table 55: Alternative #1 battery-electric, $331.26M (2-car) to $667.26M (4-car)"},
        "precedents": [
            {"item": "BXP (Boston Properties) paid for the 2024 Grand Junction Transit Study as mitigation for expanded development rights in the Kendall Square Urban Redevelopment Project (KSURP).",
             "source": "Grand Junction Transit Study (Oct 2024), CRA cover letter by Tom Evans, Executive Director", "verified": True},
             {"item": "The CRA letter says East Cambridge development already supports a commuter bus (EZRide, run by the Charles River TMA, over 5,300 weekday boardings in 2020) and that innovative ways to fund the rail service are worth exploring.",
             "source": "Grand Junction Transit Study (Oct 2024), CRA cover letter and sec. on EZRide", "verified": True},
            {"item": "KSURP Amendment No. 10 (2015, CRA and Boston Properties) set up a Kendall Square Enhanced Transit Fund; a 2015 CRA presentation to the city's Transit Committee listed Grand Junction transit among candidate projects.",
             "source": "https://www.cambridgema.gov/-/media/Files/CDD/Transportation/transitcommittee/2015/10oct/transit_cmte_CRAPresentation_20151007.pdf ; https://www.cambridgeredevelopment.org/s/KSURP-Plan-Amendments-1-10.pdf",
             "verified": False, "note": "Seen in search summaries of these documents; not read in full."},
            {"item": "MXD Infill Development Concept Plan Amendment 2 (2022): a reported $1.1 million joint contribution toward the Kendall Square Transit Enhancement Program (KSTEP) for 800,000 sf of added development.",
             "source": "City of Cambridge special permit PB #315 Amendment 2 documents (cambridgema.gov, sp315)", "verified": False,
             "note": "From a search summary; the memo URL returned 404 when checked 2026-12-25."},
            {"item": "Volpe (Kendall Common, MIT) zoning, approved Oct 2017: a $25.5 million commitment for on-site community space; contributions to transit programs, the Affordable Housing Trust and a nonprofit fund; a community path on MIT land in the Grand Junction corridor; and an MIT estimate of about $23 million a year in new taxes on land that was federal and tax-exempt.",
             "source": "https://news.mit.edu/2017/cambridge-city-council-approves-mit-volpe-zoning-petition-1023", "verified": True},
            {"item": "A later MIT update reportedly lists about $8.5 million for transit improvements and $8.5 million for a nonprofit community fund at Volpe.",
             "source": "https://news.mit.edu/2021/volpe-project-prepares-design-1007", "verified": False, "note": "From a search summary; not read in full."},
        ],
        "caveats": [
            "Assessed value is the city's mass-appraisal estimate of full and fair cash value as of January 1 before the fiscal year; it is not a sale price.",
            "Proposition 2 1/2 caps the total levy. Rising values on existing property do not by themselves raise more money citywide; they lower rates or shift the burden. Only new growth (new construction and improvements) adds levy capacity. A DIF dedicates a share of increment to the district, so in practice it redirects money the general fund would otherwise get, mostly from new construction.",
            "Commercial and residential rates are set each year through classification, so a parcel's tax can change with the shift even if its value does not.",
            "Personal property tax, PILOT payments from MIT and Harvard, and the residential exemption's exact amount are not modeled exactly; exempt institutional land is left out.",
            "Mixed-use parcels are assigned to their primary use.",
            "c. 40Q lets a city designate a development district, adopt a development program and an invested revenue plan by council vote, and dedicate a share of tax increment to public works in the district, including transit facilities, or to pay debt on them. The 2016 Municipal Modernization Act removed the earlier state approval step (to be confirmed with counsel). Bonds count against the city's debt limits unless issued as revenue bonds. An MBTA-run service would also need the state as partner, and operating costs are separate.",
            "Commercial values in this area rose fast through FY2027 (lab demand); lab vacancy rose sharply from 2023, so future growth could be slower than past growth.",
        ],
    }
    json.dump(out, open(OUT, "w"), indent=1)
    print(json.dumps({"growth": growth, "exemptions": out["residential_exemption"], "location": location,
                      "pipeline": out["dif_assumptions"]["pipeline"]["gfa_sf_by_status"],
                      "value_per_sf": round(value_per_sf)}, indent=1))
    for s in scenarios:
        print(s["growth_case"], s["capture_share"], s["captured_year_10_fy2027_dollars"], s["captured_30yr_total_fy2027_dollars"],
              s["bonding_capacity_estimate"], s["share_of_cost_low_pct"], s["share_of_cost_high_pct"])


if __name__ == "__main__":
    main()
