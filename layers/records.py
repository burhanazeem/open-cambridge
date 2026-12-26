"""Read footprint and parcel evidence from a local Open Cambridge snapshot."""

import argparse
import csv
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _rows(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream)


def _index(path, key):
    result = {}
    for record in _rows(path):
        value = record[key]
        if not value or value in result:
            raise ValueError(f"{path.name}: missing or repeated {key} {value!r}")
        result[value] = record
    return result


def _number(value):
    return float(value) if value else None


class Snapshot:
    """Load once for many queries. A row identifies one footprint in this edition."""

    def __init__(self, root=ROOT):
        root = Path(root)
        catalog = json.loads((root / "layers/catalog.json").read_text(encoding="utf-8"))
        self.edition = catalog["snapshot"]
        data = root / "data"
        self._footprints = _index(data / "building-dates.csv", "building_row")
        self._parcels = _index(data / "cambridge-parcels-fy2027.csv", "parcel_globalid")
        self._overlaps = defaultdict(list)
        for link in _rows(data / "building-parcel-overlaps.csv"):
            key = link["source_row"]
            lot = link["parcel_globalid"]
            if lot not in self._parcels or key not in self._footprints:
                raise ValueError(f"Unknown footprint or parcel in overlap {key}, {lot}")
            if self._footprints[key]["building_id"] != link["building_id"]:
                raise ValueError(f"Building ID mismatch on footprint {key}")
            self._overlaps[key].append(link)

    def rows(self):
        """Iterate the actual footprint rows, skipping gaps in the numbering."""
        return map(int, self._footprints)

    def find(self, building_id):
        """City IDs can repeat. Return every matching footprint row."""
        return [int(key) for key, row in self._footprints.items()
                if row["building_id"] == building_id]

    def footprint(self, row, *, snapshot):
        """Reject a reference from another release instead of guessing a match."""
        if snapshot != self.edition:
            raise ValueError(f"Requested {snapshot}, loaded {self.edition}")
        key = str(row)
        if key not in self._footprints:
            raise KeyError(f"No footprint {key} in {snapshot}")
        feature = self._footprints[key]
        parcels = []
        for link in self._overlaps.get(key, ()):
            lot = self._parcels[link["parcel_globalid"]]
            parcels.append({
                "parcel_globalid": lot["parcel_globalid"],
                "loc_id": lot["loc_id"],
                "map_lot": lot["ml"],
                "address": lot["cdd_address"] or None,
                "intersection_sqft": _number(link["intersection_sqft"]),
                "footprint_share_pct": _number(link["footprint_share_pct"]),
                "cdd_land_area_sqft": _number(lot["cdd_land_area_sqft"]),
                "gis_area_sqft": _number(lot["gis_area_sqft"]),
                "area_join": lot["cdd_land_use_join"],
                "flags": list(filter(None, lot["flags"].split("|"))),
                "parcel_source": lot["parcel_source_url"],
            })
        primary = feature["primary_loc_id"] or None
        if primary and not any(p["loc_id"] == primary for p in parcels):
            raise ValueError(f"Missing primary parcel overlap for footprint {key}")
        return {
            "snapshot": snapshot,
            "building_row": int(key),
            "building_id": feature["building_id"],
            "kind": feature["kind"],
            "footprint_layer_revision": feature["footprint_layer_revision"],
            "model_id": feature["model_id"] or None,
            "model_source_date": feature["model_source_date"] or None,
            "model_source": feature["model_source"] or None,
            "flags": list(filter(None, feature["review_flags"].split("|"))),
            "primary_loc_id": primary,
            "overlaps": parcels,
            "inspect": feature["inspect"] or None,
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    by = parser.add_mutually_exclusive_group(required=True)
    by.add_argument("--row", type=int, help="Footprint row within this snapshot")
    by.add_argument("--building-id", help="City ID, e.g. 129-7. Returns all matches.")
    parser.add_argument("--snapshot", help="Require this edition when using a saved row")
    args = parser.parse_args()
    city = Snapshot()
    rows = [args.row] if args.row is not None else city.find(args.building_id)
    if not rows:
        parser.error(f"No matching building in {city.edition}")
    try:
        matches = [city.footprint(i, snapshot=args.snapshot or city.edition) for i in rows]
    except (ValueError, KeyError) as error:
        parser.error(str(error))
    print(json.dumps(matches, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
