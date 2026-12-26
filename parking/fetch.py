"""Download the public inputs that are not already in sources/ and reduce them to inputs/.

Needs pymupdf for the regulation PDFs (python3 -m pip install pymupdf==2.3). A normal
rebuild does not need this file: run build.py, which reads sources/ and inputs/ offline.

    python3 parking/fetch.py --raw /path/to/a/scratch/folder
"""
import argparse, collections, csv, datetime, gzip, hashlib, io, json, re, urllib.parse, urllib.request, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
INPUTS = HERE / "inputs"
GIS_COMMIT = "ffae9d5cc55c6fa295abd7a7a83ee7f1b8853c91"      # December 1, 2026
GIS = f"https://raw.githubusercontent.com/cambridgegis/cambridgegis_data/{GIS_COMMIT}/"
LAYERS = {
    "hydrants": "Infra/Hydrants/INFRA_Hydrants.geojson",
    "meters": "Traffic/Metered_Parking_Spaces/TRAFFIC_MeteredParkingSpaces.geojson",
    "accessible": "Traffic/Public_Handicap_Parking_Spaces/TRAFFIC_PublicHandicapParkingSpaces.geojson",
    "bike": "Recreation/Bike_Facilities/RECREATION_BikeFacilities.geojson",
    "boundary": "Boundary/City_Boundary/BOUNDARY_CityBoundary.geojson",
}
SCHEDULES = ["6a", "7b", "9", "10", "f", "g", "h", "n"]
SCHEDULE_URL = "https://www.cambridgema.gov/-/media/Files/Traffic/trafficregulations/schedules/{}schedulejuly2014.pdf"
GTFS = "https://cdn.mbta.com/MBTA_GTFS.zip"
TICKETS = "https://data.cambridgema.gov/resource/vnxa-cuyr.csv"
# Tickets that can only be written where parking is otherwise allowed at some hours.
KINDS = {"RESIDENT P": "resident", "STREET CLE": "cleaning", "O/T TIME": "overtime"}
# Column positions of street, side, from, to, hours, installed, removed in each schedule.
COLUMNS = {"6a": (0, 1, 2, 3, None, 4, 6), "7b": (0, 1, 2, 3, 4, 6, 8), "9": (0, 1, 2, 3, 4, 6, 8),
           "10": (0, 1, 2, 3, 4, 7, 9), "f": (0, 1, 2, 3, None, 5, 7), "g": (0, 1, 2, 3, None, 5, 7),
           "h": (0, 1, 2, 3, 4, 6, 8), "n": (0, 1, 2, 3, 4, 7, 9)}


def get(url, path):
    if not path.exists():
        request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(request, timeout=300) as response:
            path.write_bytes(response.read())
    return path.read_bytes()


def write(name, header, rows):
    text = io.StringIO()
    out = csv.writer(text, lineterminator="\n")
    out.writerow(header)
    out.writerows(rows)
    (INPUTS / name).write_text(text.getvalue(), encoding="utf-8")
    print(f"{name}: {len(rows):,} rows")


def table_rows(pdf):
    """Read a ruled regulation table. Words fall in the column whose left rule precedes them."""
    import pymupdf
    columns = None
    for number, page in enumerate(pymupdf.open(stream=pdf, filetype="pdf"), 1):
        rules = sorted({round(d["rect"].x0) for d in page.get_drawings()
                        if d["rect"].height > max(5, d["rect"].width)})
        edges = [x for i, x in enumerate(rules) if not i or x - rules[i - 1] > 8]
        columns = edges if len(edges) > 4 else columns
        lines, top = collections.defaultdict(list), None
        for word in sorted(page.get_text("words"), key=lambda w: w[1] + w[3]):
            middle = (word[1] + word[3]) / 2
            if top is None or middle - top > 5:
                top = middle
            lines[top].append(word)
        for y in sorted(lines):
            cells = [""] * (len(columns) - 1)
            for word in sorted(lines[y], key=lambda w: w[0]):
                place = max([i for i in range(len(cells)) if columns[i] - 3 <= word[0]] or [0])
                cells[place] = (cells[place] + " " + word[4]).strip()
            yield number, cells


def date(text):
    found = re.search(r"(\d+)/(\d+)/(\d{4})", text)
    return (int(found[3]), int(found[1]), int(found[2])) if found else None


def regulations(raw):
    rows, sums = [], {}
    for name in SCHEDULES:
        pdf = get(SCHEDULE_URL.format(name), raw / f"schedule-{name}.pdf")
        sums[SCHEDULE_URL.format(name)] = hashlib.sha256(pdf).hexdigest()
        at = COLUMNS[name]
        for page, cells in table_rows(pdf):
            street, side, start, end = (cells[i] for i in at[:4])
            hours = cells[at[4]] if at[4] is not None else ""
            added = " ".join(cells[at[5]:at[5] + 2]).strip()
            removed = " ".join(cells[at[6]:at[6] + 2]).strip()
            if not (street and side and start and end) or street == "Street" or "Revision" in street:
                continue
            on, off = date(added), date(removed)
            if re.search(r"\d{4}", removed) and not (on and off and on > off):
                continue        # rescinded
            rows.append([name.upper(), page, street, side, start, end, hours, "-".join(f"{v:02d}" for v in on) if on else ""])
    write("regulations-2014.csv", ["schedule", "page", "street", "side", "from", "to", "hours", "installed"], rows)
    return sums


def coordinates(geometry):
    parts = geometry["coordinates"]
    if geometry["type"] in ("Polygon", "MultiLineString"):
        return parts
    if geometry["type"] == "LineString":
        return [parts]
    return [ring for part in parts for ring in part]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--raw", type=Path, required=True, help="Folder for the full downloads. Keep it out of the repository.")
    raw = parser.parse_args().raw
    raw.mkdir(parents=True, exist_ok=True)
    INPUTS.mkdir(exist_ok=True)
    from build import forward          # EPSG 2249, US survey feet
    from streetnames import Ranges
    sums = {}

    def layer(name):
        url = GIS + LAYERS[name]
        data = get(url, raw / Path(LAYERS[name]).name)
        sums[url] = hashlib.sha256(data).hexdigest()
        return [(f["properties"], f["geometry"]) for f in json.loads(data)["features"] if f["geometry"]]

    pack = lambda line: " ".join(f"{x:.1f} {y:.1f}" for x, y in (forward(*p[:2]) for p in line))
    write("hydrants.csv", ["x", "y"], sorted([f"{v:.1f}" for v in forward(*g["coordinates"][:2])]
          for p, g in layer("hydrants") if p.get("LIFECYCLESTATUS") != "ABN"))
    write("meters.csv", ["space_id", "status", "outline"], sorted(
          [p["SPACE_ID"], p.get("Status", ""), pack(coordinates(g)[0])] for p, g in layer("meters")))
    write("accessible.csv", ["street", "side", "x", "y"], sorted(
          [p.get("StreetName", ""), p.get("SideOfStreet", ""), *(f"{v:.1f}" for v in forward(*g["coordinates"][:2]))]
          for p, g in layer("accessible")))
    write("bike-lanes.csv", ["street", "type", "status", "year", "line"], sorted(
          [p.get("STREET", ""), p["FacilityType"], "existing" if p.get("ExistingFacility") else "planned",
           str(int(p.get("YearAdded") or 0) or ""), pack(line)]
          for p, g in layer("bike") if "Separated" in (p.get("FacilityType") or "") for line in coordinates(g)))
    write("boundary.csv", ["outline"], [[pack(ring)] for _, g in layer("boundary") for ring in coordinates(g)])

    data = get(GTFS, raw / "MBTA_GTFS.zip")
    sums[GTFS] = hashlib.sha256(data).hexdigest()
    feed = zipfile.ZipFile(io.BytesIO(data))
    read = lambda name: csv.DictReader(io.TextIOWrapper(feed.open(name), "utf-8-sig"))
    version = next(read("feed_info.txt"))["feed_version"]
    buses = {r["route_id"] for r in read("routes.txt") if r["route_type"] == "3"}
    trips = {t["trip_id"] for t in read("trips.txt") if t["route_id"] in buses}
    used = {t["stop_id"] for t in read("stop_times.txt") if t["trip_id"] in trips}
    write("bus-stops.csv", ["stop_id", "name", "x", "y"], sorted(
          [s["stop_id"], s["stop_name"], *(f"{v:.1f}" for v in forward(float(s["stop_lon"]), float(s["stop_lat"])))]
          for s in read("stops.txt") if s["municipality"] == "Cambridge" and s["stop_id"] in used))

    query = urllib.parse.urlencode({
        "$select": "location,violation_description,count(*) as n",
        "$where": "ticket_issue_date>='2023-01-01' and ticket_issue_date<'2026-01-01'",
        "$group": "location,violation_description", "$limit": 500000})
    data = get(TICKETS + "?" + query, raw / "tickets.csv")
    sums[TICKETS + "?" + query] = hashlib.sha256(data).hexdigest()
    ranges, sides, seen, placed = Ranges(), collections.defaultdict(collections.Counter), 0, 0
    for row in csv.DictReader(io.StringIO(data.decode())):
        kind = KINDS.get(row["violation_description"])
        if not kind:
            continue
        n = int(row["n"])
        seen += n
        spot = ranges.locate(row["location"])
        if spot:
            placed += n
            sides[spot][kind] += n
    write("tickets-2023-2025.csv", ["centerline", "side", *KINDS.values()], sorted(
          [*spot, *(count[k] for k in KINDS.values())] for spot, count in sides.items()))
    sums.update(regulations(raw))
    (INPUTS / "sources.json").write_text(json.dumps({
        "downloaded": datetime.date.today().isoformat(), "gis_commit": GIS_COMMIT, "gtfs": version,
        "tickets": {"used": seen, "placed_on_a_side": placed}, "sha256": sums}, indent=1) + "\n")


if __name__ == "__main__":
    main()
