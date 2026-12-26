"""Check permit links to parcels and the fields the project keeps."""
import gzip
import json
import unittest

import permit_pictures
import permits


def parcel(ml, loc, flags=""):
    return {"ml": ml, "loc_id": loc, "flags": flags}


def permit(**extra):
    return {**dict.fromkeys(permits.FIELDS, ""), "id": "1", "viewpoint_id": "10", **extra}


class PermitTests(unittest.TestCase):
    def test_table_keeps_only_reviewed_fields(self):
        table = permits.rows(permits.TABLE)
        self.assertEqual(list(table[0]), permits.FIELDS)
        self.assertEqual(len({r["id"] for r in table}), len(table))
        self.assertFalse([f for f in permits.FIELDS if "name" in f or "license" in f or "cost" in f])

    def test_built_file_matches_the_table(self):
        models = permits.drawn()
        placed, left = permits.link(permits.rows(permits.TABLE), permits.rows(permits.PARCELS),
                                    permits.rows(permits.ADDRESSES), models)
        self.assertEqual(json.loads(gzip.decompress(permits.OUTPUT.read_bytes())), placed)
        self.assertEqual(sum(map(len, placed.values())) + len(left), len(permits.rows(permits.TABLE)))
        self.assertEqual({r["record"]: r["model"] for group in placed.values() for r in group if r["model"]}, models)

    def test_every_model_has_a_current_picture(self):
        self.assertEqual(permit_pictures.problems(), [])

    def test_map_lot_then_address(self):
        lots = [parcel("1-2", "A"), parcel("1-3", "B"), parcel("9-9", "C"), parcel("9-9", "D")]
        doors = [{"full_addr": "5 Elm St", "maplot": "1-3"}]
        placed, left = permits.link([
            permit(id="1", mbl="001-0002"), permit(id="2", full_address="5 Elm St, Cambridge, MA"),
            permit(id="3", mbl="9-9"), permit(id="4", mbl="1-2", full_address="5 Elm St, Cambridge, MA")],
            lots, doors, {"10": "10"})
        self.assertEqual(set(placed), {"A", "B"})
        self.assertEqual(left, ["3", "4"])  # A shared map-lot, then two answers that disagree.

    def test_unreadable_numbers_stay_empty(self):
        self.assertEqual([permits.number(v) for v in ("", "0", "n/a", "66.85", "6")], [None, None, None, 66.85, 6])


if __name__ == "__main__":
    unittest.main()
