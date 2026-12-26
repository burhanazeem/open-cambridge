"""Generate the offline Every Lot data, audit and optional standalone export."""
import argparse
import base64
import csv
import gzip
import hashlib
import json
import re
import io
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

from geometry import ROOT, measure, points, rings, shapes, table
import dimensions
import site_rules
import transport
import screen
import use_rules

HERE = Path(__file__).resolve().parent
KEYS = "key label status actual required detail cite page url".split()
FIELDS = ("gid loc ml address area land use code units zone zones share overlays pud flags rows "
          "shape lines bodies other gaps district_shapes band_shapes neighbors faces front side rear frontage "
          "height stories footprint count year corner crosses open_pct permeable_pct kind "
          "all_wall_gap neighbor_gap sides_sum neighbor_front irregular example").split()


def encode(data):
    return json.dumps(data, separators=(",",":"), ensure_ascii=False, allow_nan=False)


def bundle(payload):
    # Keep one data file that works over HTTP and via file:// without fetch.
    data = gzip.compress(encode(payload).encode(), compresslevel=6, mtime=0)
    return 'window.everyLotData="' + base64.b64encode(data).decode() + '";\n'


def standalone(path):
    page = (HERE / "index.html").read_text()
    for src in ("lots.css", "snapshot.js", "cool.js", "project.js", "space.js", "yards.js", "existing.js", "transport.js", "signs.js", "garden.js", "rental.js", "procedures.js", "specialty.js", "energy.js", "map.js", "app.js"):
        body = (HERE / src).read_text()
        if src.endswith(".js"):
            before, after = f'<script src="{src}"></script>', '<script>' + body + '</script>'
        else:
            before, after = f'<link rel="stylesheet" href="{src}">', '<style>'+body+'</style>'
        assert page.count(before) == 1, src
        page = page.replace(before, after)
    page = page.replace('../home/block.svg', 'data:image/svg+xml;base64,' +
                        base64.b64encode((ROOT / "home/block.svg").read_bytes()).decode())
    page = page.replace('href="../', 'href="https://burhanazeem.github.io/open-cambridge/')
    path.write_text(page)


def article_guide():
    """Compile the same scope disclosures into the offline page and the review archive."""
    rows = []
    for line in (HERE / "README.md").read_text().splitlines():
        if not re.match(r"^\| [0-9]+ · [0-9]",line):
            continue
        label, scope, missing = [re.sub(r"\[([^]]+)\]\([^)]+\)", r"\1", v.strip())
                                 for v in line.split("|")[1:-1]]
        article, pages = label.split(" · ")
        assert int(article)==len(rows)+1
        rows.append([pages,scope,missing])
    assert len(rows)==23
    return rows


def generate(records, export=None):
    aliases = defaultdict(set)
    for r in table("addresses"):
        if r["full_addr"] and r["maplot"]:
            aliases[r["maplot"]].add(r["full_addr"])
    counts, summary, reasons = Counter(), defaultdict(Counter), Counter()
    pool, strings, items = {}, [], []
    def intern(v):
        if v is None:
            return -1
        if v not in pool:
            pool[v] = len(strings)
            strings.append(v)
        return pool[v]
    for p in records:
        result, checks, target = screen.evaluate(p)
        counts[result] += 1
        item = {k: round(p[k], 3) if isinstance(p[k],float) else p[k] for k in FIELDS if k in p}
        # The controlling corridor front may differ from the nearest frontage.
        # The side comparison may apply only to walls beyond an 85 ft line.
        item["displayYards"], item["gaps"] = {}, {}
        for c in checks:
            key = c["key"]
            if key not in p["gaps"]:
                continue
            value, gap = p[key], p["gaps"][key]
            if c.get("_face") in p["faces"]:
                value, gap = p["faces"][c["_face"]], p["face_gaps"][c["_face"]]
            elif c.get("_deep"):
                value, gap = p["back85"], p.get("deep_gap")
            if gap and value is not None and c["actual"] == dimensions._ft(value):
                item["displayYards"][key] = dimensions._ft(value)
                item["gaps"][key] = gap
        item["aliases"] = sorted(aliases[p["ml"]] - {p["address"]}) if "duplicate_ml" not in p["flags"] else []
        item.update(result=result, target=target, checks=[],
                    verify=[c["key"] for c in checks if c["status"]=="review" and c.get("_difference")])
        for c in checks:
            assert c["status"] in {"pass","flag","review","info"} and c["cite"] and c["detail"], c
            assert isinstance(c["page"],int) and 23 <= c["page"] <= 621, c
            summary[c["key"]][c["status"]] += 1
            item["checks"].append([intern(c.get(k)) for k in KEYS])
        reasons.update(sorted({c["key"] for c in checks if c["status"] == "flag"}))
        items.append(item)
    items.sort(key=lambda r:(r["ml"],r["gid"]))
    assert len(items) == len({r["gid"] for r in items}) == len({r["loc"] for r in items}) == 12920
    if export:
        write_csv(export, items, strings)
    roads = [[r["Street"],points(g.simplify(.9).coords),r["MajorRoad"]]
             for _, r, g in shapes("TRANS_Centerlines") if r["Street"] and g.geom_type == "LineString"]
    water = [rings(g) for _, r, g in shapes("HYDRO_WaterBodies") if r["TYPE"] != "WETAREA"]
    cases = {}
    for z in [*use_rules.COLUMN, *use_rules.CORRIDORS]:
        cases[z] = {}
        for section in use_rules.TABLE:
            note = use_rules.table_notes(z,section)
            value = use_rules.use_status(z,section)
            if note or value != use_rules.table_status(z,section):
                cases[z][section] = [value, intern(note)]
    # §17 and the dedicated campus schedules are distinct routes. Do not
    # silently substitute the nearest ordinary district in the lookup.
    special = {}
    for z in [*use_rules.SPECIAL, "MXD", "ASD", "NP", "CRDD"]:
        special[z] = {}
        for section, title in use_rules.USE_NAMES.items():
            c = (use_rules._special if z in use_rules.SPECIAL else use_rules._campus_district)(z,section,title)
            special[z][section] = [intern(c["required"]), intern(c["detail"]), intern(c["cite"]), c["page"]]
    payload = dict(articles=article_guide(), special=special, base={z:d._asdict() for z,d in dimensions.BASE.items()},
                   transport=transport.schedule(), projectRules=site_rules.calculator_rules(), corridors=use_rules.CORRIDORS, useCases=cases, lots=items, strings=strings, keys=KEYS, streets=roads, water=water,
                   uses=use_rules.TABLE, columns=use_rules.COLUMN, names=use_rules.USE_NAMES)
    overview = dict(results=counts, flagged_lots_by_reason=reasons, checks=summary,
                    rows=len(items), base_districts=len({r["zone"] for r in items}),
                    split=sum(len(r["zones"])>1 for r in items),
                    ordinance="November 2026 · Supplement 9", gis="2026-12-23")
    overview["unresolved_reference_differences"] = Counter(k for r in items for k in set(r["verify"]))
    overview["unresolved_lots"] = sum(bool(r["verify"]) for r in items)
    overview["sha256_payload"] = hashlib.sha256(encode(payload).encode()).hexdigest()
    return payload, overview


def write_csv(dest, items, strings):
    with dest.open("w",newline="", encoding="utf-8-sig") as stream:
        writer = csv.writer(stream)
        writer.writerow(["parcel_globalid","loc_id","map_lot","address","districts","screen",
                         "mapped_sqft","flagged_comparisons","unresolved_differences","needs_review","checks_passed","scope"])
        for x in items:
            checks = [dict(zip(KEYS,[strings[j] if j>=0 else None for j in c])) for c in x["checks"]]
            flags = " | ".join(f'{c["label"]} · {c["actual"]} vs {c["required"]} ({c["cite"]})'
                               for c in checks if c["status"] == "flag")
            uncertain = " | ".join(f'{c["label"]} · {c["actual"]} vs {c["required"]} ({c["cite"]})'
                                   for c in checks if c["key"] in x["verify"])
            writer.writerow([x["gid"],x["loc"],x["ml"],x["address"]," / ".join(x["zones"]),x["result"],
                             x["area"],flags, uncertain, " | ".join(c["label"] for c in checks if c["status"] == "review"),
                             " | ".join(c["label"] for c in checks if c["status"] == "pass"),
                             "2026-12-23 GIS · Nov 2026 ordinance · new-work screen only"])


def export_checks(dest, payload):
    """Long-form evidence table. Avoid a second in-memory copy of the city."""
    strings = payload["strings"]
    with zipfile.ZipFile(dest, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        with archive.open("Every-Lot-Checks.csv", "w") as f:
            with io.TextIOWrapper(f, encoding="utf-8-sig", newline="") as stream:
                writer = csv.writer(stream)
                writer.writerow(["parcel_globalid","loc_id","map_lot","address","districts","screen",
                                 "unresolved_difference", *KEYS])
                for p in payload["lots"]:
                    head = [p["gid"], p["loc"], p["ml"], p["address"], " / ".join(p["zones"]), p["result"]]
                    for row in p["checks"]:
                        fields = [strings[i] if i>=0 else None for i in row]
                        writer.writerow([*head,fields[0] in p["verify"],*fields])
        archive.write(HERE / "coverage.json", "coverage.json")
        for note in sorted(HERE.glob("*.md")):
            archive.write(note, note.name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--measurements", type=Path, help="Use developer cache produced by geometry.py")
    parser.add_argument("--standalone", type=Path)
    parser.add_argument("--csv", type=Path)
    parser.add_argument("--checks-zip", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.measurements:
        with gzip.open(args.measurements) as source:
            payload, overview = generate(map(json.loads,source), args.csv)
    else:
        payload, overview = generate(measure(), args.csv)
    print(overview["results"], overview["flagged_lots_by_reason"])
    output, audit = HERE / "snapshot.js", HERE / "coverage.json"
    report = json.dumps(overview, sort_keys=True, indent=2, ensure_ascii=False) + "\n"
    if args.check:
        assert audit.read_text() == report
        # Compare decoded payloads across platforms and zlib versions.
        content = output.read_text().split('"')[1]
        assert gzip.decompress(base64.b64decode(content)).decode() == encode(payload)
    else:
        output.write_text(bundle(payload))
        audit.write_text(report)
    if args.checks_zip:
        export_checks(args.checks_zip, payload)
    if args.standalone:
        standalone(args.standalone)


if __name__ == "__main__":
    main()
