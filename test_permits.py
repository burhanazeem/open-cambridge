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
                                    permits.rows(permits.ADDRESSES), models, permits.status())
        self.assertEqual(json.loads(gzip.decompress(permits.OUTPUT.read_bytes())), placed)
        self.assertEqual(sum(map(len, placed.values())) + len(left), len(permits.rows(permits.TABLE)))
        self.assertEqual({r["record"]: r["model"] for group in placed.values() for r in group if r["model"]}, models)

    def test_every_model_has_a_current_picture(self):
        self.assertEqual(permit_pictures.problems(), [])

    def test_a_picture_goes_stale_only_when_its_building_changes(self):
        model = {"id": "1", "title": "A", "source": {"status": {}}, "notes": [], "roof": 30}
        same = permit_pictures.fingerprint({**model, "title": "B", "source": {}, "notes": ["Text"]})
        self.assertEqual(permit_pictures.fingerprint(model), same)
        self.assertNotEqual(permit_pictures.fingerprint({**model, "roof": 31}), same)

    def test_map_lot_then_address(self):
        lots = [parcel("1-2", "A"), parcel("1-3", "B"), parcel("9-9", "C"), parcel("9-9", "D")]
        doors = [{"full_addr": "5 Elm St", "maplot": "1-3"}]
        placed, left = permits.link([
            permit(id="1", mbl="001-0002"), permit(id="2", full_address="5 Elm St, Cambridge, MA"),
            permit(id="3", mbl="9-9"), permit(id="4", mbl="1-2", full_address="5 Elm St, Cambridge, MA")],
            lots, doors, {"10": "10"})
        self.assertEqual(set(placed), {"A", "B"})
        self.assertEqual(left, ["3", "4"])  # A shared map-lot, then two answers that disagree.

    def test_map_numbers_keep_their_decimals(self):
        self.assertEqual([permits.maplot(v) for v in ("267.3-28-CCC", "267.3-286", "0267-0003", "201.5-36", "267.3", "")],
                         ["267.3-28", "267.3-286", "267-3", "201.5-36", "", ""])

    def test_blanchard_and_vincent_go_to_their_own_lots(self):
        placed, _ = permits.link(permits.rows(permits.TABLE), permits.rows(permits.PARCELS), permits.rows(permits.ADDRESSES), {})
        ml = {p["loc_id"]: p["ml"] for p in permits.rows(permits.PARCELS)}
        lot = {r["record"]: ml[loc] for loc, group in placed.items() for r in group}
        self.assertEqual(lot["1429546"], "267.3-28")  # 87-101 Blanchard Rd, 110 homes
        self.assertEqual([lot["35361"], lot["35392"]], ["201.5-36", "201.5-36"])  # 13 and 15 Vincent St

    def test_map_lots_that_look_alike_once_simplified_stay_out(self):
        lots = [parcel("7-01", "A"), parcel("07-1-CCC", "B"), parcel("7.2-1", "C")]
        placed, left = permits.link([permit(id="1", mbl="7-1"), permit(id="2", mbl="7.2-1")], lots, [], {})
        self.assertEqual((set(placed), left), ({"C"}, ["1"]))

    def test_every_set_of_plans_was_on_file_when_its_permit_was_issued(self):
        issued = {r["viewpoint_id"]: r["issue_date"] for r in permits.rows(permits.TABLE)}
        for path in sorted(permits.MODELS.glob("*.json")):
            model = json.loads(path.read_text())
            found = model["source"]["status"]
            self.assertEqual(list(found["uploaded"]), [model["id"], *model.get("records", [])], path.name)
            for record, day in found["uploaded"].items():
                self.assertTrue("2025" <= day <= issued[record], record)
            # Plans that aren't sealed, or that call themselves unfinished, always carry a disclaimer.
            self.assertTrue(found["stage"] and found["marking"] and found["seal"], path.name)
            if change := found.get("revision"):
                self.assertTrue(issued[model["id"]] <= change["approved"] and change["uploaded"] <= change["approved"], path.name)
                self.assertTrue(model["source"]["url"].endswith(change["record"]) and change["change"], path.name)
            unfinished = found["stage"] in ("Draft", "Schematic design", "Design development", "90% construction set", "Issued for client")
            if unfinished or found["seal"].startswith("None"):
                self.assertIn("disclaimer", found, path.name)

    def test_unreadable_numbers_stay_empty(self):
        self.assertEqual([permits.number(v) for v in ("", "0", "n/a", "66.85", "6")], [None, None, None, 66.85, 6])


if __name__ == "__main__":
    unittest.main()
