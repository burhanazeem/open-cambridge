"""Historical overhead wire spans from the City's CAD surveys."""
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path
import re

import shapely as geo
from shapely.ops import nearest_points

from layers.street_grid import E, N, ROOT, STAMP, cell, key, read, write

# The full screening pass can be repeated with overhead(..., stems=None).
# These members reproduce every surviving span from that pass.
WIRE_STEMS = [
    "001-0", "002-0", "005-0", "005-2", "008-0", "011-0", "013-0",
    "024-1", "025-0", "027-0", "031-0", "036-0", "038-0", "042-1",
    "052-0", "066-1", "085-0", "089-0", "092-0", "098-0", "099-0",
    "130-1", "134-0", "177-0", "178-1", "230-1", "234-1",
]

# Exact survey layers, never a string search for "wire". An overhead sign,
# trolley line, ornamental wire or guy anchor is a different object.
WIRE = {
    "EX-OHW", "EX-UT-OHW", "EX-UT-ELEC-OVHD", "V-ELEC-OVHD", "V-ECTR-OVHD",
    "UTL-OHW", "UTL-OVERHEAD WIRES", "UTL-OVERHEAD-WIRES", "V-UTL-OVERHEAD-WIRES",
    "V-POWR-OVHD", "V-UTIL-ELEC-OHW", "VF_UTIL_ELEC_OVHD", "VF_UTIL_OVHD_WIRE",
    "X-UT-ELEC-OHW-L", "X-UT-OHW-L", "X24-UT-ELEC-OHW-L", "U-E-OHW",
    "V_UT_OH_LINE", "UTILINV-CEOHW",
}
STYLED = {"UTIL-UP-LINE": "OHW-2", "UTL-OLN": "OVERHEAD WIRE"}
# Utility pole INSERTs only. Omit generic survey points, anonymous blocks,
# street lights, traffic/traction poles, risers and guy symbols.
SUPPORTS = {
    "V-ELEC-SYMB": {"UP", "UP2", "UPL", "UPLR", "UPLRT", "UPLT", "UPR", "UPT", "UPOLE2"},
    "EX-UT-ELEC-STRC": {"UPLI", "U_POLE"},
    "EX-UP": {"UP", "U_POLE"},
    "E_UP_SMB": {"UP", "UPL"},
    "UTIL-UP-PNT": {"UP", "UP2", "UPC", "ULP", "ULTP", "ULRP", "ULRTP", "UPR"},
    "UTIL-UP-PNT-12INCH": {"UP", "ULTP", "ULP"},
    "V-UTL-ELECTRIC": {"UP-1"},
    "U-E": {"UP"},
    "UTL-EST": {"JNUP", "U_POLE"},
    "VF_UTIL_POLE": {"UP"},
    "V-UTIL-ELEC-UPOL": {"UP", "UPL"},
    "X-UT-UPOLE-S": {"UP", "UPOLE"},
    "X19-UT-UPOLE-S": {"UP", "UPOLE"},
    "X20-UT-UPOLE-S": {"UP", "UPOLE"},
}


def _basename(name):
    return name.rsplit("$0$", 1)[-1].upper()


def _xy(point):
    return point["x"]-E, point["y"]-N


def _index(entries):
    result = defaultdict(list)
    for p, item in entries:
        result[math.floor(p[0]/8), math.floor(p[1]/8)].append((p, item))
    return result


def _near(index, p, limit):
    i, j = (math.floor(x/8) for x in p)
    candidates = [(math.dist(p, pt), pt, item)
                  for x in range(i-1, i+2) for y in range(j-1, j+2)
                  for pt, item in index.get((x, y), ()) if math.dist(p, pt) <= limit]
    if not candidates:
        return None, None
    candidates.sort(key=lambda c: c[0])
    d, pt, item = candidates[0]
    # Repeated inserts at the same center are common. Distinct competing
    # supports inside the search circle are not an unambiguous match.
    if any(math.dist(pt, q) > .3 for _, q, _ in candidates[1:]):
        return None, None
    return round(d, 2), item


def _drawing(path):
    # Read the layer table first to skip files with no candidate layer.
    with gzip.open(path) as fp:
        header = b""
        while b',"arr":' not in header:
            part = fp.read(65536)
            if not part:
                break
            header += part
        if b',"arr":' in header:
            data = json.loads(header.split(b',"arr":', 1)[0]+b"}")
            if not any(_basename(t[0]) in WIRE or _basename(t[0]) in STYLED
                       for t in data["layers"]):
                return
        drawing = json.loads(header+fp.read())
    layers = {name: style or "" for name, style, frozen, off in drawing["layers"]
              if not frozen and not off}
    poles = []
    edges = []
    for r in drawing["arr"]:
        layer = r["layer"]
        if not r.get("isVisible") or layer not in layers:
            continue
        key = _basename(layer)
        if r["type"] == "INSERT":
            if key in SUPPORTS and _basename(r["name"]) in SUPPORTS[key]:
                p = _xy(r["insertionPoint"])
                poles.append((p, dict(handle=r["handle"], layer=layer, name=r["name"],
                                      point=[round(x, 2) for x in p])))
            continue
        style = r.get("lineType") or layers[layer]
        if key not in WIRE and STYLED.get(key) != _basename(style):
            continue
        if r["type"] == "LINE":
            pts = [r["startPoint"], r["endPoint"]]
        elif r["type"] in ("LWPOLYLINE", "POLYLINE2D"):
            if r.get("flag", 0) & (512 if r["type"] == "LWPOLYLINE" else 1):
                continue
            pts = r.get("vertices", [])
        else:
            continue
        if len(pts) < 2 or _xy(pts[0]) == _xy(pts[-1]):
            continue
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            x, y = _xy(a), _xy(b)
            if (not a.get("bulge") and 25 <= math.dist(x, y) <= 240
                    and max(abs(v) for v in x+y) < 20000):
                edges.append((r["handle"], i, layer, style, x, y))
    symbols = _index(poles)
    for handle, i, layer, style, a, b in edges:
        yield handle, i, layer, style, a, b, [_near(symbols, v, 2) for v in (a,b)]


def _mapped(pack, kind):
    return _index(((r[8][0][0]/10, r[8][0][1]/10), int(r[2]))
                  for r in pack["rows"] if r[0] == kind and r[1] == "INFRA_UtilityPoles")


def _matches(stem, edge, poles, unknown):
    handle, segment, layer, style, a, b, cad = edge
    gis = [_near(poles, v, 4) for v in (a, b)]
    if not (all(i is not None for d,i in gis) or all(s for d,s in cad)):
        return
    pole_ids = [i for d,i in gis]
    pole_supports = [s for d,s in cad]
    gaps = [d if d is not None else cad[i][0] for i,(d,j) in enumerate(gis)]
    unknown_ids = [None, None]
    for i, support in enumerate(pole_supports):
        if support and pole_ids[i] is None:
            _, unknown_ids[i] = _near(unknown, support["point"], 2)
    data = dict(stem=stem, handle=handle, segment=segment, layer=layer, style=style,
                points=[[round(v, 2) for v in point] for point in (a,b)],
                poleIds=pole_ids, gaps=gaps, poleSupports=pole_supports)
    if any(i is not None for i in unknown_ids):
        data["unknownPoleIds"] = unknown_ids
    return data


def _rank(row):
    return (row["poleIds"].count(None), row["poleSupports"].count(None),
            sum(row["gaps"]), row["stem"], row["handle"], row["segment"])


def overhead(folder, core, surface=None, *, stems=None):
    """Return historic spans in local Walk feet. Pass decoded grid JSON packs."""
    poles = _mapped(core, "pole")
    unknown = _mapped(surface or core, "unknownPole")
    seen, candidates = set(), []
    paths = (Path(folder).glob("*.gz") if stems is None else
             (Path(folder)/(stem+".gz") for stem in stems))
    for f in sorted(paths):
        if not re.fullmatch(r"[0-9]{3}-[0-9]+", f.stem):
            continue
        meta = f.with_name(f.stem[:3]+".json")
        if meta.exists():
            files = json.loads(meta.read_text())["files"]
            sha = next((x.get("sha") for x in files if x["stem"] == f.stem), None)
            if sha and sha in seen:
                continue
            seen.add(sha)
        for edge in _drawing(f):
            item = _matches(f.stem, edge, poles, unknown)
            if item:
                candidates.append(item)
    # Match spans regardless of drawing direction. Never move a CAD endpoint.
    kept = []
    pairs = set()
    for item in sorted(candidates, key=_rank):
        a, b = item["points"]
        pair = tuple(sorted(item["poleIds"])) if None not in item["poleIds"] else None
        if pair and pair in pairs:
            continue
        if any(math.dist(a,c) <= 5 and math.dist(b,d) <= 5 or
               math.dist(a,d) <= 5 and math.dist(b,c) <= 5
               for other in kept for c,d in [other["points"]]):
            continue
        if pair:
            pairs.add(pair)
        kept.append(item)
    return kept


def _source(folder, stem):
    archive = read(folder/(stem[:3] + ".json"))
    member = next(f for f in archive["files"] if f["stem"] == stem)
    label = Path(member["dwg"]).stem
    year = re.search(r"(?<!\d)(?:199\d|20[012]\d)(?!\d{5})", label + " " + archive["name"])
    return dict(label=label, date=year[0]+" (filename)" if year else "Undated",
                url=archive["source"], checked=STAMP, dwg=member["dwg"],
                sha256=member["sha"], zipSha256=archive["zipsha"], records=archive["ids"],
                note="Historical overhead survey. Pole positions and wiring may have changed.")


def _point_view(grid, k, rows, roads):
    """Pick a nearby street in this cell, or a surveyed point for off-street use."""
    best = None
    fallback = None
    for row in rows:
        x, y = row[8][0]
        p = geo.Point(E+x/10, N+y/10)
        if fallback is None:
            field = [round(x/10), round(y/10)]
            q = geo.Point(E+field[0], N+field[1])
            if key(cell(q.x, q.y)) == k and grid.geom[k].covers(q):
                fallback = field
        name, road = roads.closest(p)
        near = nearest_points(road, p)[0]
        gap = p.distance(near)
        a = [round(near.x-E), round(near.y-N)]
        if (gap <= 45 and key(cell(E+a[0], N+a[1])) == k
                and grid.geom[k].covers(near) and near.distance(grid.geom[k].boundary) > 2):
            if best is None or gap < best[0]:
                best = gap, a, name
    if best:
        return best[1], best[2], None
    return None, None, fallback


def _coverage(grid, pack, roads):
    from .build import csv_file, viewpoint

    audit = []
    coverage = pack["coverage"] = {}
    for k in grid.keys:
        rows = [pack["rows"][i] for i in pack["cells"].get(k, ())]
        spans = [r for r in rows if r[0] == "wire"]
        anchor, street, field = viewpoint(grid, k, spans, roads)
        if anchor is None and field is None:
            anchor, street, field = _point_view(grid, k, [r for r in rows if r[0] != "wire"], roads)
        if rows:
            x, y = anchor or field or (None, None)
            if (not isinstance(x, int) or not isinstance(y, int) or key(cell(E+x, N+y)) != k
                    or not grid.geom[k].covers(geo.Point(E+x, N+y))):
                raise ValueError(f"Check overhead entry for cell {k}")
        counts = Counter(r[0] for r in rows)
        coverage[k] = dict(counts=counts, anchor=anchor, street=street, field=field)
        urls = sorted({pack["sources"][r[1]]["url"] for r in rows})
        audit.append([k, street or ("Off street" if field else ""), counts["pole"],
                      counts["surveyPole"], counts["wire"], " | ".join(urls)])
    csv_file(grid.out/"wire-coverage.csv",
             ["cell","entryStreet","pole","surveyPole","wire","sources"], audit)


def _display_span(span, ids, mounts):
    # Drawing a span on a nearby pole cannot resolve an ambiguous GIS match.
    return dict(span, mountIds=ids, mounts=[mounts[i] for i in ids],
                status="historical", basis="overhead line with two pole matches")


def build_wires(grid, folder, roads, core, surface):
    """Write an independent grid pack. The separate underground pack is untouched."""
    folder = Path(folder)
    gis = "INFRA_UtilityPoles"
    index = read(ROOT/"grid/index.json")
    sources = {gis: index["sources"][gis]}
    pack = grid.packs["overhead"] = dict(width=index["width"], rows=[],
                                         cells=defaultdict(list), sources=sources)
    # Preserve original GIS IDs, fields and cell assignments even for close pairs.
    indices = {}
    mounts = {}
    for i, r in enumerate(core["rows"]):
        if r[0] == "pole":
            indices[i] = len(pack["rows"])
            pack["rows"].append(r)
            mounts[r[2]] = [v/10 for v in r[8][0]]
    for k, members in core["cells"].items():
        poles = [indices[i] for i in members if i in indices]
        if poles:
            pack["cells"][k] = poles

    for span in overhead(folder, core, surface, stems=WIRE_STEMS):
        line = geo.LineString([(E+x, N+y) for x,y in span["points"]])
        if not grid.city.covers(line):
            continue
        stem = span["stem"]
        src = "dwg"+stem
        # Reuse existing display poles, even across separate surveys. A GIS
        # UNKNOWN record alone can never supply a missing attachment.
        ids = list(span["poleIds"])
        pending = []
        for i, support in enumerate(span["poleSupports"]):
            if ids[i] is not None:
                continue
            pt = [round(v*10)/10 for v in support["point"]]
            nearby = [(math.dist(pt, q), ident) for ident, q in mounts.items()
                      if math.dist(pt, q) <= 4]
            if nearby:
                ids[i] = min(nearby, key=lambda pair: pair[0])[1]
                continue
            ids[i] = src+"-pole-"+support["handle"]
            pending.append((ids[i], support, geo.Point(E+pt[0], N+pt[1])))
        if ids[0] == ids[1] or any(not grid.city.covers(p) for _, _, p in pending):
            continue
        if src not in sources:
            sources[src] = _source(folder, stem)
        for ident, support, p in pending:
            grid.add(src, ident, p, "surveyPole", "Surveyed utility pole",
                     "Historical CAD pole symbol. Current position and height unverified.",
                     extra=dict(**support, status="historical", basis="utility pole insert"),
                     group="overhead")
            mounts[ident] = [v/10 for v in pack["rows"][-1][8][0]]
        street, _ = roads.closest(line.interpolate(.5, normalized=True))
        ident = f'{src}-wire-{span["handle"]}-{span["segment"]}'
        # The decifoot path is always the unadjusted drawing. Only visual
        # attachments use the exact coordinates of the displayed pole rows.
        extra = _display_span(span, ids, mounts)
        grid.add(src, ident, line, "wire", street+" · Overhead wire",
                 "Historical survey. Height and sag are illustrative. Service and owner unknown.",
                 extra=extra, group="overhead")
    _coverage(grid, pack, roads)
    write(grid.out/"overhead.json.gz", pack)
    return pack
