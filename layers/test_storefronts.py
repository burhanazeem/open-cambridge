"""Tests use invented records and no network connection. Run from the repo root."""
import json
from pathlib import Path
import re
import tempfile
import unittest

from layers import storefronts as sf
from layers.shapes import local
from layers.test_shapes import boundary

LON, LAT = -71.1, 42.37


def square(center, half):
    """One polygon of tenth-foot rings around a local point."""
    x, y = center
    ring = [x - half, y - half, x + half, y - half, x + half, y + half, x - half, y + half]
    return [[[round(v * 10) for v in ring]]]


def lot(code, center, loc, use="Commercial"):
    return ["1 Test St", code, loc, center[0], center[1], 0, "", use, square(center, 60)]


def building(ident, row, lot_index, center):
    return [ident, 20, "BLDG", square(center, 30), row, [[lot_index, 100]]]


def test_city():
    here = local(LON, LAT)
    east = (here[0] + 300, here[1])
    address = lambda text, ml, ident: {"full_addr": text, "maplot": ml, "building_id": ident,
                                       "latitude": str(LAT), "longitude": str(LON)}
    return sf.City([lot("1-1", here, "F_A"), lot("2-2", east, "F_B")],
                   [building("10-1", 7, 0, here), building("20-1", 8, 1, east), building("20-2", 9, 1, (east[0] + 80, east[1]))],
                   [address("5 Main St", "1-1", "10-1"), address("9 Main St", "2-2", "")])


def permit(ident, name, **extra):
    row = {"id": str(ident), "dba": name, "business_name": name + " LLC", "issue_date": "2026-06-01T00:00:00.000",
           "full_address": "5 Main Street, Unit 2, Cambridge, MA 02139", "latitude": str(LAT), "longitude": str(LON),
           "food_est_permit_type": "Non Alcohol", "mbl": "1-1"}
    row.update(extra)
    return row


def listing(number, name, **tags):
    return {"type": "node", "id": number, "lat": LAT, "lon": LON, "tags": dict(tags, name=name)}


class StorefrontTests(unittest.TestCase):
    def build(self, food, trucks=(), osm=(), city=None):
        with tempfile.TemporaryDirectory() as tmp:
            paths = []
            for name, value in (("food", list(food)), ("trucks", list(trucks)),
                                ("osm", {"elements": list(osm), "osm3s": {"timestamp_osm_base": "2027-01-01T00:00:00Z"}})):
                paths.append(Path(tmp) / f"{name}.json")
                paths[-1].write_text(json.dumps(value))
            return sf.build(*paths, boundary(tmp), "2026-12-25", city=city or test_city())

    def test_current_permits_one_per_business_and_door(self):
        data = self.build([permit(1, "Blue Door"), permit(2, "Blue Door", issue_date="2026-11-01T00:00:00.000"),
                           permit(3, "Blue Door Bakery", issue_date="2026-01-01T00:00:00.000"),
                           permit(4, "Long Gone", issue_date="2024-06-01T00:00:00.000")])
        self.assertEqual(data["current_since"], "2025-09-25")
        self.assertEqual([(p["id"], p["name"], p["issued"]) for p in data["places"]], [("2", "Blue Door", "2026-11-01")])

    def test_a_renamed_or_moved_license_replaces_its_old_filing(self):
        data = self.build([permit(1, "Old Name", issue_date="2025-12-10T00:00:00.000"),
                           permit(1, "New Name", issue_date="2026-11-02T00:00:00.000")])
        self.assertEqual([p["name"] for p in data["places"]], ["New Name"])

    def test_leaves_out_places_that_are_not_storefronts(self):
        names = ["Tobin School", "Rock and Roll Daycare", "St. Paul AME Food Pantry", "HUDS Winthrop", "Fooda Inc."]
        data = self.build([permit(i, n) for i, n in enumerate(names, 1)] +
                          [permit(8, "Care Home Kitchen", food_est_permit_type="Daycare"), permit(9, "Corner Cafe")])
        self.assertEqual([p["name"] for p in data["places"]], ["Corner Cafe"])
        self.assertEqual(data["counts"]["excluded_not_public"], 6)

    def test_building_comes_from_city_records_or_stays_empty(self):
        here = local(LON, LAT)
        far = permit(3, "Somewhere Else", full_address="77 Other Rd", latitude="42.3705", longitude="-71.0990")
        # 340 ft east of the first door: on the second lot, between its two buildings.
        two = permit(2, "Two Buildings", full_address="9 Main St", mbl="2-2", latitude=str(LAT), longitude="-71.09874")
        places = {p["name"]: p for p in self.build([permit(1, "Matched"), two, far])["places"]}
        self.assertEqual((places["Matched"]["lot"], places["Matched"]["row"]), ("F_A", 7))
        self.assertEqual(places["Matched"]["address"], "5 Main Street")
        self.assertAlmostEqual(places["Matched"]["point"][0], here[0], delta=0.1)
        # The lot has two buildings, the address list gives no building ID and the point is in neither.
        self.assertEqual((places["Two Buildings"]["lot"], places["Two Buildings"]["row"]), ("F_B", None))
        # A parcel number that disagrees with the coordinates is not believed.
        self.assertEqual((places["Somewhere Else"]["lot"], places["Somewhere Else"]["row"]), (None, None))

    def test_hours_and_website_only_from_a_matching_listing(self):
        data = self.build([permit(1, "Blue Door Cafe"), permit(2, "Red Lantern")], osm=[
            listing(10, "Blue Door", amenity="cafe", opening_hours="Mo-Fr 07:00-19:00",
                    website="https://example.org/blue", **{"check_date:opening_hours": "2026-05-04"}),
            listing(11, "Lantern Supply", shop="hardware", opening_hours="24/7")])
        blue, red = data["places"]
        self.assertEqual((blue["opening_hours"], blue["website"], blue["osm"]["ref"], blue["osm"]["hours_checked"]),
                         ("Mo-Fr 07:00-19:00", "https://example.org/blue", "node/10", "2026-05-04"))
        self.assertEqual((red["opening_hours"], red["website"], red["osm"]), (None, None, None))

    def test_no_borrowed_hours(self):
        data = self.build([permit(1, "Arrow Street Arts"), permit(2, "Sushi Counter @ Big Market"),
                           permit(3, "Lobby Bar", business_name="Grand Hotel Company")], osm=[
            listing(10, "Arrow", shop="tailor", opening_hours="24/7"),
            listing(11, "Big Market", shop="supermarket", opening_hours="24/7"),
            listing(12, "Grand Hotel", tourism="hotel", opening_hours="24/7")])
        self.assertEqual([p["osm"] for p in data["places"]], [None, None, None])

    def test_category_from_listing_then_name_then_permit_type(self):
        case = sf.category_of
        food = "Food service, no alcohol"
        self.assertEqual(case(food, "Morning Cafe", "restaurant"), ("food", "Restaurant"))
        self.assertEqual(case(food, "Morning Cafe"), ("cafe", "Cafe"))
        self.assertEqual(case(food, "Morning Cafe", "no_such_kind"), ("cafe", "Cafe"))
        self.assertEqual(case("Food retail", "Harvard Coop"), ("books", "Bookstore"))
        self.assertEqual(case("Food retail", "Corner Goods"), ("grocery", "Market"))
        self.assertEqual(case("Package store", "Corner Goods"), ("grocery", "Wine & spirits"))
        self.assertEqual(case(food, "Donut Diner"), ("food", "Restaurant"))
        # Nothing to go on: a broad label, not a guess at the kind of place.
        self.assertEqual(case(food, "Blue Door"), ("food", "Food & drink"))
        self.assertEqual(set(sf.BY_TYPE), set(sf.KINDS.values()))

    def test_shops_from_openstreetmap_only_where_no_permit_applies(self):
        door = {"addr:housenumber": "5", "addr:street": "Main Street"}
        data = self.build([permit(1, "Skenderian Apothecary"), permit(2, "Kendall Cinema")], osm=[
            listing(10, "Page One", shop="books", opening_hours="Mo-Su 10:00-18:00", **door,
                    **{"check_date": "2026-05-04"}),
            listing(11, "Closed Bistro", amenity="restaurant", opening_hours="24/7"),
            listing(12, "Just A Name", shop="clothes"),
            listing(13, "Clip Joint", shop="hairdresser", opening_hours="24/7"),
            listing(14, "Skendarian Apothecary", shop="chemist", **door),
            listing(15, "Big Screen Theatres", amenity="cinema", website="https://example.org"),
            listing(16, "Members Gallery", shop="art", access="private", **door),
            listing(17, "Page One", shop="books", **door)])
        (shop,) = data["listings"]
        self.assertEqual((shop["id"], shop["category"], shop["label"], shop["address"], shop["lot"], shop["row"], shop["checked"]),
                         ("node/10", "books", "Bookstore", "5 Main Street", "F_A", 7, "2026-05-04"))
        self.assertNotIn("issued", shop)
        counts = data["counts"]
        self.assertEqual((counts["excluded_osm_food_unmatched"], counts["excluded_osm_bare_name"],
                          counts["excluded_osm_duplicate"]), (1, 1, 3))
        self.assertEqual(data["categories"], {"arts": 1, "books": 1, "shop": 1})

    def test_a_listing_without_an_address_uses_the_footprint_it_stands_in(self):
        (inside_one,) = self.build([], osm=[listing(10, "Page One", shop="books", opening_hours="24/7")])["listings"]
        self.assertEqual((inside_one["address"], inside_one["lot"], inside_one["row"]), (None, "F_A", 7))
        away = dict(listing(10, "Page One", shop="books", opening_hours="24/7"), lon=LON + 0.002)
        (outside,) = self.build([], osm=[away])["listings"]
        self.assertEqual((outside["lot"], outside["row"]), (None, None))

    def test_two_equal_listings_leave_it_unmatched(self):
        data = self.build([permit(1, "Twin Cafe")], osm=[listing(10, "Twin Cafe", opening_hours="24/7"),
                                                        listing(11, "Twin Cafe", opening_hours="Su off")])
        self.assertIsNone(data["places"][0]["opening_hours"])

    def test_missing_overpass_data_leaves_hours_null(self):
        with tempfile.TemporaryDirectory() as tmp:
            food, trucks = Path(tmp) / "food.json", Path(tmp) / "trucks.json"
            food.write_text(json.dumps([permit(1, "Blue Door")]))
            trucks.write_text("[]")
            data = sf.build(food, trucks, None, boundary(tmp), "2026-12-25", city=test_city())
        self.assertIsNone(data["sources"]["osm"])
        self.assertIsNone(data["places"][0]["opening_hours"])

    def test_filed_hours_are_grouped_and_kept_as_written(self):
        row = {d + "_hours": "7am-10pm" for d in sf.DAYS[:5]}
        row.update(saturday_hours="CLOSED", sunday_hours="N/A")
        self.assertEqual(sf.filed_hours(row, "{}_hours"), "Mon-Fri 7am-10pm; Sat Closed")
        self.assertIsNone(sf.filed_hours({}, "{}_hours"))

    def test_trucks_plot_only_an_address_the_city_lists(self):
        truck = {"id": "1", "mobile_food_truck_name": "Test Truck", "issue_date": "2026-04-01T00:00:00.000",
                 "location_of_food_truck_monday": "5 Main Street", "hours_of_operation_monday": "11-3",
                 "location_of_food_truck_tuesday": "5 Main Street", "hours_of_operation_tuesday": "11-3",
                 "location_of_food_truck_friday": "Various streets", "location_of_food_truck_sunday": "N/A"}
        (van,) = self.build([], trucks=[truck])["trucks"]
        first, second = van["stops"]
        self.assertEqual((first["days"], first["address"], first["hours"]), (["Mon", "Tue"], "5 Main Street", "11-3"))
        self.assertEqual((second["days"], second["point"]), (["Fri"], None))

    def test_record_is_deterministic_and_plain(self):
        rows = [permit(1, "Blue <b>Door</b> \u2013 Cafe"), permit(2, "Red Lantern")]
        a, b = self.build(rows), self.build(list(reversed(rows)))
        self.assertEqual([p["name"] for p in a["places"]], ["Blue b Door /b - Cafe", "Red Lantern"])
        self.assertEqual(a["places"], b["places"])
        self.assertEqual(json.loads(sf.dumps(a)), a)

    def test_published_record(self):
        raw = Path("data/storefronts.json").read_bytes()
        self.assertLess(len(raw), 450_000)
        self.assertNotIn(b"\r", raw)
        self.assertFalse(re.search("[\u2013\u2014<>]", raw.decode("utf-8")))
        data = json.loads(raw)
        self.assertEqual((data["layer"], data["checked"]), ("storefronts", "2026-12-25"))
        self.assertEqual(data["counts"]["places"], len(data["places"]))
        ids = [p["id"] for p in data["places"]]
        self.assertEqual(len(ids), len(set(ids)))
        for p in data["places"]:
            self.assertGreaterEqual(p["issued"], data["current_since"])
            if p["osm"] is None:
                self.assertIsNone(p["opening_hours"])
                self.assertIsNone(p["website"])
            if p["row"] is not None:
                self.assertIsNotNone(p["lot"])
        self.assertGreaterEqual(len(data["places"]), 700)
        self.assertEqual(data["counts"]["listings"], len(data["listings"]))
        self.assertEqual(len({s["id"] for s in data["listings"]}), len(data["listings"]))
        for s in data["listings"]:
            self.assertRegex(s["id"], r"^(node|way|relation)/\d+$")
            self.assertIn(s["category"], sf.LISTED)
            self.assertEqual((s["category"], s["label"]), sf.BY_KIND[s["kind"]])
            self.assertTrue(s["address"] or s["opening_hours"] or s["website"])
        for p in data["places"]:
            self.assertEqual((p["category"], p["label"]),
                             sf.category_of(p["type"], p["name"], p["osm"] and p["osm"]["kind"]))
        self.assertEqual(sum(data["categories"].values()),
                         len(data["places"]) + len(data["listings"]) + len(data["trucks"]))
        for t in data["trucks"]:
            self.assertNotIn("business_name", t)


if __name__ == "__main__":
    unittest.main()
