"""Offline regression tests for the two City snapshots and their distinct counting rules."""
import csv
import io
import json
import re
import sys
import unittest
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build  # noqa: E402


def housing(project, starts, net, year=2026, address="1 Test St"):
    return dict(project_id=str(project), address=address, map_lot="1-2", year_permitted=str(year),
                permit_type="", net_change=str(net), housing_starts=str(starts))


def permit(pid, area="", units="1", applied="2025-02-10", lot="1-2"):
    return dict(id=str(pid), full_address="1 Test St, Cambridge, MA", mbl=lot, status="Active",
                applicant_submit_date=applied, issue_date="2026-01-01", proposed_count_of_dwelling=units,
                gross_square_footage=area, stories_above_grade="")


class Annual(unittest.TestCase):
    def test_project_id_and_year_define_group_even_if_addresses_change(self):
        projects = build.projects_by_year([
            housing(1, 0, -2, 2025), housing(1, 3, 3), housing(1, 1, 1, address="3 Test St"),
            housing(2, 2, 2), housing(2, 2, 2)], [])
        self.assertEqual([(p["year"], p["project_id"], p["starts"], p["net_units"]) for p in projects],
                         [(2025, "1", 0, -2), (2026, "1", 4, 4), (2026, "2", 4, 4)])
        self.assertEqual(projects[1]["address"], "1 Test St / 3 Test St")
        self.assertEqual(build.by_year(projects)[1]["mid_size_projects"], 2)

    def test_large_starts_or_losses_take_priority_and_starts_differ_from_net(self):
        projects = build.projects_by_year([
            housing(1, 3, 4), housing(2, 4, 2), housing(3, 49, 49), housing(4, 50, 50),
            housing(5, 4, 4), housing(5, 0, -40), housing(5, 0, -10)], [])
        self.assertEqual(build.by_year(projects), [
            dict(year=2026, net_units=59, net_units_large=4, mid_size_projects=2, mid_size_new_units=53)])

    def test_unknown_values_are_not_zero_or_a_shared_project(self):
        for field in ("project_id", "net_change", "housing_starts"):
            with self.subTest(field=field), self.assertRaises(ValueError):
                build.projects_by_year([dict(housing(1, 1, 1), **{field: ""})], [])


class Refresh(unittest.TestCase):
    def test_reordering_keeps_source_rows_but_changed_multiplicity_is_detected(self):
        first, second = permit(1), permit(2)
        original = build.text([first, second, second])
        downloads = [io.BytesIO(build.text(data).encode()) for data in ([second, first, second], [first, second])]
        with TemporaryDirectory() as folder, patch.object(build, "HERE", Path(folder)), \
                patch.object(build, "KEEP", {build.CONSTRUCTION: build.KEEP[build.CONSTRUCTION]}), \
                patch.object(build, "urlopen", side_effect=downloads):
            target = build.HERE / "inputs" / build.CONSTRUCTION
            target.parent.mkdir()
            target.write_text(original, encoding="utf-8")
            build.fetch()
            self.assertEqual(target.read_text(encoding="utf-8"), original)
            build.fetch()
            self.assertEqual(build.rows(build.CONSTRUCTION), [first, second])


class Construction(unittest.TestCase):
    def test_only_identical_copies_of_the_same_id_are_duplicates(self):
        excluded = []
        rows = build.construction_permits([permit(1), permit(2), permit(1), permit(3, lot=""), permit(4, lot="")], excluded)
        self.assertEqual([p["other_permit_ids_on_lot"] for p in rows], ["2", "1", "", ""])
        self.assertEqual(excluded, [dict(source=build.CONSTRUCTION, source_row=4, id="1", reason="duplicate_id")])
        with self.assertRaisesRegex(ValueError, "Conflicting"):
            build.construction_permits([permit(1), permit(1, units="4")], [])

    def test_exclusions_are_distinct_from_missing_or_zero_area(self):
        excluded = []
        rows = build.construction_permits([
            permit(""), permit(1, units=""), permit(2, units="0"), permit(3, applied=""),
            dict(permit(4), issue_date=""), permit(5), permit(6, area="0")], excluded)
        self.assertEqual([e["reason"] for e in excluded],
                         ["missing_id", "missing_units", "zero_units", "missing_application_date", "missing_issue_date"])
        self.assertEqual([p["area_status"] for p in rows], ["missing", "zero"])
        coverage = build.sizes_by_period(rows)["coverage"]
        self.assertIsNone(coverage["before"]["applied_from"])
        self.assertEqual(coverage["after"]["with_area"], 0)

    def test_application_date_period_and_exact_floor_area_edges(self):
        records = [permit(0, "4000", applied="2025-02-09T00:00:00.000")]
        records += [permit(i, area, units="9") for i, area in enumerate(
            ("3999.99", "4000", "9999.99", "10000", "14999.99", "15000", ""), 1)]
        data = build.sizes_by_period(build.construction_permits(records, []))
        self.assertEqual(data["nine_units"], {"before": 0, "after": 7})
        self.assertEqual(data["sizes"][0]["before"], 1)
        self.assertEqual([b["thousand"] for b in data["sizes"] if b["after"]], [4, 9, 10, 14])
        after = data["coverage"]["after"]
        self.assertEqual((after["with_area"], after["charted"], after["below_range"], after["above_range"]), (6, 4, 1, 1))


class Snapshot(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = build.outputs()
        cls.page = json.loads(cls.files["data.json"])
        cls.permits = list(csv.DictReader(io.StringIO(cls.files["new-buildings.csv"])))
        cls.projects = list(csv.DictReader(io.StringIO(cls.files["projects-by-year.csv"])))
        cls.excluded = list(csv.DictReader(io.StringIO(cls.files["exclusions.csv"])))

    def test_outputs_match_inputs(self):
        for name, content in self.files.items():
            self.assertEqual((HERE / name).read_text(encoding="utf-8"), content, name)

    def test_no_personal_columns(self):
        for name in build.KEEP:
            self.assertFalse([c for c in build.rows(name)[0] if re.search("name|owner|licens|applicant(?!_submit_date)", c)])

    def test_each_input_record_is_accounted_for_once(self):
        self.assertEqual(Counter(e["reason"] for e in self.excluded),
                         dict(before_2016=598, missing_year=2, duplicate_id=2, missing_units=28, zero_units=93))
        self.assertEqual({e["id"] for e in self.excluded if e["reason"] == "duplicate_id"}, {"47542", "1206917"})
        included = {build.HOUSING: [int(i) for p in self.projects for i in p["source_rows"].split()],
                    build.CONSTRUCTION: [int(p["source_row"]) for p in self.permits]}
        for source, indices in included.items():
            indices.extend(int(e["source_row"]) for e in self.excluded if e["source"] == source)
            self.assertEqual(sorted(indices), list(range(2, len(build.rows(source)) + 2)))

    def test_every_annual_total_reconciles_to_the_city_and_displayed_projects(self):
        source = build.rows(build.HOUSING)
        self.assertEqual(len(self.projects), 513)
        self.assertEqual(self.page["partial_year"], 2026)
        self.assertEqual([y["year"] for y in self.page["years"]], list(range(2016, 2027)))
        for y in self.page["years"]:
            year = y["year"]
            self.assertEqual(y["net_units"], sum(int(r["net_change"]) for r in source if r["year_permitted"] == str(year)))
            records = [p for p in self.page["mid_projects"] if p["year"] == year]
            self.assertEqual(y["mid_size_projects"], len(records))
            self.assertEqual(y["mid_size_new_units"], sum(p["starts"] for p in records))
        self.assertEqual([y["mid_size_projects"] for y in self.page["years"]], [4, 8, 5, 6, 1, 4, 5, 2, 3, 7, 19])
        self.assertEqual([y["net_units_large"] for y in self.page["years"]], [799, 631, 843, 866, 468, 321, 351, 103, 545, -63, 110])
        self.assertEqual(self.page["years"][-1]["mid_size_new_units"], 179)
        self.assertEqual({p["project_id"]: p["matching_project_ids"] for p in self.projects if p["matching_project_ids"]},
                         {"793": "837", "837": "793"})

    def test_shared_lots_are_visible_without_reinterpreting_proposed_units(self):
        self.assertEqual(len({p["permit_id"] for p in self.permits}), 268)
        for lot, addresses in (("180-14", ["44 Russell St"] * 5), ("190-82", ["108 Harvey St", "110 Harvey St"]),
                               ("97-28", ["168 Allston St", "170 Allston St"]), ("201.5-36", ["13 Vincent St", "15 Vincent St"])):
            group = [p for p in self.permits if p["map_lot"] == lot]
            self.assertCountEqual([p["address"] for p in group], addresses)
            self.assertTrue(all(p["area_status"] == "missing" and p["other_permit_ids_on_lot"] for p in group))
        for street, proposed, starts, net in (("181 Grove St", ["4"] * 4, 4, 3), ("35 Cherry St", ["10"] * 3, 10, 10)):
            self.assertEqual([p["proposed_units"] for p in self.permits if p["address"] == street], proposed)
            projects = [p for p in self.page["mid_projects"] if p["address"] == street]
            self.assertEqual([(p["starts"], p["net_units"]) for p in projects], [(starts, net)])

    def test_floor_area_coverage_and_ranges(self):
        self.assertEqual(self.page["nine_units"], {"before": 0, "after": 8})
        for period, expected in (
            ("before", (185, 49, 15, 56, "2018-08-02", "2025-02-05", "2018-09-28", "2025-07-16")),
            ("after", (83, 45, 38, 27, "2025-02-28", "2026-10-01", "2025-05-09", "2026-12-09")),
        ):
            c = self.page["coverage"][period]
            self.assertEqual((c["permits"], c["with_area"], c["charted"], c["shared_lot"],
                              c["applied_from"], c["applied_to"], c["issued_from"], c["issued_to"]), expected)
            self.assertEqual(c["charted"], sum(b[period] for b in self.page["sizes"]))
            self.assertEqual(c["with_area"], c["charted"] + c["below_range"] + c["above_range"])
            self.assertEqual(c["permits"], c["with_area"] + c["missing_area"] + c["zero_area"])
        self.assertEqual([b["after"] for b in self.page["sizes"]], [2, 5, 2, 3, 5, 11, 1, 6, 0, 2, 1])
        self.assertEqual(next(r["floor_area_sqft"] for r in self.permits if r["permit_id"] == "47047"), "4719.8")


if __name__ == "__main__":
    unittest.main()
