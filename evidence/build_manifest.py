"""Build a deterministic catalog of verified evidence records. No network access."""
import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from evidence.check import FIELDS, check, validate  # noqa: E402

OUT = HERE / "manifest.json"
SNAPSHOT = re.compile(r"\b(cambridge-\d{4}-\d{2}-\d{2})\b")
ROW = re.compile(r"\brow\s+(\d+)\b")
PARCEL = re.compile(r"\b(?:primary\s+)?parcel\s+(F_\d+_\d+)\b")
PARCEL_ID = re.compile(r"\b(F_\d+_\d+)\b")
PHOTO = re.compile(r"^photos/[a-z0-9]+(?:-[a-z0-9]+)*\.jpg$")


def parse_place(place):
    """Read snapshot, footprint row and parcel ID when the place field names them."""
    snapshot = SNAPSHOT.search(place)
    row = ROW.search(place)
    parcel = PARCEL.search(place) or PARCEL_ID.search(place)
    return {
        "snapshot": snapshot.group(1) if snapshot else None,
        "row": int(row.group(1)) if row else None,
        "parcel": parcel.group(1) if parcel else None,
    }


def source_kind(source):
    if PHOTO.fullmatch(source):
        return "photo"
    url = urlsplit(source)
    if url.scheme == "https" and url.hostname and url.username is None and not any(c.isspace() for c in source):
        return "https"
    raise ValueError("Use a public HTTPS URL or a matching photos/*.jpg source")


def record_entry(path):
    photo = validate(path)
    data = json.loads(path.read_text(encoding="utf-8"))
    kind = source_kind(data["source"])
    if photo and kind != "photo":
        raise ValueError(f"{path.name}: photo pairing does not match the source")
    if not photo and kind != "https":
        raise ValueError(f"{path.name}: expected a public HTTPS source")
    entry = {"id": path.stem, "file": f"records/{path.name}"}
    for key in sorted(FIELDS | ({"license"} if "license" in data else set())):
        entry[key] = data[key]
    entry["source_kind"] = kind
    entry.update(parse_place(data["place"]))
    return entry


def build(root=HERE):
    check(root)
    records_dir = root / "records"
    records = [record_entry(path) for path in sorted(records_dir.iterdir())]
    return {
        "count": len(records),
        "records": records,
    }


def encoded(manifest):
    return json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True) + "\n"


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Exit if evidence/manifest.json is stale")
    args = parser.parse_args(argv)
    text = encoded(build())
    if args.check:
        if not OUT.is_file() or OUT.read_text(encoding="utf-8") != text:
            raise SystemExit("Regenerate evidence/manifest.json")
        print(f"Evidence manifest matches {OUT.name}.")
        return
    OUT.write_text(text, encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)} with {json.loads(text)['count']} records.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        sys.exit(str(error))
