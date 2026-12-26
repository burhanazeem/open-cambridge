"""Boundary and regression tests for the conditional screens and record crosswalks."""

from collections import Counter
import csv
from datetime import date
from decimal import Decimal
import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

import site_rules as site


class Climate(TestCase):
    def test_cool_target(self):
        self.assertIsNone(site.cool_target(1000, None))
        self.assertIsNone(site.cool_target(None, 30))
        for pct in (0, 15, 20):
            self.assertEqual(site.cool_target(5000, pct), 1000)
        self.assertEqual(site.cool_target(5214, 40), 2085.6)
        for area, pct in [(0, 20), (5000, 101), (-5, 40), (5000, -1), (float("inf"), 30)]:
            with self.assertRaises(ValueError):
                site.cool_target(area, pct)

    def test_work_and_foundation(self):
        args = dict(new_building=False, added_footprint_pct=49.99, new_foundation=True,
                    new_surface_parking=False, below_grade_exemption=False, green_project=False)
        def check(**changes):
            return site.climate_triggers(**(args | changes))
        self.assertEqual(check(), dict(flood=False, cool=False))
        for kw in [dict(new_building=True), dict(added_footprint_pct=50),
                   dict(green_project=True, new_foundation=False)]:
            self.assertEqual(check(**kw), dict(flood=True, cool=True))
        for kw in [dict(new_building=True, new_foundation=False), dict(new_surface_parking=True)]:
            self.assertEqual(check(**kw), dict(flood=False, cool=True))
        self.assertEqual(check(below_grade_exemption=True), dict(flood=True, cool=False))
        with self.assertRaises(ValueError):
            check(added_footprint_pct=-1)

    def test_covered_green_project(self):
        args = dict(construction_or_substantial_rehab=True, special_permit=False, site_plan=True,
                    housing=False, enhanced_option=True)
        def check(area, **changes):
            return site.green_requirements(area, **(args | changes))
        self.assertIsNone(check(24_999))
        self.assertIsNone(check(25_000, site_plan=False))
        self.assertIsNone(check(25_000, construction_or_substantial_rehab=False))
        self.assertEqual(check(25_000, site_plan=False, special_permit=True)["level"], "Silver")
        self.assertEqual(check(49_999)["level"], "Silver")
        self.assertEqual(check(50_000)["level"], "Gold")
        self.assertTrue(check(50_000)["embodied_emissions"])
        self.assertFalse(check(50_000, housing=True)["embodied_emissions"])
        self.assertTrue(check(25_000, rating="Passive House")["passive_house_testing"])
        self.assertTrue(check(25_000, rating="Enterprise Green Communities")["commissioning"])
        with self.assertRaises(ValueError):
            check(25_000, rating="Unknown")

    def test_protection_and_recovery(self):
        args = dict(space="occupiable", ltfe10=21, ltfe1=23.3, floor=21.1, below_grade=False,
                    adjoining_grade=23.4, barrier_top=None)
        def check(**changes):
            return site.flood_protection(**(args | changes))
        self.assertTrue(check()["protected"])
        self.assertIsNone(check(floor=21)["protected"])
        self.assertIsNone(check(ltfe10=None)["protected"])
        self.assertFalse(check(space="residential_habitable")["protected"])
        self.assertTrue(check(space="residential_habitable", below_grade=True)["protected"])
        self.assertTrue(check(space="residential_habitable", barrier_top=23.3)["protected"])
        self.assertEqual(check(space="critical_equipment"),
                         dict(standard="1%", elevation=23.3, protected=None))
        self.assertTrue(check(space="other", floor=21)["required"])
        self.assertFalse(check(space="other")["required"])
        self.assertTrue(check(small_entry_with_protected_route=True, floor=20.9)["required"])
        self.assertFalse(check(floor=20.9)["protected"])

    def test_roof(self):
        args = dict(new_sqft=25_000, aho=False, majority_affordable=False,
                    eligible_roof=9210, municipal=False, listed_nonres_share_pct=50)
        def check(**changes):
            return site.green_roof(**(args | changes))
        self.assertEqual(check(), dict(minimum_sqft=7368, solar_alone_allowed=False))
        self.assertTrue(check(municipal=True)["solar_alone_allowed"])
        self.assertTrue(check(listed_nonres_share_pct=49.99)["solar_alone_allowed"])
        for kw in [dict(aho=True), dict(new_sqft=24_999), dict(majority_affordable=True)]:
            self.assertIsNone(check(**kw))


class Housing(TestCase):
    def test_threshold_or_and_unknown(self):
        self.assertIsNone(site.inclusionary_threshold(9, None))
        self.assertIsNone(site.inclusionary_threshold(None, 9999))
        self.assertFalse(site.inclusionary_threshold(9, 9999))
        self.assertTrue(site.inclusionary_threshold(10, None))
        self.assertTrue(site.inclusionary_threshold(None, 10_000))
        self.assertTrue(site.inclusionary_threshold(5, 5000, voluntary=True))
        self.assertFalse(site.inclusionary_threshold(10, 12_000, approved_aho=True))
        with self.assertRaises(ValueError):
            site.inclusionary_threshold(-1, 0)

    def test_net_area_and_family_size(self):
        args = dict(townhouse_or_multifamily=True, affordable_units=7, market_units=28,
                    family_market_units=0)
        def check(area, **changes):
            return site.affordable_area(area, **(args | changes))
        self.assertEqual(check(29_999), (Decimal("5999.80"), 0))
        self.assertEqual(check(30_000), (6000, 1))
        self.assertEqual(check(44_999.99)[1], 1)
        self.assertEqual(check(45_000), (9000, 2))
        self.assertEqual(check(45_000, family_market_units=9), (9000, 3))
        self.assertEqual(check(45_000, townhouse_or_multifamily=False), (9000, 0))
        self.assertIsNone(check(45_000, permit_date=date(2016, 11, 30)))
        self.assertEqual(check(45_000, permit_date=date(2016, 12, 1)), (6750, 1))
        self.assertEqual(check(45_000, permit_date=date(2017, 6, 30)), (6750, 1))
        self.assertEqual(check(45_000, permit_date=date(2017, 7, 1)), (9000, 2))

    def test_contribution_basis(self):
        self.assertEqual(site.incentive_basis(29_999, 100_000), 0)
        self.assertEqual(site.incentive_basis(30_000, 59_999), 0)
        self.assertEqual(site.incentive_basis(30_001, 59_999), 1)
        self.assertEqual(site.incentive_basis(30_000, 60_000), 30_000)
        self.assertEqual(site.incentive_basis(11, 11, later_increase=True), 11)
        with self.assertRaises(ValueError):
            site.incentive_basis(30_000, 25_000)

    def test_aho_paths(self):
        args = dict(district_height=74, district_open=40, district_rear=18, corridor=False,
                    square=False, c1=True, lot_area=5000, preserved_register_building=False,
                    abutting_public_open=0, gfa=31_500, preserved_contiguous_green_pct=5, proposed_open_pct=31)
        def check(**changes):
            return site.aho_limits(**(args | changes))
        self.assertEqual(check(), dict(heights=[(100, 9)], open_pct=30, rear=15, front=0, side=0))
        self.assertEqual(check(c1=False)["heights"], [(135, 12)])
        self.assertEqual(check(c1=False, gfa=31_501)["heights"], [(100, 9)])
        self.assertEqual(check(c1=False, proposed_open_pct=30)["heights"], [(100, 9)])
        self.assertEqual(check(corridor=True, proposed_open_pct=30)["heights"], [(140, 12)])
        self.assertEqual(check(corridor=True, district_height=75, proposed_open_pct=30)["heights"], [(150, 13)])
        self.assertEqual(check(square=True, preserved_contiguous_green_pct=4.99)["heights"], [(170, 15)])
        self.assertEqual(check(square=True)["heights"], [(205, 18)])
        self.assertEqual(check(existing=[(130, 8), (100, 12)])["heights"], [(100, 9), (130, 8)])
        self.assertEqual(check(district_rear=5)["rear"], 5)
        self.assertEqual(check(preserved_register_building=True)["open_pct"], 15)
        self.assertEqual(check(abutting_public_open=1500)["open_pct"], 0)
        self.assertEqual(check(abutting_public_open=1499)["open_pct"], 30)
        self.assertEqual(check(lot_area=5001, abutting_public_open=1500)["open_pct"], 30)


class ProjectReview(TestCase):
    def test_table_1(self):
        for key, threshold in site.TRAFFIC.items():
            self.assertFalse(site.table_threshold({key: threshold - 1}))
            self.assertTrue(site.table_threshold({key: threshold}))
            for kw in [dict(change=True), dict(subsequent=True)]:
                self.assertFalse(site.table_threshold({key: threshold}, **kw))
                self.assertTrue(site.table_threshold({key: threshold + 1}, **kw))
        self.assertFalse(site.table_threshold({"fire_police": 100_000}))
        self.assertIsNone(site.table_threshold({"uncertain": 88_000}))
        for key in site.AUTOMATIC:
            self.assertTrue(site.table_threshold({key: 1}))
        self.assertFalse(site.table_threshold({"residences": 37_500, "retail": 12_500}))
        self.assertTrue(site.table_threshold({"residences": 37_500, "retail": 12_500.01}))

    def test_additional_permit(self):
        for zone in ("BA", "BA-1", "BA-2", "CAM-10", "MAS-12A"):
            def check(area, **kwargs):
                return site.project_review(zone, {"standard": area}, nonres_gfa=area, **kwargs)
            self.assertFalse(check(19_999)["special_permit"])
            self.assertEqual(check(20_000), dict(special_permit=True, traffic_study=False))
            self.assertFalse(check(20_000, subsequent=True)["special_permit"])
            self.assertTrue(check(20_001, subsequent=True)["special_permit"])
            self.assertFalse(check(20_001, change=True)["special_permit"])
        self.assertFalse(site.project_review("BA-3", {"standard": 20_000}, nonres_gfa=20_000)["special_permit"])

    def test_site_plan(self):
        args = dict(new_or_added_area=25_000, qualifying_alteration=False,
                    existing_area=60_000, public_street_distance=100)
        def check(zone, **changes):
            return site.site_plan(zone, **(args | changes))
        self.assertTrue(check("C-1"))
        self.assertFalse(check("C-1", public_street_distance=100.01))
        self.assertIsNone(check("C-1", public_street_distance=None))
        self.assertTrue(check("BA", public_street_distance=None))
        self.assertFalse(check("C-1", new_or_added_area=24_999))
        self.assertTrue(check("C-1", new_or_added_area=0, qualifying_alteration=True))
        self.assertFalse(check("MAS-6"))
        self.assertFalse(check("CAM-12"))

    def test_consultation(self):
        args = dict(special_area=True, new_nonres=False, new_or_added_area=1999, exterior_alteration=False,
                    new_parking=4, site_plan_applies=False, planning_permit=False, project_district=True,
                    new_use_area=50_000, exterior_change=False)
        def check(**changes):
            return site.advisory_procedures(**(args | changes))
        self.assertFalse(any(check().values()))
        for kw in [dict(new_parking=5), dict(new_nonres=True), dict(site_plan_applies=True, special_area=False),
                   dict(exterior_alteration=True, new_or_added_area=100)]:
            self.assertTrue(check(**kw)["staff"])
        self.assertTrue(check(new_or_added_area=2000)["public"])
        self.assertFalse(check(new_or_added_area=2000, planning_permit=True)["public"])
        self.assertTrue(check(exterior_change=True)["board"])
        self.assertFalse(check(exterior_change=True, planning_permit=True)["board"])
        self.assertEqual(check(new_or_added_area=50_000), dict(staff=False, public=False, board=True))


class Sources(TestCase):
    def test_pinned_snapshot(self):
        for file, digest in {
            "flood.csv": "1da3d0913ec33e14cac91216966bce5ffc57e085fb3d37315cf48dc7b40c5466",
            "projects.csv": "9e48c95c2dfa037a0359715b0b203f21f786056ba34776f37c29795ca54e516f",
        }.items():
            self.assertEqual(hashlib.sha256((site.HERE / file).read_bytes()).hexdigest(), digest)
        with (site.HERE.parent / "data/cambridge-parcels-fy2027.csv").open(encoding="utf-8") as f:
            ids = {(r["parcel_globalid"], r["ml"]) for r in csv.DictReader(f)}
        flood = site._flood_table()
        self.assertLessEqual(flood.keys(), ids)
        self.assertEqual(len(flood), 12_492)
        self.assertEqual(sum(bool(r["fema100_ft"]) for r in flood.values()), 116)
        self.assertEqual(sum(bool(r["ltfe1_ft"]) for r in flood.values()), 7114)
        self.assertEqual(sum(bool(r["ltfe10_ft"]) for r in flood.values()), 3944)
        self.assertTrue(all(2 <= int(r["pdf_page"]) <= 241 for r in flood.values()))
        self.assertFalse(any(ml == "104-96" for gid, ml in flood))
        cases = site._project_table()
        self.assertLessEqual(cases.keys(), ids)
        self.assertEqual(len(cases), 3351)
        counts = Counter(r["source"] for group in cases.values() for r in group)
        self.assertEqual(counts, Counter(log=172, article22=123, board=221, legacy=3035, energov=952, opengov=716))

    def test_reject_new_versions(self):
        with TemporaryDirectory() as temp:
            changed = Path(temp) / "input"
            changed.write_bytes(b"changed")
            with self.assertRaises(ValueError):
                site.flood_csv(changed)
            with self.assertRaises(ValueError):
                site._board_entries(changed)
            with self.assertRaises(ValueError):
                list(site._bza_leads([changed] * 3, {}, {}))

    @staticmethod
    def parcel(ml, **more):
        gid, = (g for g, m in site._flood_table() if ml == m)
        return dict(gid=gid, ml=ml, **more)

    def test_both_keys_required(self):
        p = self.parcel("37-48")
        for other in [dict(ml="37-48"), dict(gid=p["gid"]), p | {"ml": "84-75"}]:
            rows = site.evaluate(other)
            self.assertEqual([r["key"] for r in rows], ["cool", "flood"])
            self.assertEqual(rows[1]["actual"], "Unmatched")
            self.assertEqual(rows[0]["required"], "Confirm open space")

    def test_reporting_flood_and_bza(self):
        p = self.parcel("37-48", area=7316.924, open_required_pct=30)
        cool, flood, bza = site.evaluate(p)
        self.assertEqual(cool["required"], "Target ≈ 2,195 ft²")
        self.assertEqual(flood["actual"], "10% · 21  /  1% · 23.3")
        self.assertTrue(flood["url"].endswith("#page=203"))
        self.assertEqual(bza["actual"], "BZA-119814")
        self.assertIn("Unit address", bza["detail"])
        self.assertIn("id=119814", bza["url"])
        self.assertEqual(site.evaluate(self.parcel("200-3"))[1]["actual"], "Both N/A")
        self.assertIn("10% · N/A", site.evaluate(self.parcel("100-11"))[1]["actual"])
        overlay = site.evaluate(self.parcel("13-21"))[2]
        self.assertEqual((overlay["key"], overlay["status"]), ("floodplain", "review"))

    def test_records_remain_separate(self):
        leads = list(site._project_leads(self.parcel("267F-299")))
        self.assertCountEqual([r["key"] for r in leads], ["planning-board", "article-22", "development-log", "bza"])
        self.assertTrue(all(r["status"] == "info" and r["url"].startswith("https://") for r in leads))
        self.assertTrue(any(r["url"].endswith("/pb319") for r in leads))
        self.assertTrue(any(r["required"] == "Granted with Conditions" for r in leads))
        self.assertCountEqual([r["required"] for r in site._project_leads(self.parcel("16-6"))],
                              ["Complete 2015", "Completed 2018"])
        self.assertCountEqual([r["required"] for r in site._project_leads(self.parcel("150-125"))],
                              ["Approved", "Withdrawn", "Withdrawn", "Withdrawn"])

    def test_work_sensitive_prompts_do_not_grade_parcels(self):
        rows = site.evaluate(dict(ml="272-17", gid="{04E54721-D1EF-4B26-9B80-145B4ED040A3}",
                                  zone="BA-4", residential=True, units=27, wall_front=250.1, gfa=25_000))
        self.assertTrue({"walden", "inclusionary", "massing", "green-building"} <= {r["key"] for r in rows})
        self.assertTrue(all(r["status"] == "info" for r in rows))
        self.assertFalse(any(r["key"] == "aho" for r in site.evaluate({"zone": "OS"})))
