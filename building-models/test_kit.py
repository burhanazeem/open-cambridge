#!/usr/bin/env python3
"""Offline tests on an invented house: python building-models/test_kit.py"""

import json, sys, tempfile, unittest
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import build, check, draft, gather, made, pack, paint, shorthand, solve, survey


def house(d):
    """A 40 x 24 ft gabled house on level ground, with laser points every foot."""
    X, Y = (a.ravel() for a in np.meshgrid(np.arange(-40, 40, 1.0), np.arange(-32, 32, 1.0)))
    inside = (abs(X) < 20) & (abs(Y) < 12)
    z = np.where(inside, 30 - 0.75 * abs(Y), 0)
    np.save(d / "points.npy", np.c_[X, Y, z, np.where(inside, 6, 2), np.ones(len(X))])
    ring = [[-20, -12], [20, -12], [20, 12], [-20, 12], [-20, -12]]
    facts = dict(
        row=1,
        lot="1-1",
        address="1 Test St",
        building_id="1-1",
        footprint=[ring],
        around=dict(porches=[], stairs=[], decks=[], neighbors=[]),
        frame={},
        checked="2026-01-01",
        laser="test",
        sketches=[],
        photos=[],
        assessor=[
            dict(pid="1", exterior=[["Exterior Wall Type", "Wood Shingle"]], areas=[["BAS", "First Floor", 860.0]])
        ],
    )
    json.dump(facts, open(d / "facts.json", "w"))


class Kit(unittest.TestCase):
    def test_draft_build_and_score(self):
        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            house(d)
            survey.main(d)
            draft.main(d)
            spec = json.load(open(d / "spec.json"))
            self.assertEqual(spec["parts"][0]["material"], "wood")
            spec["parts"] += [
                dict(type="fill", name="side", wall="left", at=11.2, centers=[-8, 8], width=3, z=[5, 10]),
                dict(
                    type="steps", name="steps", wall="front", at=-19.2, z=2, span=[-2, 2], count=4, **{"from": "photo"}
                ),
            ]
            json.dump(spec, open(d / "spec.json", "w"))
            draft.main(d)
            self.assertEqual(len(json.load(open(d / "spec.json"))["parts"]), 3)
            solve.main(d)
            self.assertTrue(build.main(d).is_watertight)
            check.main(d)
            got = json.load(open(d / "check.json"))
            self.assertLess(got["model"]["median_ft"], 0.1)
            self.assertAlmostEqual(got["first_floor"]["model_sqft"], 860, delta=20)
            self.assertGreater(got["parts_by_source"]["guess"], 0)
            self.assertNotIn("owner", json.dumps(pack.record(d)).lower())
            with self.assertRaises(SystemExit):  # nobody has said who made it
                made.sign(d, None)
            ai = dict(by="model", model="some-model-1", thinking="high", date="2026-01-01")
            made.sign(d, ai)
            self.assertEqual(pack.record(d)["made_with"]["reading"], ai)
            self.assertRegex(pack.record(d)["made_with"]["kit"]["fingerprint"], "^[0-9a-f]{12}$")
            spec["notes"] = ["changed"]
            json.dump(spec, open(d / "spec.json", "w"))
            with self.assertRaises(SystemExit):  # built files are older than the spec
                made.sign(d, dict(by="person", date="2026-01-02"))
            made.built(d)
            with self.assertRaises(SystemExit):  # changed since the reading, by nobody in particular
                made.sign(d, None)
            made.sign(d, dict(by="person", date="2026-01-02"))
            got = pack.record(d)["made_with"]
            self.assertEqual((got["reading"], len(got["edits"])), (ai, 1))

    def test_camera_and_window(self):
        R = np.array([[0.6, -0.8, 0], [0, 0, -1], [0.8, 0.6, 0]])
        eye = np.array([-60.0, -40, 6])
        cam = [*cv2.Rodrigues(R)[0][:, 0], *eye, 1200]
        size = [1600, 1200]
        X = np.array(
            [[-20, -12, 21], [20, -12, 21], [-20, 0, 30], [20, 0, 30], [-20, 12, 21], [-5, 1, 36], [-20, -12, 1]], float
        )
        uv, _ = solve.project(cam, X, size)
        got, err, _ = solve.camera(np.c_[uv, X], [], 1200, size, 0)
        self.assertLess(err.max(), 1)
        self.assertLess(np.linalg.norm(got[3:6] - eye), 0.5)
        p = solve.project(cam, [[-20, 4, 9]], size)[0][0]
        np.testing.assert_allclose(solve.back(got, p, 0, -20, size)[1:], [4, 9], atol=0.1)

    def test_openings_find_the_real_wall(self):
        """A front that steps by a foot, with a drafted bay that the photo shows is an open porch."""
        body = dict(type="mass", name="A", area=[[0, -12], [30, -12], [30, 12], [-1.2, 12], [-1.2, 0], [0, 0]], top=20, material="wood")
        bay = dict(type="mass", name="bay 1", area=[-7, 0, -4, 4], top=12, material="wood")
        spec = dict(parts=[body, bay], porches={"bay 1": {"top": 10, "levels": [2]}}, openings=[{"on": "front A", "px": [[0, 0, 9, 9], [20, 0, 29, 9]]}], fill=True)
        facts = dict(around=dict(neighbors=[]))
        boxes = {"front A window 1": [5, 8, 4, 9], "front A window 2": [-8, -5, 4, 9]}
        got = {p["name"]: p for p in shorthand.expand(spec, facts, boxes)}
        self.assertAlmostEqual(got["front A window 1"]["at"], -1.2)
        self.assertAlmostEqual(got["front A window 2"]["at"], 0)
        self.assertFalse([n for n, p in got.items() if p["type"] == "fill" and "bay 1" in n])
        by_hand = dict(type="window", name="mine", wall="front", at=-4, px=["photo-0", 0, 0, 9, 9])
        kept = shorthand.expand(dict(parts=[body, by_hand]), facts, {"mine": [5, 8, 4, 9]})
        self.assertEqual([p["at"] for p in kept if p["name"] == "mine"], [-4])

    def test_window_style_and_bay_face(self):
        bay = dict(type="mass", name="bay 1", area=[[-19, 6], [-20, 6], [-20, 3], [-22.4, 2], [-22.4, -1], [-20, -2], [-20, -5], [-19, -5]], top=20)
        self.assertAlmostEqual(shorthand.face(dict(parts=[bay]), "front bay 1")[1], -22.4)
        spec = dict(parts=[bay], openings=[{"on": "front bay 1", "px": [[0, 0, 9, 9], [9, 0, 18, 9]]}], windows={"*": {"grid": [2, 1]}, "* 2": {"grid": [0, 0]}})
        got = {p["name"]: p.get("grid") for p in shorthand.expand(spec, dict(around=dict(neighbors=[]))) if p["type"] == "window"}
        self.assertEqual(got, {"front bay 1 window 1": [2, 1], "front bay 1 window 2": [0, 0]})

    def test_mapped_steps_move_to_the_door(self):
        body = dict(type="mass", name="A", area=[0, 30, -12, 12], top=20)
        steps = {"type": "steps", "name": "steps 1", "wall": "front", "at": -1, "z": 2.6, "span": [4, 8], "count": 4, "from": "guess"}
        spec = dict(parts=[body, steps], openings=[{"on": "front A", "door": [[0, 0, 9, 9]]}])
        got = shorthand.expand(spec, dict(around=dict(neighbors=[])), {"front A door 1": [3, 6, 1.8, 8.5]})
        self.assertEqual([(p["span"], p["z"]) for p in got if p["type"] == "steps"], [([2.5, 6.5], 1.8)])

    def test_guess_copies_the_nearest_window_on_its_floor(self):
        w = lambda n, at: {"type": "window", "name": n, "wall": "front", "at": at, "px": ["photo-0", 0, 0, 1, 1], "grid": [2, 1] if n == "near" else [3, 2]}
        parts = [w("near", 0), w("far", -30), w("attic", 0), {**w("picture", 0), "panes": 3}]
        boxes = {"near": [0, 2.4, 4, 9], "far": [0, 3, 4, 9], "attic": [0, 2, 20, 23], "picture": [0, 4, 4, 9]}
        self.assertEqual(shorthand.neighbor(parts, boxes, (3, 8), (4, 9)), (2.4, {"grid": [2, 1]}))
        self.assertIsNone(shorthand.neighbor(parts, boxes, (3, 8), (12, 17)))

    def test_window_on_a_bay_side_is_not_drawn_twice(self):
        bay = dict(type="mass", name="bay 1", area=[[0, -6], [-3, -3], [-3, 3], [0, 6]], top=20)
        w = lambda n: {"type": "window", "name": f"front bay 1 window {n}", "wall": "front", "at": -3, "px": ["photo-0", 0, 0, 1, 1]}
        parts = [bay, w(1), w(2)]
        boxes = {"front bay 1 window 1": [-1.5, 1.5, 4, 9], "front bay 1 window 2": [3.8, 5, 4.1, 9]}
        sides = shorthand.beside({}, parts, boxes)
        self.assertEqual(len(sides), 2)  # one on each slanted side
        self.assertEqual([p.get("hidden", False) for p in parts[1:]], [False, True])

    def test_paint_finds_a_foundation(self):
        n = np.random.default_rng(1)
        z, u = n.uniform(0, 20, 60000), n.uniform(0, 20, 60000)
        bgr = np.where((z < 3)[:, None], (156, 151, 150), (61, 58, 110)) + n.normal(0, 3, (60000, 3))
        body, some, _ = paint.bands(z, bgr, u)
        self.assertEqual([b["z"] for b in some], [[0, 3]])
        self.assertLess(paint.apart(np.array([[61, 58, 110.0]]), np.array([[int(body[i : i + 2], 16) for i in (5, 3, 1)]], float))[0], 2)

    def test_reader_flags(self):
        r, rest = made.flags(["r.json", "--model", "any-vendor/model-2", "9544", "--thinking", "8192"])
        self.assertEqual((r["model"], r["thinking"], rest), ("any-vendor/model-2", "8192", ["r.json", "9544"]))
        self.assertEqual(made.flags(["r.json", "--by-hand"])[0]["by"], "person")
        for bad in (["--model", "x"], ["--thinking", "high"], ["--by-hand", "--model", "x", "--thinking", "y"]):
            with self.assertRaises(SystemExit):
                made.flags(bad)

    def test_shared_buildings_say_how_they_were_made(self):
        for f in (Path(__file__).parent / "specs").glob("*.json"):
            self.assertEqual(made.problems(json.load(open(f))), [], f.name)

    def test_no_search_and_no_owner_fields(self):
        for path in ("/propertydatabase", "/propertydatabase/search?q=1", "/propertydatabase/20144?q=1", "/Search"):
            with self.assertRaises(SystemExit):
                gather.city(path)
        self.assertFalse([k for k in gather.KEEP if "owner" in k.lower()])


if __name__ == "__main__":
    unittest.main()
