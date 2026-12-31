"""Tie model coordinates and readings to their source rows. Standard library only."""
import csv
import hashlib
import json
import math
import re
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CITY_PHOTOS = "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/"
CITY_PHOTO_FOLDERS = (CITY_PHOTOS, CITY_PHOTOS.replace("/Assess/", "/"))  # the City's pages have used both
# Other photo collections the project has agreed to use. Adding one is a reviewed change to this file.
COLLECTIONS = json.loads((Path(__file__).resolve().parent / "photo-sources.json").read_text())
# File names, with folders if any. No part starts with a dot, so a path can't leave the collection's folder.
PART = r"[A-Za-z0-9_-][A-Za-z0-9_.()\[\] -]*"
PHOTO_NAME = re.compile(rf"({PART}/)*{PART}[.](jpg|jpeg|jfif|png)", re.I)


def source_rows(repo=ROOT):
    snapshot = json.loads((repo / "layers/catalog.json").read_text())["snapshot"]
    with (repo / "data/building-dates.csv").open(encoding="utf8", newline="") as f:
        rows = {int(r["building_row"]): (r["building_id"], r["map_lot"]) for r in csv.DictReader(f)
                if r["kind"] == "BLDG"}
    return snapshot, rows


def require_row(record, source):
    snapshot, rows = source
    row = record["row"]
    if type(row) is not int or row not in rows or record.get("snapshot") != snapshot:
        raise ValueError(f"Unknown building or different snapshot for row {row!r}. Check the source footprint.")
    if rows[row] != (record["building_id"], record["lot"]):
        raise ValueError(f"Building ID or primary lot changed for row {row}. Check the source footprint.")


def collection_path(url):
    """Local path, collection name then file name, of a photo in a listed collection. None for any other address.
    Spaces and brackets are percent-encoded in the address, as urllib.parse.quote does it, and plain in the local path."""
    for c in COLLECTIONS:
        if url.startswith(c["url"]):
            path = urllib.parse.unquote(url[len(c["url"]):])
            if PHOTO_NAME.fullmatch(path) and c["url"] + urllib.parse.quote(path) == url:
                return f"{c['name']}/{path}"
    return None


def require_photo_source(photo):
    """A saved camera needs a City photo, or one from a listed collection whose checksum shows if it ever changes."""
    if photo["url"].startswith(CITY_PHOTO_FOLDERS):
        return
    if not collection_path(photo["url"]):
        raise ValueError(f"{photo['file']} is not from the City or a collection in photo-sources.json: {photo['url']}")
    if not re.fullmatch("[0-9a-f]{64}", photo.get("sha256") or ""):
        raise ValueError(f"Photo {photo['file']} needs its SHA-256 checksum.")


def require_sources(record, facts, source):
    """Never apply photo pixels to a newly substituted image or building frame."""
    require_row(record, source)
    require_row(facts, source)
    a, b = record["frame"], facts["frame"]
    if (record["row"] != facts["row"] or a["epsg"] != b["epsg"] or
            any(not math.isclose(u, v, rel_tol=0, abs_tol=1e-5)
                for u, v in zip([*a["origin"], a["x_axis_deg"], a["z0_navd88_ft"]],
                                [*b["origin"], b["x_axis_deg"], b["z0_navd88_ft"]], strict=True))):
        raise ValueError("Building or coordinate frame changed. Recheck the model before rebuilding.")
    sources = record["sources"]
    if sources["laser"] != facts["laser"]:
        raise ValueError("Lidar source changed. Recheck the model before rebuilding.")
    if [r["url"] for r in sources.get("assessor", [])] != [
        f"https://www.cambridgema.gov/propertydatabase/{r['pid']}" for r in facts.get("assessor", [])
    ]:
        raise ValueError("Assessor accounts changed. Check the parcel and property selection.")
    saved = {p["file"]: p for p in sources["photos"]}
    current = {p["file"]: p for p in facts["photos"]}
    for key in record["spec"].get("photos", {}):
        name = key + ".png"
        old, new = saved.get(name), current.get(name)
        if (not old or not new or old["url"] != new["url"] or old["taken"] != new["taken"]
                or (old.get("sha256") and old["sha256"] != new.get("sha256"))
                or (old.get("server_date") and new.get("server_date") and old["server_date"] != new["server_date"])):
            raise ValueError(f"Missing or different source for {name}. Check the photo reading.")


def require_local_photos(directory, facts):
    for photo in facts["photos"]:
        name = photo["file"]
        if not re.fullmatch(r"photo-[0-9]+[.]png", name):
            raise ValueError(f"Unexpected photo name {name!r}.")
        image = directory / name
        if not image.is_file() or (photo.get("prepared_sha256") and
                                   hashlib.sha256(image.read_bytes()).hexdigest() != photo["prepared_sha256"]):
            raise ValueError(f"Missing or edited local photo {name}. Recheck the reading.")


def reading_rows(readings, requested):
    rows = list(dict.fromkeys(requested or readings))
    for row in rows:
        if not re.fullmatch("[1-9][0-9]*", row) or row not in readings or not isinstance(readings[row], dict):
            raise ValueError(f"Missing or invalid photo reading for row {row!r}.")
    return rows
