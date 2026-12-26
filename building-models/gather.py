#!/usr/bin/env python3
"""Step 1. Collect everything on record for one building. No AI, no hand work.

  python gather.py https://www.cambridgema.gov/propertydatabase/20144
  python gather.py "55 Fayerweather St"        python gather.py row:9544

Writes <out>/<row>/: facts.json, photo-N.png (1600 px, no metadata), sketch-N.png,
points.npy (laser, local feet), mesh.npz (the shape Walk uses now), foot data.
Local frame: x runs away from the street, y is left as seen from the street, z is up; feet.
City property site: fetching individual property pages and their images is fine. Running search queries is not. city() refuses
anything else and waits 1.05 s between requests. Owner fields are never saved.
"""

import argparse, csv, fcntl, html, io, json, os, re, struct, sys, time, urllib.error, urllib.parse, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, shapefile, shapely, laspy
from PIL import Image, ImageOps
from pyproj import Transformer
from shapely.geometry import Point, shape

CITY = "https://www.cambridgema.gov"
OPEN = "https://data.cambridgema.gov/resource/4xjz-zvc9.json"  # assessor table; only non-owner columns are requested
EPT = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021/"
UA = {"User-Agent": "building-exterior-study/0.1 (1 request per second)"}
KEEP = {
    "Style",
    "Occupancy",
    "Number of Stories",
    "Exterior Wall Type",
    "Roof Type",
    "Roof Material",
    "Year Built",
    "Living Area (sq. ft.)",
}


PAGES = re.compile(r"/propertydatabase/\d+|/Assess/PropertyDatabase/(Photos|Sketches)/[^?#]+", re.I)


def city(path):
    """One polite City request for a single property page or image, never a search. A lock file keeps the 1-per-second limit even if several copies run."""
    if not PAGES.fullmatch(path):
        sys.exit(f"Not an individual property page or image, so not requested: {path}")
    with open(Path(os.environ.get("TMPDIR", "/tmp")) / "cambridge-property.lock", "a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        lock.seek(0)
        last = float(lock.read() or 0)
        time.sleep(min(1.05, max(0, last + 1.05 - time.time())))
        lock.seek(0)
        lock.truncate()
        lock.write(str(time.time()))
        lock.flush()
        try:
            with urllib.request.urlopen(
                urllib.request.Request(urllib.parse.quote(CITY + path, safe=":/?=&%"), headers=UA), timeout=60
            ) as r:
                return r.read(), r.headers.get("Last-Modified")
        except urllib.error.HTTPError as e:
            if e.code in (403, 429, 503):
                sys.exit(f"The City server said {e.code}. Stop and try again later.")
            raise


def fetch(url, tries=4):
    for n in range(tries):
        try:
            return urllib.request.urlopen(url, timeout=60).read()
        except Exception:
            if n == tries - 1:
                raise
            time.sleep(1 + n)


def layer(repo, name):
    z = zipfile.ZipFile(repo / f"sources/{name}.shp.zip")
    return shapefile.Reader(
        **{e: io.BytesIO(z.read(f"{name}.{e}")) for e in ("shp", "dbf", "shx")},
        encoding="utf8",
        encodingErrors="replace",
    )


def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def records(lot):
    q = urllib.parse.urlencode({"$select": "distinct pid,stateclasscode", "$where": f"gisid='{lot}'", "$limit": 400})
    return json.loads(fetch(f"{OPEN}?{q}"))


def find_row(repo, target):
    """Return (row, lot, pid or None)."""
    laps = [r for r in csv.DictReader(open(repo / "data/building-parcel-overlaps.csv")) if r["type"] == "BLDG"]
    detail = {r["building_row"]: r for r in csv.DictReader(open(repo / "data/building-detail.csv"))}
    pid = None
    m = re.search(r"propertydatabase/(\d+)", target, re.I) or re.fullmatch(r"\s*(\d+)\s*", target)
    if m:
        pid = m[1]
        got = json.loads(
            fetch(f"{OPEN}?" + urllib.parse.urlencode({"$select": "distinct gisid", "$where": f"pid='{pid}'"}))
        )
        if not got:
            sys.exit(f"No assessor record {pid}.")
        lot = got[0]["gisid"]
        hit = [r for r in laps if r["ml"] == lot]
        if not hit:
            sys.exit(f"Lot {lot} has no building in this snapshot.")
        hit.sort(key=lambda r: -float(r["intersection_sqft"]))
        if len(hit) > 1:
            print(
                "Several buildings on this lot; using the largest. Others: "
                + ", ".join(f"row:{r['source_row']}" for r in hit[1:6])
            )
        return hit[0]["source_row"], lot, pid, detail.get(hit[0]["source_row"], {})
    if target.startswith("row:"):
        rows = [target[4:]]
    else:
        key = re.sub(r"\W+", " ", target).lower().strip()
        rows = [k for k, r in detail.items() if re.sub(r"\W+", " ", r["address"]).lower().strip() == key]
        if not rows:
            rows = [k for k, r in detail.items() if key in re.sub(r"\W+", " ", r["address"]).lower()][:8]
    if len(rows) != 1:
        sys.exit(
            "Matches: "
            + ("; ".join(f"row:{k} {detail[k]['address']}" for k in rows) or "none")
            + ". Give one row or a property link."
        )
    hit = max((r for r in laps if r["source_row"] == rows[0]), key=lambda r: float(r["footprint_share_pct"]))
    return rows[0], hit["ml"], None, detail.get(rows[0], {})


def page(pid, out, n):
    t = city(f"/propertydatabase/{pid}")[0].decode("utf8", "replace")
    i = t.find("Building Information")
    b = t[i:] if i > 0 else ""
    links = lambda k: list(
        dict.fromkeys(
            html.unescape(u) for u in re.findall(r'href="(/Assess/PropertyDatabase/' + k + r'/[^"]+)"', t, re.I)
        )
    )
    rows = [
        [text(q) for q in re.findall(r"(?is)<t[hd][^>]*>(.*?)</t[hd]>", r)]
        for r in re.findall(r"(?is)<tr[^>]*>(.*?)</tr>", b)
    ]
    rec = dict(
        pid=pid,
        exterior=[r for r in rows if len(r) == 2 and r[0].rstrip(":") in KEEP and r[1] not in ("", "0")],
        areas=[
            [r[0], r[1], float(r[2].replace(",", ""))]
            for r in rows
            if len(r) == 4 and re.fullmatch(r"[A-Z0-9_]{2,4}", r[0]) and r[2].replace(",", "").isdigit()
        ],
    )
    return rec, links("Photos"), links("Sketches")


def lidar(box):
    """Laser points in an EPSG:2249 box: easting, northing, NAVD88 ft, class, return number."""
    to, back = Transformer.from_crs(2249, 3857, always_xy=True), Transformer.from_crs(3857, 2249, always_xy=True)
    q = to.transform_bounds(*box)
    X0, Y0, S = -8020239, 5144835, 165432
    H = json.loads(fetch(EPT + "ept-hierarchy/0-0-0-0.json"))
    seen = {"0-0-0-0"}
    todo, want = [(0, 0, 0, 0)], []
    while todo:
        d, x, y, z = todo.pop()
        k = f"{d}-{x}-{y}-{z}"
        w = S / 2**d
        if k not in H or X0 + x * w > q[2] or X0 + (x + 1) * w < q[0] or Y0 + y * w > q[3] or Y0 + (y + 1) * w < q[1]:
            continue
        if H[k] == -1 and k not in seen:
            seen.add(k)
            H.update(json.loads(fetch(EPT + f"ept-hierarchy/{k}.json")))
        if H[k] > 0:
            want.append(k)
        todo += [(d + 1, 2 * x + a, 2 * y + b, 2 * z + c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]

    def one(k):
        L = laspy.read(io.BytesIO(fetch(EPT + f"ept-data/{k}.laz")))
        x, y = np.array(L.x), np.array(L.y)
        i = (x >= q[0]) & (x <= q[2]) & (y >= q[1]) & (y <= q[3])
        e, n = back.transform(x[i], y[i])
        return np.c_[e, n, np.array(L.z)[i] * 3937 / 1200, np.array(L.classification)[i], np.array(L.return_number)[i]]

    with ThreadPoolExecutor(8) as ex:
        return np.vstack(list(ex.map(one, want)))


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("target")
    a.add_argument("--repo", default=".")
    a.add_argument("--out", default="building-models/work")
    a = a.parse_args()
    repo = Path(a.repo).resolve()
    row, lot, pid, info = find_row(repo, a.target)
    out = Path(a.out) / row
    out.mkdir(parents=True, exist_ok=True)
    recs = records(lot)
    ids = [r["pid"] for r in recs]
    main_ = [r["pid"] for r in recs if r.get("stateclasscode") == "199"] or ids[:1]
    facts = dict(row=int(row), lot=lot, address=info.get("address", ""), assessor=[], photos=[], sketches=[])
    seen = set()
    for p in list(dict.fromkeys(main_[:1] + ([pid] if pid else []))):
        rec, ph, sk = page(p, out, 0)
        facts["assessor"].append(rec)
        for kind, urls in (("photos", ph[:3]), ("sketches", sk[:2])):
            for u in urls:
                if u in seen:
                    continue
                seen.add(u)
                raw, when = city(u)
                im = Image.open(io.BytesIO(raw))
                ex = im.getexif()
                sub = ex.get_ifd(0x8769)
                im = ImageOps.exif_transpose(im).convert("RGB")
                full = im.size
                name = f"{kind[:-1] if kind == 'photos' else 'sketch'}-{len(facts[kind])}"
                if kind == "photos":
                    im.save(out / f"{name}-full.jpg", quality=92)
                    im.thumbnail((1600, 1600))
                    foc = sub.get(0x920A)
                    f35 = sub.get(0xA405)
                    model = str(ex.get(272) or "")
                    f = (
                        1600 * float(f35) / 36 if f35 else 1600 * float(foc) / 6.17 if foc and "ELPH" in model else None
                    )  # ELPH: 1/2.3 in sensor
                    if f:
                        f = f * max(im.size) / 1600  # small photos stay small
                    facts["photos"].append(
                        dict(
                            file=name + ".png",
                            url=CITY + u,
                            size=im.size,
                            full=full,
                            taken=str(sub.get(0x9003) or "")[:10].replace(":", "-"),
                            server_date=when,
                            focal_px=f,
                        )
                    )
                else:
                    facts["sketches"].append(dict(file=name + ".png", url=CITY + u))
                im.save(out / f"{name}.png")
    # footprint and a street-facing frame
    b = layer(repo, "BASEMAP_Buildings")
    g = shape(b.shape(int(row) - 1).__geo_interface__).buffer(0)
    rec = b.record(int(row) - 1).as_dict()
    c = np.array(g.centroid.coords[0])
    street = (info.get("street") or re.sub(r"^[\d\-/A-Za-z]*\d\S*\s+", "", info.get("address", ""))).lower()
    cl = layer(repo, "TRANS_Centerlines")
    near = []
    for s in cl.iterShapeRecords(bbox=list(g.buffer(400).bounds)):
        names = [str(v).lower() for v in s.record if isinstance(v, str)]
        near.append(
            (street not in names, shape(s.shape.__geo_interface__).distance(g), shape(s.shape.__geo_interface__))
        )
    miss, dist, line = min(near, key=lambda t: t[:2])
    p = line.interpolate(line.project(Point(c)))
    out_dir = np.arctan2(c[1] - p.y, c[0] - p.x)
    e = np.concatenate([np.diff(np.array(q.exterior.coords), axis=0) for q in getattr(g, "geoms", [g])])
    L = np.hypot(*e.T)
    th = np.angle((L**2 * np.exp(4j * np.arctan2(e[:, 1], e[:, 0]))).sum()) / 4
    th += np.round((out_dir - th) / (np.pi / 2)) * np.pi / 2
    R = np.array([[np.cos(th), np.sin(th)], [-np.sin(th), np.cos(th)]])
    loc = lambda q: (np.asarray(q, float)[:, :2] - c) @ R.T
    pts = lidar(g.buffer(45).bounds)
    far = pts[(pts[:, 3] == 2) & ~shapely.contains_xy(g.buffer(3), pts[:, 0], pts[:, 1])]
    z0 = float(np.median(far[:, 2]))
    P = np.c_[loc(pts), pts[:, 2] - z0, pts[:, 3:]]
    np.save(out / "points.npy", P)
    ring = lambda h: [loc(q.exterior.coords).round(1).tolist() for q in getattr(h, "geoms", [h])]
    around = {}
    for n in ("Porches", "Stairs", "Decks", "MiscStructures"):
        lay = layer(repo, "BASEMAP_" + n)
        got = [shape(s.__geo_interface__) for s in lay.iterShapes(bbox=list(g.buffer(6).bounds))]
        around[n.lower()] = [r for h in got if h.geom_type.endswith("Polygon") and h.distance(g) < 6 for r in ring(h)]
    nb = [shape(s.__geo_interface__) for s in b.iterShapes(bbox=list(g.buffer(45).bounds))]
    around["neighbors"] = [
        r
        for h in nb
        if h.distance(g) < 45 and not h.equals(g) and h.buffer(-1).intersection(g).area < 5
        for r in ring(h)
    ]
    facts.update(
        building_id=(rec.get("BldgID") or "").strip(),
        footprint=ring(g),
        footprint_sqft=round(g.area),
        city_peak_ft=rec.get("TOP_GL"),
        around=around,
        street=street,
        street_found=not miss,
        frame=dict(epsg=2249, origin=c.tolist(), x_axis_deg=float(np.degrees(th)), z0_navd88_ft=z0),
        checked=time.strftime("%Y-%m-%d"),
        laser="USGS 2021 Central Eastern Massachusetts lidar, Mar 20 - Apr 24, 2021",
    )
    for t in json.load(open(repo / "walk/tiles/index.json"))["tiles"]:
        d = (repo / "walk/tiles" / t["file"]).read_bytes()
        (k,) = struct.unpack_from("<I", d)
        o = 4
        for _ in range(k):
            r_, gz, nv, nt = struct.unpack_from("<IfII", d, o)
            o += 16
            if r_ == int(row):
                v = np.frombuffer(d, "<f4", 3 * nv, o).reshape(-1, 3).astype(float) + [761000, 2963000, 0]
                np.savez(
                    out / "mesh.npz",
                    v=np.c_[loc(v), v[:, 2] - z0],
                    t=np.frombuffer(d, "<u4", 3 * nt, o + 12 * nv).reshape(-1, 3),
                )
            o += 12 * nv + 12 * nt
    json.dump(facts, open(out / "facts.json", "w"), indent=1)
    print(
        f"{facts['address']} (row {row}, lot {lot}) -> {out}\n photos {len(facts['photos'])}, sketches {len(facts['sketches'])}, laser points {len(P)}, Walk shape {(out / 'mesh.npz').exists()}"
    )
    for r in facts["assessor"]:
        print(
            " record",
            r["pid"],
            "; ".join(": ".join(x) for x in r["exterior"]),
            "|",
            ", ".join(f"{x[0]} {x[2]:.0f}" for x in r["areas"]),
        )


if __name__ == "__main__":
    main()
