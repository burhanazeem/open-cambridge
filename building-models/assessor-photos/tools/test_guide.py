#!/usr/bin/env python3
"""Keep this folder correct: links, commands and copied reference text. Offline.

  python building-models/assessor-photos/tools/test_guide.py
"""
import json
import re
import tempfile
import unittest
from pathlib import Path

from common import CITY, HERE, KIT, MIRRORS, REPO, SITE, accounts, addresses_of, buildings, lots, photo_files, photos_for, sketch_files

DOCS = sorted(HERE.rglob("*.md"))


class Guide(unittest.TestCase):
    def test_repeated_ids_keep_their_own_addresses(self):
        # Both Avon Hill lots belong to the first footprint. Neither belongs to Hillside.
        self.assertEqual(addresses_of(18197), ["86 Avon Hill St", "88 Avon Hill St"])
        self.assertEqual(addresses_of(18198), [])
        self.assertEqual(addresses_of(18153), ["40 Gorham St"])
        self.assertEqual(addresses_of(18150), [])
        self.assertEqual(addresses_of(18119), ["5 Walden Mews"])
        self.assertEqual(addresses_of(17849), ["119 Walden St"])

    def test_links_stay_inside_the_folder(self):
        for f in DOCS:
            for link in re.findall(r"\]\(([^)]+)\)", f.read_text()):
                if link in (CITY, "https://www.cambridgema.gov/robots.txt"):
                    continue  # the only outside pages this guide points to
                with self.subTest(file=f.name, link=link):
                    path, _, anchor = link.partition("#")
                    target = (f.parent / path).resolve() if path else f
                    self.assertTrue(target.is_relative_to(HERE), "points outside this folder")
                    self.assertTrue(target.exists(), "missing file")
                    if anchor:
                        heads = [re.sub(r"[^\w -]", "", h).strip().lower().replace(" ", "-") for h in re.findall(r"^#+ (.+)$", target.read_text(), re.M)]
                        self.assertIn(anchor, heads)

    def test_json_examples_are_valid(self):
        for f in DOCS:
            for block in re.findall(r"^```json\n(.*?)^```", f.read_text(), re.S | re.M):
                if "..." in block or block.count("\n{") or block.startswith('"'):
                    continue  # fragments and several objects in one block
                with self.subTest(file=f.name, block=block[:50]):
                    json.loads(block)

    def test_scripts_named_here_exist(self):
        for f in DOCS:
            for name in set(re.findall(r"building-models/[\w./-]+\.(?:py|md|json|txt)\b", f.read_text())):
                if "/work/" in name or "/specs/" in name:
                    continue
                with self.subTest(file=f.name, script=name):
                    self.assertTrue((REPO / name).exists())

    def test_reference_pages_match_the_kit(self):
        """If this fails, someone changed READING.md or SPEC.md. Copy the changed lines here."""
        for theirs, ours in (("READING.md", "reading.md"), ("SPEC.md", "parts.md")):
            have = (HERE / ours).read_text().splitlines()
            for line in (KIT / theirs).read_text().splitlines()[1:]:
                line = line.replace("[READING.md](READING.md)", "[reading.md](reading.md)")
                self.assertTrue(line in have, f"{ours} is behind {theirs}: {line[:80]}")

    def test_every_reading_key_is_explained(self):
        source = (KIT / "apply.py").read_text().split("def to_photo")[1].split("def apply_reading")[0]
        text = (HERE / "reading.md").read_text() + (HERE / "parts.md").read_text()
        for key in set(re.findall(r'r\.get\("(\w+)"', source)):
            self.assertTrue(f"`{key}`" in text, f"{key} is not explained")

    def test_photo_index(self):
        import identity
        import prepare

        by_lot = accounts()
        rows = {r["property_id"]: r for group in by_lot.values() for r in group}
        self.assertEqual(len(rows), 21607)
        for r in rows.values():
            names = [name for year in MIRRORS for name in photo_files(r, year)] + sketch_files(r)
            self.assertTrue(names)
            for name in names:
                self.assertEqual(identity.collection_path(prepare.address_of(name)), name)
        self.assertLessEqual({f"{SITE}/{folder}/" for folder in MIRRORS.values()}, {c["url"] for c in identity.COLLECTIONS})
        self.assertFalse([k for k in rows["20625"] if re.search("owner|name|address|sale|value", k)])
        self.assertEqual([p["property_id"] for p in photos_for(18127, lots(), by_lot)], ["20625"])
        self.assertIn(18127, buildings())

    def test_make_index_keeps_the_right_accounts_and_no_owner_fields(self):
        import contextlib
        import io
        import sqlite3
        from unittest.mock import patch

        import make_index

        def building(style, stories):
            return json.dumps([{"exterior_style": style, "exterior_numstories": stories, "owner_name": "SECRET", "owner_address": "SECRET", "saleprice": "SECRET"}])

        with tempfile.TemporaryDirectory() as t:
            index, db = Path(t) / "index.csv", Path(t) / "index.sqlite"
            index.write_text(",".join(make_index.COLUMNS[:-2]) + "\n" + "1,9-1,9-1,TWO-FAM-RES,OLD,,2,,,,,,1,,1\n" + "7,9-7,9-7,X,GONE,,1,,,,,,,1,1\n" + "8,9-8,9-8,X,,,,,,,,,,,1\n")
            c = sqlite3.connect(db)
            c.execute("create table properties (pid, gisid, map_lot, propertyclass, bldg_count, assessor_json)")
            c.execute("create table media (remote_path, media_type, local_path, status)")
            c.execute("create table property_media (pid, remote_path, media_type, ordinal)")
            c.executemany("insert into properties values (?,?,?,?,?,?)", [
                (1, "9-1", "9-1", "CONDO-BLDG", 1, building("", 0)), (2, "9-1", "9-1-2", "CONDOMINIUM", 1, building("", 0)),
                (3, "9-1", "9-1-3", "CONDOMINIUM", 1, building("", 0)), (5, "9-1", "9-1-5", "CONDOMINIUM", 1, building("", 0)), (4, "9-4", "9-4", "HOUSE", 1, building("CAPE", 2.0)), (8, "9-8", "9-8", "X", 1, building("", 0))])
            c.executemany("insert into media values (?,?,?,?)", [
                ("a", "photo", "photos/a.jpg", "done"), ("b", "photo", "photos/b.jpg", "done"), ("e", "photo", "photos/e.jpg", "error"), ("c", "photo", "photos/c.jpg", "not_found"), ("s", "sketch", "sketches/s.jpeg", "done"), ("u", "sketch", "sketches/u.jpeg", "done")])
            c.executemany("insert into property_media values (?,?,?,?)", [
                (1, "a", "photo", 0), (2, "a", "photo", 0), (5, "a", "photo", 0), (5, "u", "sketch", 0), (3, "b", "photo", 0), (4, "b", "photo", 1), (4, "a", "photo", 0), (4, "c", "photo", 2), (4, "e", "photo", 3), (4, "s", "sketch", 0)])
            c.commit()
            c.close()
            with patch.object(make_index, "INDEX", index), contextlib.redirect_stdout(io.StringIO()):
                make_index.main(db)
            text = index.read_text()
            rows = {r["property_id"]: r for r in make_index.table(index)}
        self.assertNotIn("SECRET", text)
        self.assertEqual(sorted(rows), ["1", "3", "4", "5", "7"], "a unit that adds no photo or sketch is left out, an old account with a photo stays, and one with nothing goes")
        self.assertEqual((rows["1"]["style"], rows["1"]["photo_2019"], rows["1"]["photos_2026"]), ("OLD", "1", "photos/a.jpg"))
        self.assertEqual((rows["4"]["stories"], rows["4"]["photos_2026"], rows["4"]["sketches_2026"]), ("2", "photos/a.jpg;photos/b.jpg", "sketches/s.jpeg"))

    def test_a_photo_missing_from_the_mirror_is_passed_over(self):
        import urllib.error
        from unittest.mock import patch

        import prepare

        def download(name):
            if "gone" in name or "down" in name:
                raise urllib.error.HTTPError(name, 404 if "gone" in name else 503, "", None, None)
            return Path(name)

        with patch.object(prepare, "download", download):
            self.assertEqual(list(prepare.available(["m/gone.jpg", "m/a [1].jpg"])),
                             [(Path("m/a [1].jpg"), f"{SITE}/m/a%20%5B1%5D.jpg")])
            with self.assertRaises(urllib.error.HTTPError):
                list(prepare.available(["m/down.jpg"]))

    def test_the_same_picture_is_kept_once(self):
        import numpy as np
        import prepare
        from PIL import Image

        rng = np.random.default_rng(1)
        with tempfile.TemporaryDirectory() as t:
            def picture(name, seed, size):
                f = Path(t) / f"{name}.png"
                Image.fromarray(seed).resize(size, Image.BICUBIC).save(f)
                return f, name

            front, side = (rng.integers(0, 255, (9, 12), np.uint8) for _ in range(2))
            new, again, other = picture("2026", front, (1600, 1200)), picture("2021", front, (1024, 768)), picture("2019", side, (2000, 1500))
            self.assertEqual(prepare.different([new, again, other]), [new, other])

    def test_photos_come_by_year_with_the_main_account_first(self):
        from unittest.mock import patch

        import prepare

        def account(pid, lot, photos):
            return dict(property_id=pid, lot=lot, unit_lot="", photo_2019="1", photo_2021="", photos_2026=photos, sketches_2026=f"{pid}.jpeg")

        found, new = [account("7", "1-2", "a.jpg;b.jpg"), account("8", "1-3", "b.jpg;c.jpg")], MIRRORS["2026"]
        with patch.object(prepare, "available", lambda names: [(n, n) for n in names if "c.jpg" not in n]):
            photos, missing = prepare.collect(found, ["2026", "2021", "2019"])
        self.assertEqual([url for _, url, _ in photos], [f"{new}/a.jpg", f"{new}/b.jpg", "prop-images/7.jpg", "prop-images/8.jpg"])
        self.assertEqual(([year for *_, year in photos], missing), (["2026", "2026", "2019", "2019"], 1))
        self.assertEqual(prepare.other_lots(found, "1-2"), {f"{SITE}/{n}": "1-3" for n in (f"{new}/c.jpg", f"{new}/8.jpeg", "prop-images/8.jpg")}, "b.jpg is on both lots")

    def test_all_sketches_with_buildings_before_units(self):
        import prepare

        def account(lot, unit, sketches):
            return dict(lot=lot, unit_lot=unit, sketches_2026=sketches)

        whole, other, unit = account("1-2", "1-2", "a;b"), account("1-3", "", "c;b"), account("1-2", "1-2-4", "d")
        self.assertEqual(prepare.sketches_of([unit, whole, other]), [f"{MIRRORS['2026']}/{x}" for x in "abcd"])
        self.assertEqual(prepare.sketches_of([unit, account("1-2", "1-2-5", "e")]), [f"{MIRRORS['2026']}/{x}" for x in "de"], "units can be separate buildings")

    def test_city_photo_is_checked_and_never_requested(self):
        import prepare
        from PIL import Image

        at = "https://www.cambridgema.gov/Assess/PropertyDatabase/Photos/0123/a%20b.jpg"
        with tempfile.TemporaryDirectory() as t:
            photo, page = Path(t) / "house.jpg", Path(t) / "page.jpg"
            Image.new("RGB", (40, 30)).save(photo)
            page.write_text("<html>")
            self.assertEqual(prepare.city_photo(photo, at.replace("www.cambridgema.gov/Assess", "WWW.cambridgema.gov/assess") + "?x=1"), (photo, at))
            other = at.replace("/Assess/", "/")
            self.assertEqual(prepare.city_photo(photo, other), (photo, other), "the address is kept as found")
            for file, address in ((page, at), (photo, "https://www.cambridgema.gov/propertydatabase/123"), (Path(t) / "none.jpg", at)):
                with self.subTest(file=file.name, address=address), self.assertRaises(SystemExit):
                    prepare.city_photo(file, address)

    def test_no_option_fetches_city_pages(self):
        import contextlib
        import io
        from unittest.mock import patch

        import prepare

        with patch.object(prepare, "WORK") as work, patch.object(prepare.subprocess, "run") as run, patch("sys.argv", ["prepare.py", "8004", "--from-city"]):
            with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
                prepare.main()
        work.mkdir.assert_not_called()
        run.assert_not_called()
        for f in [*HERE.rglob("*.md"), *(HERE / "tools").glob("*.py")]:
            if f.name != "test_guide.py":
                self.assertNotIn("--from-city", f.read_text(), f.name)

    def test_scan_measures_the_share_with_a_roof(self):
        from unittest import mock

        import gather
        import numpy as np
        import scan
        from shapely.geometry import box

        outline = box(0, 0, 60, 30)
        layer = mock.Mock()
        layer.shape.return_value = outline
        layer.iterShapeRecords.return_value = []

        xs, ys = (v.ravel() for v in np.meshgrid(np.arange(-15, 75, 1.0), np.arange(-15, 45, 1.0)))
        half = (xs > 0) & (xs < 30) & (ys > 0) & (ys < 44)
        points = np.c_[xs, ys, np.where(half, 125.0, 100.0), np.where(half, 6, 2), np.ones(len(xs))]
        with mock.patch.object(gather, "layer", lambda *_: layer), mock.patch.object(gather, "lidar", lambda _: points):
            m = scan.measure(1)
        self.assertAlmostEqual(m["share"], 0.5, delta=0.05)
        self.assertAlmostEqual(m["bare"], 0.5, delta=0.05)
        self.assertEqual(m["middle"], 25.0)
        self.assertGreater(m["past_sqft"], 200)
        self.assertEqual(scan.verdict(m, ""), "PARTLY")
        self.assertEqual(scan.verdict({**m, "share": 1}, ""), "CHANGED?")
        self.assertEqual(scan.verdict({**m, "share": 1, "past_sqft": 0}, ""), "ok")
        self.assertEqual(scan.verdict({**m, "share": 1, "past_sqft": 0}, "2024"), "CHANGED?")
        self.assertEqual(scan.verdict({**m, "returns": 5}, ""), "NO ROOF")

    def test_build_reports_changed_openings_and_bare_laser_roofs(self):
        import pickle
        from unittest import mock

        import apply_row
        import numpy as np
        import shorthand
        import solve

        window = {"type": "window", "name": "w", "wall": "front", "at": 0, "px": ["photo-0", 0, 0, 5, 4]}
        solved = {"cameras": {"photo-0": {"cam": [], "size": [9, 9]}}, "boxes": {"w": [0, 3, 0, 4]}}
        xs, ys = (v.ravel() for v in np.meshgrid(np.arange(0.5, 10), np.arange(0.5, 10)))
        roof = lambda x: np.c_[xs + x, ys, np.full(len(xs), 10.0), np.full(len(xs), 6), np.ones(len(xs))]  # noqa: E731
        square = np.array([[0, 0, 10], [10, 0, 10], [10, 10, 10], [0, 10, 10]], float)
        parts = {"parts": [("roof", "roof", "laser", square, np.array([[0, 1, 2], [0, 2, 3]]))]}
        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            (d / "spec.json").write_text("{}")
            (d / "facts.json").write_text(json.dumps({"footprint": [[[0, 0], [10, 0], [10, 10], [0, 10]]], "around": {"neighbors": []}}))
            (d / "parts.pkl").write_bytes(pickle.dumps(parts))
            with mock.patch.object(shorthand, "expand", lambda *_: [window]), mock.patch.object(solve, "back", lambda cam, uv, *_: np.array([0, *uv], float)):
                self.assertEqual(list(apply_row.moved(d, solved)), [("w", [5.0, 4.0, 3.0, 4.0])])
                solved["boxes"]["w"] = [0, 5.1, 0, 4]
                self.assertEqual(list(apply_row.moved(d, solved)), [])
            np.save(d / "points.npy", roof(0))
            self.assertEqual(apply_row.unmodeled(d), [])
            np.save(d / "points.npy", np.r_[roof(0), roof(10)])
            found = apply_row.unmodeled(d)
            self.assertEqual(len(found), 1)
            self.assertGreater(found[0][:, 0].min(), 10)

    def test_small_openings_are_named_as_small(self):
        from unittest import mock

        import apply_row
        import shorthand

        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            for n in ("spec.json", "facts.json"):
                (d / n).write_text("{}")
            solved = {"boxes": {"transom": [0, 3, 8, 8.7], "lost": [0, 3, 4, 8], "kept": [5, 8, 4, 8]}}
            with mock.patch.object(shorthand, "expand", lambda *_: [{"name": "kept"}]):
                self.assertEqual(list(apply_row.tiny(d, solved)), [("transom", (3, 0.7))])

    def test_flat_things_on_a_roof(self):
        import numpy as np
        from common import flat_things

        chimney = np.array([[x, y, 24.0] for x in (1, 2, 3) for y in (1, 2, 3)])
        leaves = np.array([[20 + i % 3, i // 3, 22.0 + i * 0.7] for i in range(9)])
        P = np.r_[chimney, leaves]
        self.assertEqual([len(q) for q in flat_things(P, np.full(len(P), 20.0))], [9])
        self.assertEqual(list(flat_things(P, np.full(len(P), 23.5)))[:1], [])

    def test_standing_keeps_laser_labels_for_the_review(self):
        import pickle

        import apply_row
        import laser
        import numpy as np

        roof = np.array([[0, 0, 20], [10, 0, 20], [10, 10, 20], [0, 10, 20]], float)
        faces = np.array([[0, 1, 2], [0, 2, 3]])
        points = [[x, y, 24, 6 if x < 3 else 5, 1] for x in (1, 2, 3) for y in (1, 2, 3)]
        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            (d / "facts.json").write_text(json.dumps({"footprint": [roof[:, :2].tolist()]}))
            (d / "parts.pkl").write_bytes(pickle.dumps({"parts": [("A", "roof", roof, faces)]}))
            np.save(d / "points.npy", np.array(points, float))
            [(patch, covered)] = apply_row.standing(d)
            self.assertEqual(covered, 0)
            self.assertEqual(laser.labels(patch), "building 6, high veg 3")

    def test_attached_houses_are_compared(self):
        import neighbors
        import numpy as np
        from shapely.geometry import box

        def house(row, x0, things, points=()):
            r = neighbors.Row.__new__(neighbors.Row)
            r.row, r.outline, r.things = row, box(x0, 0, x0 + 20, 30), things
            r.points, r.roof = np.array(points, float).reshape(-1, 3), lambda xy: np.full(len(xy), 20.0)
            return r

        thing = lambda x0, x1, color: dict(name="chimney", color=color, shape=box(x0, 10, x1, 13), z=24.0)  # noqa: E731
        seen = [[x, y, 24] for x in (18.5, 19.5, 20.5, 21.5) for y in (10, 11.5, 13)]
        halves = house("1", 0, [thing(18, 20, "#808080")], seen), house("2", 20, [thing(20, 22, "#808080")])
        self.assertEqual(neighbors.compare(*halves), [])
        twice = house("1", 0, [thing(18, 20.9, "#808080")]), house("2", 20, [thing(19, 22, "#808080")])
        self.assertIn("overlap", neighbors.compare(*twice)[0])
        colors = house("1", 0, [thing(18, 20, "#808080")]), house("2", 20, [thing(20, 22, "#a03020")])
        self.assertIn("differ in color", neighbors.compare(*colors)[0])
        missing = house("1", 0, [], seen), house("2", 20, [])
        self.assertIn("one thing across the wall", neighbors.compare(*missing)[0])

    def test_panes_drawn_over_each_other_are_named(self):
        import pickle

        import apply_row
        import numpy as np
        from build import as_mesh, box as solid

        def glass(name, y0, y1, x=0.0):
            m = as_mesh(solid(x, x + 0.1, y0, y1, 3, 7))
            return (name + " glass", "glass", "photo", np.array(m.vertices), np.array(m.faces))

        with tempfile.TemporaryDirectory() as t:
            for parts, want in (([glass("a", 0, 3), glass("b", 2, 5), glass("c", 8, 9)], [("a", "b", 1.0, 4.0)]),
                                ([glass("a", 0, 3), glass("b", 2, 5, x=2)], []), ([], [])):
                (Path(t) / "parts.pkl").write_bytes(pickle.dumps({"parts": parts}))
                self.assertEqual(list(apply_row.layered(Path(t))), want)

    def test_reading_says_what_it_ignored(self):
        import apply

        spec = {"parts": [{"name": "steps 1"}]}
        reading = {"drop": ["steps 1", "steps *"], "set": {"bay 9": {}}, "openings": [{"on": "front A", "glass_from": 0.2}, {"on": "back A", "door": [[0, 0, 1, 1]], "glass_from": 0.2}]}
        self.assertEqual([line.split(":")[0] for line in apply.ignored(spec, reading)], ["drop", "set", "openings, front A"])

    def test_corners_next_door_need_a_clear_height(self):
        import contextlib
        import io

        import corners
        import numpy as np

        xs, ys = (v.ravel() for v in np.meshgrid(np.arange(20.5, 40), np.arange(0.5, 20)))
        z = np.where(xs < 30, 25.0, 18.0 + 6 * (np.arange(len(xs)) % 2))  # flat on the near side, broken on the far side
        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            square = lambda a, b: [[a, 0], [b, 0], [b, 20], [a, 20], [a, 0]]  # noqa: E731
            (d / "facts.json").write_text(json.dumps({"footprint": [square(0, 10)], "around": {"neighbors": [square(20, 40)]}}))
            np.save(d / "points.npy", np.c_[xs, ys, z, np.full(len(xs), 6), np.ones(len(xs))])
            with contextlib.redirect_stdout(io.StringIO()) as out:
                corners.neighbors(d)
        self.assertEqual(sorted(re.findall(r"PY, (.*?)\]", out.getvalue())), ["20.0, 0.0, 25.0", "20.0, 20.0, 25.0"])

    def test_scan_names_outlines_that_are_not_buildings(self):
        import scan
        from shapely.geometry import box

        self.assertEqual(scan.not_a_building(box(0, 0, 60, 4), 1, {1: ["1-1"]}), "SLIVER")
        self.assertEqual(scan.not_a_building(box(0, 0, 60, 30), 1, {}), "NO LOT")
        self.assertEqual(scan.not_a_building(box(0, 0, 60, 30), 1, {1: ["1-1"]}), "")

    def test_find_lists_a_persons_own_photos(self):
        from unittest import mock

        import find

        with tempfile.TemporaryDirectory() as t, mock.patch.dict("os.environ", {find.LOCAL: t}):
            (Path(t) / "index.csv").write_text("file,map_rows,city_account,city_url\na.jpg,5,77,\nb.jpg,6 8,,\nc.jpg,9,,\n")
            self.assertEqual([f.name for f, _ in find.local_photos(8, {"77"})], ["a.jpg", "b.jpg"])
        with mock.patch.dict("os.environ", clear=True):
            self.assertEqual(find.local_photos(8, {"77"}), [])

    def test_queue_finishes_buildings_before_starting_more(self):
        import shutil
        import subprocess

        if not shutil.which("node"):
            self.skipTest("needs Node")
        source = (HERE / "workflows/model-queue.js").read_text().replace("export const meta", "const meta")
        play = """
const order = [], args = {do: 'model', rows: Array.from({length: 20}, (_, i) => ({row: i + 1})), repo: '', python: '', scratch: ''};
Object.assign(args, JSON.parse(process.argv[1]));
let busy = 0, most = 0;
const log = () => {}, parallel = (f) => Promise.all(f.map((g) => g()));
const agent = async (_, {label}) => {
  most = Math.max(most, ++busy); order.push(label); await new Promise((r) => setTimeout(r, 1)); busy--;
  const [kind, n] = label.split(' '), row = +n, lesson = '';
  if (kind === 'model') { if (row === 2) throw Error('boom'); return row === 1 ? null : {row, status: row === 3 ? 'skipped' : 'built', lesson}; }
  if (kind === 'review') return {row, verdict: label.endsWith('again') || row > 6 ? 'accept' : 'fix', findings: ['x'], lesson};
  if (kind === 'fix') return {row, builds: row !== 4, shape_changed: row === 5, done: '', lesson};
  return {row, verdict: 'accept', findings: [], lesson};
};
(async () => {
const got = await (async () => {""" + source + """})();
console.log(JSON.stringify({order, most, status: got.rows.map((r) => r.status)}));
})()"""
        def run(**options):
            cmd = ["node", "-e", play, json.dumps(options)]
            return json.loads(subprocess.run(cmd, capture_output=True, text=True, check=True).stdout)

        r = run()
        self.assertEqual(r["status"], ["failed", "failed", "skipped", "needs lead", *["ready"] * 16])
        self.assertLessEqual(r["most"], 8)
        self.assertLess(r["order"].index("review 7"), r["order"].index("model 20"))
        self.assertIn("review 5 again", r["order"])
        self.assertIn("check 6", r["order"])
        self.assertEqual(run(workers=12)["most"], 8)
        limited = run(workers=2, maxRounds=1)
        self.assertEqual(limited["most"], 2)
        self.assertNotIn("review 5 again", limited["order"])
        self.assertEqual(limited["status"][4], "needs lead")
        self.assertIn("check 6", limited["order"])

    def test_clean_keeps_what_it_says(self):
        import contextlib
        import io
        from unittest import mock

        import clean

        with tempfile.TemporaryDirectory() as t, mock.patch.object(clean, "WORK", Path(t) / "work"), mock.patch.object(clean, "SPECS", Path(t) / "specs"), mock.patch.object(clean, "rebuild_trouble", lambda r: r.get("trouble")):
            d, saved = Path(t) / "work/5", Path(t) / "specs/5.json"
            outside = Path(t) / "outside"
            for folder in (d / "rounds", saved.parent, outside, Path(t) / "work/photos"):
                folder.mkdir(parents=True)
            kept = {"review.png", "views.png", "reading.json", "spec.json"}
            for name in kept | {"photo-0.png", "points.npy", "notes.py", "rounds/reading.json", "../photos/a.jpg"}:
                (d / name).write_text("{}")
            (d / "big.json").write_text(" " * (clean.SMALL + 1))
            (outside / "mine.txt").write_text("x")
            (d / "link").symlink_to(outside)
            before = sorted(d.rglob("*"))

            def run(reviewed):
                with contextlib.redirect_stdout(io.StringIO()) as out:
                    return clean.clean(5, reviewed), out.getvalue()

            for record in (None, {"spec": {}}, {"spec": {"changed": 1}, "build": {"a": 1}}, {"spec": {}, "build": {"a": 1}, "trouble": "deck"}):
                if record:
                    saved.write_text(json.dumps(record))
                with self.subTest(record=record):
                    self.assertFalse(run(True)[0])
                    self.assertEqual(sorted(d.rglob("*")), before)
            saved.write_text(json.dumps({"spec": {}, "build": {"a": 1}}))
            ok, said = run(False)
            self.assertTrue(ok)
            self.assertIn("photo-0.png", said)
            self.assertEqual(sorted(d.rglob("*")), before, "without --reviewed nothing goes")
            self.assertTrue(run(True)[0])
            self.assertEqual({f.name for f in d.iterdir()}, kept)
            self.assertTrue((outside / "mine.txt").exists() and (d / "../photos/a.jpg").exists())
            self.assertIn("already clean", run(True)[1])

    def test_practice_reading(self):
        r = json.loads((HERE / "examples/practice-18127.json").read_text())
        self.assertGreaterEqual(2 * len(r["marks"]) + len(r["edges"]), 8)
        self.assertIsInstance(r["notes"], list)

    def test_twice_respects_turn_transforms(self):
        from unittest import mock

        import apply_row
        import shorthand

        a = {"type": "window", "name": "bay L", "wall": "right", "at": 0.0, "px": ["photo-0", 0, 0, 10, 10], "turn": [0.0, 5.0, 45.0]}
        b = {"type": "window", "name": "bay R", "wall": "right", "at": 0.0, "px": ["photo-1", 0, 0, 10, 10], "turn": [0.0, -5.0, -45.0]}
        solved = {"boxes": {"bay L": [-1.5, 1.5, 4.0, 8.0], "bay R": [-1.5, 1.5, 4.0, 8.0]}}
        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            (d / "spec.json").write_text("{}")
            (d / "facts.json").write_text("{}")
            with mock.patch.object(shorthand, "expand", lambda *_: [a, b]):
                self.assertEqual(list(apply_row.twice(d, solved)), [])

    def test_corners_windows_applies_turn(self):
        import contextlib
        import io
        from unittest import mock

        import corners
        import shorthand

        w = {"type": "window", "name": "bay W", "wall": "front", "at": -2.0, "px": ["photo-0", 0, 0, 10, 10], "turn": [10.0, 5.0, 90.0]}
        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            (d / "solved.json").write_text(json.dumps({"boxes": {"bay W": [-1.0, 1.0, 4.0, 8.0]}}))
            (d / "facts.json").write_text("{}")
            with mock.patch.object(shorthand, "expand", lambda *_: [w]), contextlib.redirect_stdout(io.StringIO()) as out:
                corners.windows(d, {})
        # Rotate (-2, 1) and (-2, -1) by +90 deg -> (-1, -2) and (1, -2), plus (10, 5) -> (9, 3) and (11, 3).
        self.assertIn("[PX, PY, 9.0, 3.0, 8.0]", out.getvalue())
        self.assertIn("[PX, PY, 11.0, 3.0, 4.0]", out.getvalue())


if __name__ == "__main__":
    unittest.main()
