"""Regression checks for the use schedule, district branches and source labels."""
from collections import Counter
import csv
from pathlib import Path
import unittest

import use_rules as u


def parcel(zone="C-1", code="101", use="Residential", **kw):
    return dict(zone=zone, zones=[zone], code=code, use=use, general=use, units=1,
                count=1, built=True, residential=use == "Residential", mixed=False) | kw


def report(*args, **kwargs):
    rows = u.evaluate(parcel(*args, **kwargs))
    return {r["key"]: r for r in rows}


def principal(*args, **kwargs):
    return report(*args, **kwargs)["use"]


class TableTests(unittest.TestCase):
    def test_full_schedule(self):
        self.assertEqual((len(u.TABLE), len(u.COLUMN)), (140, 28))
        self.assertEqual(set(u.USE_NAMES), set(u.TABLE))
        self.assertEqual(sum(len(ids.split()) for _, _, ids in u.ROWS), 140)
        for section, (page, cells) in u.TABLE.items():
            self.assertTrue(u.USE_NAMES[section])
            self.assertIn(page, range(62, 69))
            self.assertEqual(len(cells), 10)
        pairs = [(z, s) for s in u.TABLE for z in u.COLUMN]
        self.assertEqual(Counter(u.table_status(z, s) for z, s in pairs),
                         {"No": 1755, "Yes": 1691, "SP": 439, "PB": 35})
        for z, s in pairs:
            if u.use_status(z, s) != u.table_status(z, s):
                self.assertTrue(u.table_notes(z, s), (z, s))

    def test_source_cells_are_independent_of_exceptions(self):
        self.assertTrue(all(u.table_status(z, "4.32.j") == "PB" for z in u.COLUMN))
        self.assertEqual(u.table_status("IA", "4.31.i"), "PB")
        self.assertEqual(u.table_status("C-1", "4.31.1.b"), "SP")
        self.assertEqual(u.use_status("C-1", "4.31.1.b"), "No")
        self.assertEqual(u.use_status("C-3A", "4.31.1.b"), "Yes")
        self.assertEqual(u.use_status("C-3B", "4.31.1.b"), "Review")
        self.assertEqual(u.use_status("O-1", "4.31.i"), "No")
        self.assertEqual(u.use_status("O-1", "4.36.a"), "SP")
        self.assertEqual(u.use_status("BB", "4.35.g"), "Yes")
        self.assertEqual(u.use_status("BB-1", "4.35.g"), "No")
        self.assertEqual(u.use_status("BB-2", "4.37.h"), "No")
        self.assertIn("59", u.table_notes("C-2", "4.35.a-1"))
        self.assertNotIn("59", u.table_notes("C-2", "4.35.a-2"))
        self.assertIn("2,500", u.table_notes("BA", "4.35.b"))
        self.assertIn("50 ft", u.table_notes("IA-1", "4.37.b.2"))
        self.assertIn("500 ft", u.table_notes("IB-1", "4.37.b.2"))
        self.assertIsNone(u.table_status("SD-2", "4.31.g"))
        self.assertIsNone(u.use_status("C-1", "4.31.c"))
        self.assertIsNone(u.use_status("CAM-6", "4.31.c"))
        self.assertEqual(u.table_notes("Unknown", "4.31.g"), "")

    def test_corridor_permissions_and_active_use_are_different(self):
        self.assertEqual(len(u.CORRIDORS), 7)
        for zone in u.CORRIDORS:
            self.assertIsNone(u.table_status(zone, "4.31.a"))
            self.assertEqual(u.use_status(zone, "4.35.b"), "Review")
            self.assertEqual(u.use_status(zone, "4.33.h.4"), "PB")
            self.assertEqual(u.use_status(zone, "4.34.f"), "Yes")
            self.assertIn("separate", u.table_notes(zone, "4.34.f"))
            self.assertIn("lists", u.table_notes(zone, "4.34.b"))
            self.assertEqual(u.use_status(zone, "4.37.h"), "PB")
            self.assertIn("Business B", u.table_notes(zone, "4.37.h"))
            self.assertEqual(u.use_status(zone, "4.37.k"), "No")
        self.assertEqual(u.use_status("CAM-10", "4.31.1.a"), "Yes")
        self.assertEqual(u.use_status("CAM-12", "4.31.1.a"), "PB")
        self.assertEqual(u.use_status("CAM-10", "4.31.1.b"), "PB")
        self.assertEqual(u.use_status("MAS-12", "4.31.1.b"), "Review")
        self.assertIn("PUD-POR", u.table_notes("MAS-12A", "4.31.1.b"))
        self.assertIn("formula", u.table_notes("CAM-6", "4.35.a-3"))
        self.assertNotIn("formula", u.table_notes("MAS-6", "4.35.a-3"))

    def test_institutional_history_and_exceptions(self):
        status = u.institutional_status
        counts = Counter(status(c, i, h) for c in u.INSTITUTIONAL
                         for i in (True, False) for h in (1, 2, 3))
        self.assertEqual(counts, {"Yes": 78, "SP": 48, "No": 42, "SP4": 28, "SP5": 14, "No6": 6})
        self.assertEqual(status("c.8", True, {1, 3}), "SP4")
        self.assertEqual(status("c.8", False, {1, 3}), "No")
        self.assertEqual(status("c.8", False, 3), "No6")
        self.assertEqual(status("c.8", False, 3, True), "SP")
        self.assertEqual(status("c.8", False, 3, False, True), "SP")
        self.assertEqual(status("c.8", False, 3, False, False), "No")
        self.assertEqual(status("c.2", False, 3), "SP5")
        self.assertEqual(status("c.2", False, 3, True), "Yes")
        self.assertEqual(status("c.2", False, 3, False, True), "SP")
        self.assertEqual(status("g.5", False, 1), "SP4")
        self.assertIsNone(status("c.2", None, 3))
        self.assertIsNone(status("c.2", True, []))
        self.assertIsNone(status("c.2", True, [1, 4]))


class EvidenceTests(unittest.TestCase):
    def test_permission_when_specific_facts_are_verified(self):
        hotel = dict(eligible_area_pct=50, all_vehicle_entries=True)
        self.assertEqual(u.use_status("C-2", "4.31.1.b", hotel), "Yes")
        hotel["eligible_area_pct"] = 49.9
        self.assertEqual(u.use_status("C-2", "4.31.1.b", hotel), "SP")
        hotel.update(in_porter_pud=False, south_shepard_wendell=True)
        self.assertEqual(u.use_status("MAS-12", "4.31.1.b", hotel), "PB")
        self.assertEqual(u.use_status("MAS-12A", "4.31.1.b", hotel), "No")
        hotel.update(in_porter_pud=True)
        self.assertEqual(u.use_status("MAS-12A", "4.31.1.b", hotel), "Yes")
        craft = dict(shop_gfa_including_storage=2500, offsite_equipment_impacts=False)
        self.assertEqual(u.use_status("BA", "4.35.b", craft), "Yes")
        craft.update(shop_gfa_including_storage=2500.1)
        self.assertEqual(u.use_status("BA", "4.35.b", craft), "SP")
        self.assertEqual(u.use_status("CAM-6", "4.35.b", craft), "PB")
        self.assertEqual(u.use_status("C-1", "4.35.a-3", {"no_housing_two_years": False}), "No")
        self.assertEqual(u.use_status("C-1", "4.32.n", {"charging_systems": 3}), "No")
        self.assertEqual(u.use_status("C-1", "4.36.j", {"municipal_land": True}), "Yes")
        inst = dict(institutional_category="c.8", inside=False, lot_status=3, same_category=True)
        self.assertEqual(u.use_status("C-1", "4.33.b.7", inst), "SP")

    def test_rental_rules_are_opt_in(self):
        self.assertFalse(any(k.startswith("rental") for k in report()))
        facts = dict(hours=10, hourly=False, commercial=False, operator_occupied=True,
                     occupied_offers=1, authorized_operator=True, whole_unit=False,
                     away_days=7, rooms_offered=3, lawful_bedrooms=3)
        def row(key):
            return report(short_term_rental=facts)["rental-" + key]["status"]
        self.assertEqual(row("duration"), "pass")
        self.assertEqual(row("operator"), "pass")
        self.assertEqual(row("rooms"), "pass")
        self.assertEqual(row("records"), "review")
        facts.update(hours=9, away_days=8)
        self.assertEqual(row("duration"), "flag")
        self.assertEqual(row("rooms"), "flag")
        facts.update(hours=24, operator_occupied=False, building_units=5,
                     adjacent_offers=1, lives_in_building=True, owns_all_units=True,
                     whole_unit=True, one_party=True)
        self.assertEqual(row("operator"), "flag")
        self.assertEqual(row("rooms"), "pass")
        facts.update(building_units=4)
        self.assertEqual(row("operator"), "pass")
        facts.update(hours=720)
        self.assertEqual(report(short_term_rental=facts)["rental"]["status"], "info")


class DistrictTests(unittest.TestCase):
    def test_principal_use_uncertainty(self):
        self.assertEqual(principal()["status"], "pass")
        self.assertEqual(principal("OS")["status"], "flag")
        self.assertEqual(principal("C-1", "340", "Office")["status"], "flag")
        self.assertEqual(principal("C-1", "340", "Office/R&D")["status"], "review")
        self.assertEqual(principal("C-1", "342", "Health")["status"], "flag")
        self.assertEqual(principal("C-2A", "342", "Health")["status"], "review")
        self.assertEqual(principal("C-1", "1014")["status"], "review")
        self.assertEqual(principal("C-1", "337", "Transportation")["status"], "review")
        self.assertEqual(principal("C-1", "130", "Vacant", built=False)["status"], "info")
        self.assertEqual(principal("C-1", "0104", "Residential with Ground Floor Commercial")["status"], "review")
        self.assertEqual(principal("OS", zones=["OS", "C-1"])["status"], "review")
        self.assertEqual(principal("CAM-X")["status"], "review")
        self.assertEqual(principal(units=2)["status"], "review")
        self.assertEqual(principal(built=False)["status"], "review")
        self.assertEqual(u.evaluate({})[0]["status"], "review")

    def test_institutional_map_does_not_set_history(self):
        row = principal("C-1", "9421", "Education Residential", overlays=["MIT"])
        self.assertIn("SP4", row["detail"])
        self.assertEqual(row["status"], "review")
        self.assertIn("No6", principal("C-1", "9421", "Education Residential")["detail"])
        self.assertNotIn("No6", principal("BA", "9421", "Education Residential")["detail"])
        self.assertFalse(u.may_override(parcel(overlays=["MIT"])))

    def test_special_district_local_modifications(self):
        for z in ["SD-2", "SD-9", "SD-10(F)", "SD-10(H)"]:
            self.assertEqual(u.dimension_zone(parcel(z)), "C-1")
            self.assertEqual(u.dimension_zone(parcel(z, "340", "Office")), z)
            self.assertEqual(principal(z, "340", "Office")["status"], "review")
        self.assertIn("Board of Zoning Appeal", principal("SD-1", "300", "Hotel")["detail"])
        self.assertEqual(principal("SD-6", "300", "Hotel")["status"], "flag")
        self.assertIn("excluded", principal("SD-1", "336", "Transportation")["detail"])
        self.assertEqual(report("SD-3", area=19500)["lot-area"]["status"], "flag")
        self.assertEqual(report("SD-3", width=None)["lot-width"]["status"], "review")
        self.assertEqual(report("SD-8", front=3.5)["front"]["status"], "flag")
        self.assertEqual(report("SD-8", front=5)["front"]["status"], "review")
        self.assertEqual(report("SD-8", front=6)["front"]["status"], "pass")
        self.assertNotIn("front", report("SD-8A", front=1))
        self.assertIn("street-use", report("CRDD", faces={"Massachusetts Ave": 0}))
        self.assertIn("green-buffer", report("BB-1", faces={"Green St": 1}))
        self.assertNotIn("green-buffer", report("BB-2", faces={"Green St": 1}))

    def test_approved_plans_cover_multiple_lots(self):
        rows = report("BA", pud=["PUD-8"], area=100)
        self.assertEqual(rows["use"]["status"], "review")
        self.assertEqual(rows["pud-8"]["status"], "info")
        self.assertIn("7½", rows["pud-8"]["required"])
        self.assertEqual(rows["plan"]["status"], "review")
        self.assertEqual(report("MXD", height=280)["height"]["status"], "review")
        self.assertEqual(report("ASD")["district"]["page"], 355)
        self.assertIn("Porter", principal("MAS-12", "300", "Hotel", pud=["PUD-POR"])["required"])
        self.assertIn("formula-business", report("CAM-6", "325", "Commercial"))
        self.assertNotIn("formula-business", report("MAS-6", "325", "Commercial"))

    def test_overlay_exceptions_and_precedence(self):
        self.assertFalse(u.may_override(parcel(overlays=["Mixed Use Residential"])))
        self.assertTrue(u.may_override(parcel("C-1", "340", "Office", overlays=["MXR"])))
        self.assertEqual(u.overlay_types(parcel(overlays=["MIT / MXR", "Mixed Use Residential"])), {"Institutional", "MXR"})
        self.assertFalse(u.may_override(parcel(overlays=["Parkway"])))
        self.assertTrue(u.may_override(parcel(overlays=["Parkway"], count=2)))
        self.assertTrue(u.may_override(parcel(overlays=["Parkway"], crosses=True)))
        self.assertEqual(report(overlays=["Parkway"])["parkway"]["status"], "info")
        rows = report("IB", "401", "Industrial", overlays=["Parkway / AOD-5", "AOD-Q"])
        self.assertIn("quad-yards", rows)
        self.assertIn("Planning Board", principal("O-1", "424", "Utility", overlays=["AOD-Q"])["detail"])
        self.assertIn("Planning Board", principal("IB-2", "401", "Industrial", overlays=["AOD-Q"])["detail"])
        self.assertIn("Planning Board", principal("O-1", "332", "Commercial", overlays=["AOD-Q"])["required"])
        self.assertEqual(principal("C-1", "324", "Commercial")["required"], "Tenant permit")
        self.assertNotIn("parkway", rows)
        self.assertIn("20 %", rows["alewife-open"]["required"])
        self.assertIn("central-yards", report("SD-7"))
        self.assertIn("mass-main", report(overlays=["Mass and Main Residential Mixed Income Subdistrict"]))

    def test_basement_conversion_is_a_per_building_option(self):
        def basement(year, units, count=1):
            return report("C-1", "112", overlays=["Basement Housing"], year=year, units=units, count=count)["basement"]
        self.assertEqual(basement(1929, 29)["status"], "info")
        self.assertEqual(basement(1930, 30)["status"], "info")
        self.assertEqual(basement(1929, 30)["required"], "Up to 4 new units")
        self.assertEqual(basement(1929, 67)["required"], "Up to 10 new units")
        self.assertNotIn("new units", basement(1929, 67, 2)["required"])
        self.assertEqual(basement(None, 50)["status"], "review")


class SnapshotTests(unittest.TestCase):
    def test_all_mapped_districts_and_tags_are_routed(self):
        csv_path = Path(__file__).resolve().parents[1] / "data" / "cambridge-parcels-fy2027.csv"
        zones, tags = set(), set()
        with csv_path.open(encoding="utf-8-sig", newline="") as stream:
            for row in csv.DictReader(stream):
                zones.update(row["all_base_zones"].split("|"))
                tags.update(u.overlay_types({"overlays": row["overlay_names"].split("|"),
                                             "pud": row["pud_field_values"].split("|")}))
        self.assertEqual(zones, set(u.COLUMN) | set(u.CORRIDORS) | set(u.DISTRICT_CHECKS))
        optional = {"Basement Housing", "Institutional", "Central Square", "Harvard Square", "Prospect Street",
                    "AOD-Q", "Parkway", "ECHO", "MXR", "AOD-5", "Concord", "AOD-6", "Memorial Drive",
                    "Mass and Main", "Pathway", "Lesley Porter", "Grand Junction Pathway", "Kirkland",
                    "ECCE", "Hammond and Gorham"}
        self.assertEqual(tags, optional | set(u.PUD))
        for tag in tags:
            rows = report("C-1", overlays=[tag])
            self.assertGreater(len(rows), 1, tag)
            for row in rows.values():
                self.assertIn(row["status"], {"review", "pass", "flag", "info"})
                self.assertTrue(row["cite"] and row["page"] and row["detail"])


if __name__ == "__main__":
    unittest.main()
