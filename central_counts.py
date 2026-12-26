"""Build the December 16 traffic replays from the City's Miovision tables."""
import argparse
from collections import Counter, defaultdict
import csv
import gzip
from hashlib import sha256
import io
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
DATE = "2026-12-16"
CHECKED = "2026-12-25"
SITE = "111dc63a-b36e-46c3-85fd-763143a353fa"
NAME = "Prospect Street and Massachusetts Avenue"
SNAPSHOT = ROOT / "sources" / f"Central-Square-turns-{DATE}.csv"
DIGEST = "217ba9d8aead0842ed0e9eac7ed5ccbbb1ce554e558b1799b6d17fc4d3650927"
OTHERS = ROOT / "sources" / f"Cambridge-turns-{DATE}.csv.gz"
OTHERS_DIGEST = "707f9fe5037430e996412e37e181c1d57dde5eb77b7f3a193da381858e03abc4"
LOCATIONS = ROOT / "sources" / f"Miovision-intersections-{CHECKED}.csv"
LOCATIONS_DIGEST = "af77d141352e30a24fffb21fe73014773b5857b6919af52e4b70f1ae348339e3"
OUTPUT = ROOT / "walk" / "central-counts.json"
TRAFFIC = ROOT / "walk" / "traffic"
LOCATION_QUERY = "https://data.cambridgema.gov/resource/2ngj-fgwd.json?$order=name,id"
CLASSES = ("ArticulatedTruck", "Bicycle", "Bus", "Light", "SingleUnitTruck")
CENTRAL_PAIRS = {"EN", "EW", "NS", "NW", "SE", "SN", "WE", "WS"}
LEGS = {"N", "NE", "E", "SE", "S", "SW", "W", "NW"}
TIMES = tuple(f"{hour:02}:{minute:02}" for hour in range(24) for minute in range(0, 60, 15))

# Keep link names stable across changes to street names and overlapping coordinates.
SLUGS = {
    "da21a58b-815f-4ca5-a426-bccd3a6c1521": "binney-fulkerson",
    "1a356923-a9aa-45f4-8965-ffa84889b60f": "broadway-third",
    "452e4f7f-bb89-4e99-9924-13df40ef2735": "cambridge-first",
    "050b2691-0174-4e3b-aebd-655b354a3e50": "cambridge-springfield",
    "cbedcd78-58ce-4597-bb47-cb87a7e89e6d": "concord-blanchard",
    "9dc38e55-a7e0-4012-a02f-c81adf5c6d73": "fawcett-concord",
    "35eec9e0-a2f9-4cb7-8389-34a2dbe3406b": "first-binney",
    "25eea7d2-b943-4b35-94ec-acadbdbb79a7": "first-thorndike",
    "67956202-aa6c-4946-adcc-5e1dd987b7ce": "galileo-broadway",
    "23fd9092-abd5-4717-bff8-ebba58b59743": "garden-huron",
    "3fa84f37-c4cf-46be-acfe-1cf3333e7e36": "garden-mass",
    "8d97181f-9ef6-4da1-8e0a-429a67e1c41c": "hampshire-portland",
    "d95dc008-fcee-490f-8e57-e0b2ef81399c": "homer-mount-auburn",
    "f023798a-e7a5-4546-953d-26af5fbc37dc": "mass-alewife",
    "bd8b92d2-4180-4d1f-b4ee-638cd9f3cf20": "mass-somerville",
    "ce23cf80-0d9e-4688-93bf-23fb73c21353": "mass-vassar",
    "b653ce94-ae4d-4854-bf66-1cbc3d199a4c": "mount-auburn-sparks",
    SITE: "central",
    "57c71cf1-b2ac-45b1-b2d5-746fd3616f09": "third-cambridge",
}


def query(site=None):
    where = f"timebin>='{DATE}' AND timebin<'2026-12-17'"
    if site:
        where = f"id='{site}' AND " + where
    return "https://data.cambridgema.gov/resource/jwtp-n65u.json?" + urlencode({
        "$select": "*", "$where": where, "$limit": 50000,
    })


def read_snapshot(path=SNAPSHOT, digest=DIGEST):
    data = path.read_bytes()
    if path.suffix == ".gz":
        data = gzip.decompress(data)
    data = data.replace(b"\r\n", b"\n")
    if sha256(data).hexdigest() != digest:
        raise ValueError(f"{path.name} changed. Review the snapshot and its provenance.")
    return list(csv.DictReader(io.StringIO(data.decode("utf-8"))))


def normalize(rows, site=SITE, name=NAME):
    """Keep each original label. Empty bins mean there is no replayable observation."""
    central = site == SITE
    classes = CLASSES if central else (*CLASSES, "MotorizedVehicle")
    bins = {time: [] for time in TIMES}
    totals = Counter()
    seen = set()
    for row in rows:
        start, end, kind = row["entrance"], row["exit"], row["class"]
        time = row["timebin"][11:16]
        timestamp = f"{DATE}T{time}:00"
        uid = f"{site}{timestamp}Z{kind}{start}{end}"
        if row["id"] != site or row["intersection"] != name:
            raise ValueError("Wrong intersection")
        if time not in bins or row["timebin"] != timestamp + ".000":
            raise ValueError(f"Unexpected source time {row['timebin']}")
        if start not in LEGS or end not in LEGS or (central and start + end not in CENTRAL_PAIRS):
            raise ValueError(f"Unknown movement at {time}")
        if row["unique_identifier"] != uid or uid in seen:
            raise ValueError(f"Incorrect or duplicate movement ID at {time}")
        seen.add(uid)
        qty = int(row["qty"])
        if qty <= 0:
            raise ValueError(f"Expected a positive quantity at {time}")
        if kind == "Pedestrian":
            continue  # Retained in the raw table only. See docs/traffic-counts.md.
        if kind not in classes:
            raise ValueError(f"Unknown vehicle class {kind}")
        bins[time].append([start, end, kind, qty])
        totals[kind] += qty
    if central and not all(bins.values()):
        raise ValueError("Missing quarter-hour observations")
    return {
        "date": DATE,
        "intervalMinutes": 15,
        "timeBasis": "Published timebin. Identifiers suggest UTC. Local time unconfirmed.",
        "source": {
            "publisher": "City of Cambridge, Massachusetts",
            "dataset": "Miovision Traffic Volume Data (All)",
            "url": query(site),
            "license": "PDDL 1.0",
            "checked": CHECKED,
            "intersection": name,
            "id": site,
            "rows": len(seen),
            "sha256": DIGEST if central else OTHERS_DIGEST,
        },
        "totals": {
            "motor": totals.total() - totals["Bicycle"],
            "bicycle": totals["Bicycle"],
            "byClass": {kind: totals[kind] for kind in classes},
        },
        "bins": [{"time": time, "movements": sorted(movements)} for time, movements in bins.items()],
    }


def render(data):
    # One line per quarter hour keeps all 96 bins independently reviewable.
    header = {key: value for key, value in data.items() if key != "bins"}
    rows = ",\n".join("    " + json.dumps(row, separators=(",", ":")) for row in data["bins"])
    return json.dumps(header, indent=2).removesuffix("\n}") + ',\n  "bins": [\n' + rows + "\n  ]\n}\n"


def build(rows, locations):
    by_site = defaultdict(list)
    for row in rows:
        by_site[row["id"]].append(row)
    sites = {s["id"]: s for s in locations}
    if len(sites) != len(locations) or not by_site.keys() <= sites.keys():
        raise ValueError("Missing or duplicate sensor location")
    if by_site.keys() != SLUGS.keys() or len(set(SLUGS.values())) != len(SLUGS):
        raise ValueError("Review the reporting site list and output names")
    files, index = {}, []
    for site, slug in SLUGS.items():
        location = sites[site]
        coords = {key: float(location[key]) for key in ("latitude", "longitude")}
        data = normalize(by_site[site], site, location["name"])
        if site != SITE:
            data["source"].update(coords, locationsUrl=LOCATION_QUERY)
        files[OUTPUT if site == SITE else TRAFFIC / f"{slug}.json"] = render(data)
        index.append({
            "slug": slug, "name": location["name"], "id": site, **coords,
            "motor": data["totals"]["motor"], "bicycle": data["totals"]["bicycle"],
            "bins": sum(bool(b["movements"]) for b in data["bins"]),
        })
    files[TRAFFIC / "index.json"] = json.dumps(index, indent=2) + "\n"
    return files


def verify(url, rows, key):
    with urlopen(url, timeout=60) as response:
        remote = json.load(response)
    if sorted(remote, key=lambda r: r[key]) != sorted(rows, key=lambda r: r[key]):
        raise ValueError(f"The City response differs from the snapshot for {url}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare with the shipped JSON without writing")
    parser.add_argument("--verify-city", action="store_true", help="Also compare all fields to the public City API")
    args = parser.parse_args()
    rows = read_snapshot() + read_snapshot(OTHERS, OTHERS_DIGEST)
    locations = read_snapshot(LOCATIONS, LOCATIONS_DIGEST)
    if args.verify_city:
        verify(query(), rows, "unique_identifier")
        verify(LOCATION_QUERY, locations, "id")
    files = build(rows, locations)
    if not args.check:
        TRAFFIC.mkdir(exist_ok=True)
    for path, text in files.items():
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                parser.error(f"Run python3 central_counts.py to rebuild {path.relative_to(ROOT)}")
        else:
            path.write_text(text, encoding="utf-8", newline="\n")
    print(f"{DATE} · {len(rows)} rows · {len(SLUGS)} reporting sites · {len(locations)} registered IDs")


if __name__ == "__main__":
    main()
