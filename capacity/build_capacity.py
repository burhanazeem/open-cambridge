"""Build the per-parcel schedules from the same snapshot as Every Lot and Walk."""
import argparse
import base64
from collections import Counter, defaultdict
import csv
import gzip
import hashlib
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "lots"))
from site_rules import cool_target, SITE_ALL, SITE_STREET
from use_rules import use_status, overlay_types

INPUTS = ("lots/snapshot.js", "walk/envelopes.json.gz", "data/cambridge-parcels-fy2027.csv",
          "data/zoning-rules.csv", "sources/ASSESSING_ParcelsFY2027.shp.zip", "lots/use_rules.py",
          "lots/site_rules.py", "capacity/plates.py", "capacity/build_capacity.py")
OUTPUT = HERE / "city.js"
KEEP = "loc gid address ml aliases zone zones area land use units shape bodies lines faces overlays pud".split()
REASONS = {
    "land": "Way, rail or water outside this housing model.",
    "os": "The Open Space district excludes ordinary multifamily housing.",
    "boundary": "Confirm the split or incomplete zoning boundary and any §3.32 extension.",
    "district": "This district needs its own use or development plan review.",
    "plan": "A planned development or mapped overlay needs site-specific review.",
    "use": "The mapped use is outside the replacement scenario, or land-use data are missing.",
    "record": "Confirm the parcel identity, land-use match or overlapping tax records.",
    "overlap": "Two assessing polygons overlap. Verify land rights before counting this site.",
    "front": "Verify 20 ft along a qualifying street under §5.21.2. At least one map check fell short.",
    "shape": "No footprint passed the yard and width screen.",
    "layout": "The model could not fit this open space and floor layout. Other designs may work.",
}


def inputs():
    return {key: hashlib.sha256((ROOT / key).read_bytes()).hexdigest() for key in INPUTS}


def unpack(path):
    return json.loads(gzip.decompress(base64.b64decode(path.read_text().split('"')[1])))


def holds(p, env, row):
    """Report each applicable hold. Never turn an unknown limit into zero homes."""
    flags, z = set(p["flags"]), p["zone"]
    if "row_or_water" in flags:
        return ["land"]
    issues = []
    if len(p["zones"]) != 1 or "base_coverage_gap" in flags or not env or len(env[0]) != 1:
        issues.append("boundary")
    elif z == "OS":
        issues.append("os")
    elif env[0][0][0] != z or len(env[0][0]) == 1 or use_status(z, "4.31.g") != "Yes":
        issues.append("district")
    elif not env[0][0][3]:
        issues.append("shape")
    # This scenario is a new, noninstitutional building, with no basement
    # conversion, PUD, overlay bonus or discretionary relief.
    if p["pud"] or overlay_types(p) - {"Basement Housing", "Institutional", "MXR"}:
        issues.append("plan")
    if row["cdd_general_use"] not in {"Residential", "Commercial", "Mixed Use", "Vacant", "Industrial"} or (
            "Education" in p["use"] or "Assisted Living" in p["use"]):
        issues.append("use")
    if flags & {"duplicate_ml", "land_use_ambiguous", "land_use_shape_differs", "multipart"}:
        issues.append("record")
    if env and (env[1] < 20 or (p["frontage"] or 0) < 20):
        issues.append("front")
    return issues


def front_lines(p, piece):
    import shapely as s
    grouped = defaultdict(list)
    for kind, xy, street in p["lines"]:
        if kind == "front":
            grouped[street].append(s.LineString([(740000+x/10, 2980000-y/10)
                                                for x, y in zip(xy[::2], xy[1::2])]))
    if piece[5] == "front":
        for line in piece[6]:
            grouped["primary"].append(s.LineString([(761000+x/10, 2963000+y/10)
                                                     for x, y in zip(line[::2], line[1::2])]))
    return {k: s.line_merge(s.union_all(v)) for k, v in grouped.items()}


def schedules(lot, p, piece):
    from geometry import rings
    from plates import plates
    zone, _, _, stack, levels, position, _ = piece
    fronts = front_lines(p, piece)
    corridor = zone.startswith(("CAM-", "MAS-"))
    private = 15 if zone in {"C-1", "BB-1", "BB-2"} else 0
    scenarios = []
    for n, height, conditions, space, public in levels:
        def fit(pct):
            return plates(lot, stack, n, height, pct, fronts, {"primary"}, bool(conditions & 1),
                          corridor, private_pct=private, outline=True)

        layout = fit(space)
        if layout is None:
            continue
        # Assume a street within 100 feet for qualifying residence districts.
        site = zone in SITE_ALL | SITE_STREET and sum(layout["floors"]) >= 25_000
        if site and space < 15:
            space = 15
            layout = fit(space)
            if layout is None:
                continue
        shape = rings(layout.pop("outline"))
        if not shape:
            continue
        plan = {k: round(v, 3) for k, v in layout.items() if k not in {"floors", "tops", "lot"}}
        plan.update(stories=n, height=height, flags=conditions, space=space, access=public, site=site,
                    cool=round(cool_target(lot.area, space), 2),
                    floors=[round(x, 3) for x in layout["floors"]], outline=shape)
        if scenarios and scenarios[0]["outline"] == shape:
            del plan["outline"]  # repeat the base outline
        scenarios.append(plan)
    if scenarios and scenarios[0]["flags"]:
        return []
    return scenarios


def overlapping(lots):
    import shapely as s
    keys = list(lots)
    polygons = list(lots.values())
    index = s.STRtree(polygons)
    return {keys[i] for i, shape in enumerate(polygons)
            if any(i != j and shape.intersection(polygons[j]).area > 1
                   for j in index.query(shape))}


def generate():
    from geometry import shapes
    source = unpack(ROOT / "lots/snapshot.js")
    viewer = json.loads(gzip.decompress((ROOT / "walk/envelopes.json.gz").read_bytes()))
    lots = {row["LOC_ID"]: shape for _, row, shape in shapes("ASSESSING_ParcelsFY2027")}
    duplicates = overlapping(lots)
    with (ROOT / INPUTS[2]).open() as f:
        records = {row["loc_id"]: row for row in csv.DictReader(f)}
    output = []
    for p in source["lots"]:
        key = p["loc"]
        env = viewer["lots"].get(key)
        record = records[key]
        assert p["gid"] == record["parcel_globalid"]
        issues = holds(p, env, record)
        if key in duplicates:
            issues.append("overlap")
        row = {k: p[k] for k in KEEP}
        # Replacement geometry can be examined on its own. Do not assume
        # an existing building that spans parcels could be cleared separately.
        shares = [b[-1] for b in p["rows"] if b[2] == "BLDG"]
        row["crossing"] = "shared" if any(10 <= v <= 90 for v in shares) else "edge" if p["crosses"] else ""
        row["sliver"] = "base_sliver" in p["flags"]
        row.update(holds=issues, front=env[1] if env else None, plans=[])
        if not issues:
            part = env[0][0]
            row["plans"] = schedules(lots[key], p, part)
            row["section"] = viewer["rules"][p["zone"]][6]
            row["near"] = part[5] == "near"
            row["partial"] = len(row["plans"]) < len(part[4])
            if not row["plans"]:
                issues.append("layout")
        output.append(row)
    return dict(inputs=inputs(), lots=output, reasons=REASONS, streets=source["streets"], water=source["water"])


def validate(data):
    assert inputs() == data["inputs"], "Inputs changed. Run python3 capacity/build_capacity.py"
    lots = data["lots"]
    assert len(lots) == len({p["loc"] for p in lots}) == len({p["gid"] for p in lots}) == 12920
    for p in lots:
        assert bool(p["holds"]) != bool(p["plans"]), p["loc"]
        assert all(reason in REASONS for reason in p["holds"])
        for i, plan in enumerate(p["plans"]):
            assert bool(plan["flags"]) == bool(i) and 0 <= plan["flags"] <= 3
            assert len(plan["floors"]) == plan["stories"]
            assert 0 <= plan["active"] < plan["floors"][0]
            assert (plan["active"] > 0) == bool(plan["flags"] & 1)
            assert plan["open"] + .01 >= p["area"] * plan["space"]/100
            assert plan["public"] + .01 >= p["area"] * plan["access"]/100
            assert abs(plan["floors"][0] + plan["open"] - p["area"]) < .02
            assert all(0 < b <= a + .001 for a, b in zip(plan["floors"], plan["floors"][1:]))
            if p["zone"] == "C-1":
                assert plan["court"] + .01 >= .15*p["area"]
                assert i == 0 or (plan["flags"] == 2 and p["area"] >= 5000 and (p["land"] or 5000) >= 5000)
    print(len(lots), "parcels.", Counter(p["holds"][0] if p["holds"] else "modeled" for p in lots))


def standalone(path):
    page = (HERE/"index.html").read_text()
    for src in ("style.css", "../lots/map.js", "city.js", "model.js", "app.js"):
        body = (HERE/src).read_text()
        if src.endswith(".js"):
            page = page.replace(f'<script src="{src}"></script>', '<script>'+body+'</script>')
        else:
            page = page.replace(f'<link rel="stylesheet" href="{src}">', '<style>'+body+'</style>')
    page = page.replace('../home/block.svg', 'data:image/svg+xml;base64,' +
                        base64.b64encode((ROOT / "home/block.svg").read_bytes()).decode())
    path.write_text(page.replace('href="../', 'href="https://burhanazeem.github.io/open-cambridge/'))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate shipped data without GIS dependencies")
    parser.add_argument("--standalone", type=Path)
    args = parser.parse_args()
    payload = unpack(OUTPUT) if args.check else generate()
    validate(payload)
    if not args.check:
        packed = json.dumps(payload, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode()
        OUTPUT.write_text('window.capacityCity="' + base64.b64encode(gzip.compress(packed, mtime=0)).decode() + '";\n')
    if args.standalone:
        standalone(args.standalone)
