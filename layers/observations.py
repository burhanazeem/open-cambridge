"""Read checked building notes without loading a map, renderer or application."""
from datetime import date
import json
import re
from urllib.parse import urlsplit


def citation(url, checked):
    link = urlsplit(url)
    if (link.scheme != "https" or not link.hostname or link.username is not None
            or re.search(r"""[\s"'\\]""", url)):
        raise ValueError(f"Invalid source URL {url!r}")
    if date.fromisoformat(checked).isoformat() != checked:
        raise ValueError(f"Invalid check date {checked!r}")


def exteriors(path, snapshot, identities):
    """identities maps footprint row to (building ID, primary lot) for BLDGs."""
    data = json.loads(path.read_text(encoding="utf-8"))
    if set(data) != {"snapshot", "records"} or data["snapshot"] != snapshot:
        raise ValueError(f"Recheck exterior observations for {snapshot}")
    required = {"row", "building", "parcel", "name", "feature", "source", "reviewed"}
    notes = {}
    for note in data["records"]:
        row = note["row"]
        if (type(row) is not int or row in notes
                or identities.get(row) != (note["building"], note["parcel"])):
            raise ValueError(f"Recheck exterior identity at {row}")
        if (not required <= note.keys() or note.keys() - required - {"address", "completed"}
                or any(not isinstance(v, str) or not v.strip()
                       for k, v in note.items() if k not in ("row", "completed"))
                or ("completed" in note and type(note["completed"]) is not int)):
            raise ValueError(f"Unexpected exterior fields at {row}")
        citation(note["source"], note["reviewed"])
        notes[row] = {k: v for k, v in note.items() if k not in ("row", "building", "parcel")}
    return notes


def dated_notes(path, field, identities):
    """An event and an assessment may refer to one row, each with its own date."""
    fields = {"row", "building", "address", "parcel", "kind", field, "description",
              "qualification", "publisher", "source", "checked"}
    seen = set()
    for note in json.loads(path.read_text(encoding="utf-8")):
        row = note["row"]
        if (type(row) is not int or row in seen
                or identities.get(row) != (note["building"], note["parcel"], note["address"])):
            raise ValueError(f"Recheck {path.name} identity at {row}")
        seen.add(row)
        if (note.keys() != fields or any(not isinstance(v, str) or not v.strip()
                                         for k, v in note.items() if k != "row")
                or (field == "roll") != (note["kind"] == "Assessment")
                or (field == "roll" and not re.fullmatch(r"FY[0-9]{4}", note["roll"]))):
            raise ValueError(f"Invalid {path.name} fields at {row}")
        citation(note["source"], note["checked"])
        yield row, {k: v for k, v in note.items() if k not in ("row", "building", "parcel", "address")}
