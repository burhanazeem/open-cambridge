#!/usr/bin/env python3
"""Offline tests on an invented house: python building-models/test_kit.py"""

import hashlib, json, pickle, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch

import cv2
import numpy as np
from shapely.geometry import Polygon

sys.path.insert(0, str(Path(__file__).parent))
import apply, build, check, draft, drape, gate, gather, identity, made, model, pack, paint, shorthand, solve, survey


def house(d):
    """A 40 x 24 ft gabled house on level ground, with laser points every foot."""
    X, Y = (a.ravel() for a in np.meshgrid(np.arange(-40, 40, 1.0), np.arange(-32, 32, 1.0)))
    inside = (abs(X) < 20) & (abs(Y) < 12)
    z = np.where(inside, 30 - 0.75 * abs(Y), 0)
    np.save(d / "points.npy", np.c_[X, Y, z, np.where(inside, 6, 2), np.ones(len(X))])
    ring = [[-20, -12], [20, -12], [20, 12], [-20, 12], [-20, -12]]
    facts = dict(
        snapshot="test",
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
    def test_packed_decks_must_still_meet_the_wall(self):
        from walk import fits_decks
        # A 20 ft square roof at 25 ft. Deck rings are in tenths of a foot.
        body = (np.array([[0, 0, 25], [20, 0, 25], [20, 20, 25], [0, 20, 25]]),
                np.array([[0, 1, 2], [0, 2, 3]]))
        record = {"row": 1, "building_id": "1-1"}
        def platform(x, y=50):
            return dict(id="1-1", height=10, ring=[x, y, x+80, y, x+80, y+80, x, y+80])
        def fits(*decks):
            return fits_decks(body, record, decks)

        self.assertTrue(fits())
        self.assertTrue(fits(platform(200), platform(210)))
        self.assertFalse(fits(platform(200), platform(215)))  # gap
        self.assertFalse(fits(platform(180)))  # overlaps the building
        self.assertFalse(fits(platform(210, 195)))  # only a corner touches
        self.assertFalse(fits(dict(platform(200), height=23)))
        with self.assertRaisesRegex(ValueError, "deck identity"):
            fits(dict(platform(200), id="2-2"))

    def test_upper_floor_on_porch_posts_reaches_the_ground_in_walk(self):
        import walk
        frame = dict(origin=walk.ORIGIN.tolist(), x_axis_deg=0)
        main = dict(type="mass", name="main", area=[0, 20, 0, 20], top=25)
        upper = dict(type="mass", name="over the porch", area=[-5, 0, 0, 20], base=12, top=25)
        posts = dict(type="column", name="posts", at=[[-4.5, 1], [-4.5, 19]], z=[3, 12], d=0.5)

        def floor(*parts):  # the lowest point of the packed walls in front of the main house
            v = walk.model(dict(spec=dict(parts=[main, *parts]), frame=frame), [])[0][0]
            return v[v[:, 0] < -1][:, 2].min()

        self.assertAlmostEqual(floor(upper, posts), 0, places=3)
        self.assertAlmostEqual(floor(upper), 12, places=3)  # a bay or overhang without posts stays up
        self.assertAlmostEqual(floor(upper, posts | {"z": [3, 9]}), 12, places=3)  # posts stop short
        self.assertAlmostEqual(floor(upper, posts | {"at": [[-9, 1], [-4.5, 19]]}), 12, places=3)  # one stands elsewhere

    def test_walls_on_a_foundation_reach_the_ground_in_walk(self):
        from walk import grounded
        flat = lambda name, z, **k: dict(type="mass", name=name, area=[0, 20, 0, 20], top=z, **k)
        house, attic = flat("house", 24, base=3.6), flat("attic", 34, base=24)
        out = {p["name"]: p for p in grounded([house, flat("house foundation", 3.65), attic])}
        self.assertEqual(set(out), {"house", "attic"})
        self.assertNotIn("base", out["house"])
        self.assertEqual(out["attic"]["base"], 24)
        self.assertEqual(house["base"], 3.6)
        # Without a modeled foundation, a raised part keeps its height.
        self.assertEqual(grounded([house, attic]), [house, attic])

    def test_walk_keeps_each_wall_finish(self):
        import walk
        frame = dict(origin=walk.ORIGIN.tolist(), x_axis_deg=0)
        flat = lambda name, x0, x1, z, **k: dict(type="mass", name=name, area=[x0, x1, 0, 20], top=z, **k)
        dormer = lambda **k: dict(type="dormer", name="dormer", wall="right", at=0, center=30, width=6, depth=8, z0=20, eave=26, peak=28, **k)
        house, wing = flat("house", 0, 20, 25, material="metal"), flat("wing", 19, 40, 22, material="shingle")
        colors = dict(metal="#6aa5a0", shingle="#a3a699")

        def packed(*parts, **more):
            (v, t), _, look, finishes = walk.model(dict(spec=dict(parts=parts, colors=colors | more), frame=frame), [])
            areas = walk.wall_areas(v, t, [0, *(f[2] for f in finishes)])
            return v, t, look, finishes, areas

        v, t, look, finishes, areas = packed(house, wing)
        self.assertEqual(look[:2], ["metal", "#6aa5a0"])
        self.assertEqual([f[:2] for f in finishes], [["shingle", "#a3a699"]])
        # Three outside walls each. The taller house also shows above the wing.
        np.testing.assert_allclose(areas, [20 * 25 * 3 + 20 * 3, 20 * 22 * 3], rtol=1e-4)
        mine = v[t[finishes[0][2]:]]
        self.assertGreaterEqual(mine[:, :, 0].min(), 20 - .01)  # no shingle on the house, even where they overlap

        # One finish keeps the plain surface: same corners, same triangle order, nothing added.
        parts = [house, flat("wing", 19, 40, 22, material="metal")]
        v, t, _, finishes, _ = packed(*parts)
        plain = walk.mesh([walk.solid(p) for p in parts], frame)
        self.assertEqual((v.tobytes(), t.tobytes(), finishes), (plain[0].tobytes(), plain[1].tobytes(), []))

        # A foundation, a small part and trim add no finish. They join the walls they are built into.
        foundation = flat("house foundation", 0, 20, 2, material="stone")
        frame_part = dict(type="mass", name="window frame", area=[39.5, 40.3, 5, 8], base=8, top=11, material="concrete")
        v, t, _, finishes, _ = packed(foundation, house, wing, frame_part, dormer(material="trim"))
        self.assertEqual([f[0] for f in finishes], ["shingle"])
        corners = v[t[finishes[0][2]:]]
        self.assertAlmostEqual(corners[:, :, 0].max(), 40.3, places=3)
        self.assertAlmostEqual(corners[:, :, 2].max(), 28, places=3)
        self.assertEqual(packed(foundation, house, frame_part)[3], [])

        # A dormer with a wall material of its own keeps it. A bare color name keeps the main material.
        self.assertEqual([f[0] for f in packed(house, wing, dormer(material="wood"))[3]], ["shingle", "wood"])
        self.assertEqual([f[:2] for f in packed(house, wing | {"material": "red"}, red="#8e2f38")[3]], [["metal", "#8e2f38"]])

    def test_walk_keeps_steep_roofs_and_painted_parts(self):
        import walk
        frame = dict(origin=walk.ORIGIN.tolist(), x_axis_deg=0)
        area = [0, 30, 0, 20]
        sides = {"planes": [[8, 0, 20], [-8, 0, 260], [0, 8, 20], [0, -8, 180], [0, 0, 30]]}  # 20 to 30 ft high

        def packed(*parts, **spec):
            (v, t), _, look, more = walk.model(dict(spec=dict(parts=parts, **spec), frame=frame), [])
            starts = [f[2] for f in more] + [len(t)]
            return v, t, look, more, [v[t[a:b]] for a, b in zip([0] + starts, starts)]

        def lean(corners):
            n = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
            return abs(n[:, 2]) / np.linalg.norm(n, axis=1)

        house = dict(type="mass", name="house", area=area, top=sides, material="brick", roof="slate")
        _, _, look, more, (walls, roof) = packed(house)
        self.assertEqual((look[0], [f[:2] for f in more]), ("brick", [["roof", build.COLORS["slate"]]]))
        self.assertGreater(roof[:, :, 2].min(), 20 - .02)  # the brick below stays wall
        self.assertTrue(((lean(roof) > .1) & (lean(roof) < .13)).all())
        self.assertTrue(((lean(walls) < .001) | (lean(walls) > .99)).all())
        # A mansard modeled as its own part, over walls with another finish on one side.
        lower = dict(type="mass", name="lower", area=area, top=20, material="brick")
        wing = dict(type="mass", name="wing", area=[29, 45, 0, 20], top=18, material="wood", roof="roof")
        top = dict(type="mass", name="mansard", area=area, base=19.9, top=sides, material="slate", roof="slate")
        self.assertEqual([f[0] for f in packed(lower, wing, top)[3]], ["wood", "roof"])
        # An upright gable end, a dormer front, and a sloped wall with no roof on it are still wall.
        gable = dict(type="mass", name="gable", area=area, top=dict(gable="x", at=10, z=30, slope=1), material="brick", roof="roof")
        dormer = dict(type="dormer", name="dormer", wall="right", at=0, center=15, width=5, depth=6, z0=20, eave=26, peak=28, material="trim")
        self.assertEqual(packed(gable, dormer)[3], [])
        self.assertEqual(packed({k: q for k, q in house.items() if k != "roof"})[3], [])
        front = packed(house, dormer)[4][0]
        self.assertTrue(((abs(front[:, :, 1]) < .01).all(1) & (front[:, :, 2].max(1) > 25)).any())

        # Paint over a whole part is its color. A band, or one side, is left out.
        side = dict(type="mass", name="B", area=[29, 45, 0, 20], top=12, material="brick", roof="roof")
        paint = lambda **k: packed(gable, side, paint=[dict(on="B", color="#c07a45") | k])[3]
        self.assertEqual([f[:2] for f in paint(z=[-5, 14])], [["brick", "#c07a45"]])
        self.assertEqual((paint(z=[-5, 6]), paint(z=[-5, 14], wall="front")), ([], []))

    def test_porch_door_support(self):
        # Actual blocks made by shorthand, including a clipped floor and a railed top.
        spec = dict(parts=[dict(name="house", type="mass", area=[0, 25, -10, 10], top=32)],
                    porches={"porch": dict(area=[-5, .5, -6, 4], levels=[2, 12], top=22, deck=True)})
        parts = {p["name"]: p for p in shorthand.expand(spec, {})}
        door = dict(wall="front", at=0)
        def landing(z, left=-3, right=0):
            return gate.landing(spec, parts, door, (left, right, z, z + 6.75))
        self.assertEqual(landing(12.1), "porch floor 2")
        self.assertEqual(landing(22.45), "porch roof")
        self.assertIsNone(landing(12.9))  # elevated above the actual deck
        self.assertIsNone(landing(11.2))  # under a deck
        self.assertIsNone(landing(12, 2, 5))  # threshold crosses the end of the platform
        self.assertIsNone(landing(12, 6, 9))  # laterally displaced
        self.assertIsNone(landing(12, 1, 1))
        self.assertIsNone(landing(2))  # a ground-floor slab cannot hide a wrong camera
        self.assertIsNone(landing(float("nan")))
        door["wall"] = "back"
        self.assertIsNone(landing(12))  # the platform is on the wrong side
        door["wall"] = "front"
        door["at"] = 1.5
        self.assertIsNone(landing(12))  # gap from facade
        door["at"] = 0
        spec["porches"]["porch"]["deck"] = False
        self.assertIsNone(landing(22))  # an ordinary roof is not a landing
        del spec["porches"]["porch"]
        self.assertIsNone(landing(12))  # a similarly named block is insufficient

    def test_side_door_and_narrow_platform(self):
        spec = dict(parts=[], porches={"balcony": dict(area=[3, 11, 7, 10], levels=[11], raised=True, top=20)})
        parts = {p["name"]: p for p in shorthand.expand(spec, {})}
        door = dict(wall="left", at=7)
        box = [5, 8, 11, 18]
        self.assertEqual(gate.landing(spec, parts, door, box), "balcony floor 1")
        parts["balcony floor 1"]["area"] = [3, 11, 7, 7.4]
        self.assertIsNone(gate.landing(spec, parts, door, box))
        parts["balcony floor 1"]["area"] = [3, 11, 7, 10]
        parts["balcony floor 1"]["z"] = [10, 10.1]
        self.assertIsNone(gate.landing(spec, parts, door, box))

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

    def test_oblique_photo_reads_and_checks_the_same_window_plane(self):
        import panes
        # A plane at local x = -1, rotated into the building and then translated.
        R = np.array([[0.6, -0.8, 0], [0, 0, -1], [0.8, 0.6, 0]])
        cam = np.r_[cv2.Rodrigues(R)[0].ravel(), -60., -40., 6., 1200.]
        size = [1600, 1200]
        turn = [12., -18., 71.]
        t = np.radians(turn[2])
        rot = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
        xyz = np.array([[-1., 3, 13], [-1, 7, 13], [-1, 7, 8], [-1, 3, 8]])
        xyz[:, :2] = xyz[:, :2] @ rot.T + turn[:2]
        uv = solve.project(cam, xyz, size)[0]
        if uv[0, 0] > uv[1, 0]:
            uv = uv[[1, 0, 3, 2]]
        win = dict(type="window", name="light", wall="front", at=-1, turn=turn, measure_turn=True,
                   px=["photo-0", *uv[0], *uv[2]])
        with tempfile.TemporaryDirectory() as folder:
            d = Path(folder)
            spec = dict(parts=[win], photos={"photo-0": dict(marks=[[0, 0, 0, 0, 0]] * 4)})
            (d / "spec.json").write_text(json.dumps(spec))
            (d / "facts.json").write_text(json.dumps(dict(photos=[dict(file="photo-0.png", size=size)])))
            (d / "survey.json").write_text(json.dumps(dict(ground={"street": 0})))
            with patch.object(solve, "camera", return_value=(cam.copy(), np.zeros(4), 0)):
                solve.main(d)
            sol = json.loads((d / "solved.json").read_text())
            box = sol["boxes"]["light"]
            self.assertEqual(box, [3., 7., 8., 13.])
            np.testing.assert_allclose(panes.corners(win, box, sol["cameras"]["photo-0"]), uv, atol=1e-6)
            np.testing.assert_array_equal(sol["cameras"]["photo-0"]["cam"], cam)
        self.assertIs(solve.wall_camera(cam, dict(win, measure_turn=False)), cam)
        with self.assertRaises(ValueError):
            solve.wall_camera(cam, dict(win, type="door"))

    def test_round_light_leaves_the_corners_of_the_wall_intact(self):
        for wall in build.SIDE:
            b = build.Building.__new__(build.Building)
            b.holes, b.out = [], []
            p = dict(type="window", name="light", wall=wall, at=4, style="round", box=[-2, 2, 9, 13],
                     turn=[8, 13, 35], **{"from": "photo"})
            b.window(p)
            self.assertEqual([m for _, m, _, _ in b.out], ["trim", "frame", "glass"])
            hole = b.holes[0][1]
            self.assertAlmostEqual(hole.volume(), np.pi * 1.64**2 * .95, delta=.05)
            def probe(u, z):
                q = b.on(wall, 4, u - .05, u + .05, -.05, .05, z - .05, z + .05)
                return q.rotate([0, 0, 35]).translate([8, 13, 0])
            self.assertGreater((hole ^ probe(0, 11)).volume(), .0009)
            self.assertTrue((hole ^ probe(1.45, 12.45)).is_empty())
            for _, _, _, solid in b.out:
                self.assertGreater(solid.volume(), 0)
            with self.assertRaises(ValueError):
                b.window(dict(p, box=[-0.4, 0.4, 10, 12]))

    def test_arched_window_keeps_a_square_sill_and_a_curved_head(self):
        for wall in build.SIDE:
            b = build.Building.__new__(build.Building)
            b.holes, b.out = [], []
            p = dict(type="window", name="loft", wall=wall, at=4, style="arched",
                     box=[-1.3, 1.3, 21, 28.3], **{"from": "photo"})
            b.window(p)
            self.assertEqual([m for _, m, _, _ in b.out], ["trim", "frame", "glass"])
            hole, frame = b.holes[0][1], b.out[1][3]
            self.assertAlmostEqual(hole.volume(), (1.88 * 5.64 + np.pi * .94**2 / 2) * .95, delta=.01)

            def probe(u, z):
                return b.on(wall, 4, u - .025, u + .025, -.22, -.13, z - .025, z + .025)

            self.assertFalse((hole ^ probe(.85, 21.44)).is_empty())
            self.assertFalse((hole ^ probe(0, 27.87)).is_empty())
            self.assertTrue((hole ^ probe(.8, 27.8)).is_empty())
            for z in (24.18, 27):
                self.assertFalse((frame ^ probe(0, z)).is_empty())
                self.assertTrue((frame ^ probe(0, z + .35)).is_empty())
            for box in ([-.5, .5, 15, 20], [-2, 2, 12, 15]):
                with self.assertRaises(ValueError):
                    b.window(dict(p, box=box))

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

    def test_door_glass_does_not_share_a_plane_with_the_door(self):
        """Two faces in one plane flicker. The pane belongs between the recessed face and the front of the door."""
        for wall, (ax, sg) in build.SIDE.items():
            with self.subTest(wall=wall):
                b = build.Building.__new__(build.Building)
                b.out, b.holes, b.boxes = [], [], {}
                b.door({"name": "door", "wall": wall, "at": 0, "box": [0, 3, 0, 7], "from": "guess"})
                depths = {}
                for name, _, _, m in b.out:
                    t = build.as_mesh(m)
                    out = t.face_normals[:, ax] * sg > 0.99
                    depths[name] = set(np.round(t.triangles[out][:, 0, ax] * sg, 4).tolist())
                recess, front = sorted(depths["door"])
                (glass,) = depths["door glass"]
                self.assertGreater(glass, recess + 0.01)
                self.assertLess(glass, front - 0.01)

    def test_walk_packs_the_exposed_face_of_recessed_court_glass(self):
        import walk_details
        spec = dict(parts=[
            dict(name="end", type="door", wall="right"),
            dict(name="pair", type="windows", wall="front", centers=[5, 9]),
            dict(name="bay", type="window", wall="left", turn=[0, 0, -90]),
            dict(name="light", type="block", material="glass"),
        ])
        normals = walk_details.opening_normals(spec, dict(x_axis_deg=90))
        self.assertEqual(set(normals), {"end glass", "pair 1 glass", "pair 2 glass", "bay glass"})
        for name, expected in [("end glass", [1, 0]), ("pair 2 glass", [0, -1]), ("bay glass", [0, 1])]:
            np.testing.assert_allclose(normals[name], expected, atol=1e-12)
        # The outside lies at x=-3, nearer the origin than the back of the pane.
        face = np.array([[-3, 1, 4], [-3, 1, 8], [-3, 6, 8], [-3, 6, 4]], float)
        v = np.vstack((face, face - [.2, 0, 0]))
        f = np.array([[0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6]])
        for faces in (f, f[::-1]):
            pane = walk_details.pane(v, faces, np.zeros(2), normals["end glass"])
            np.testing.assert_allclose(pane, [-3, 3.5, 4, 1, 0, 5, 4])

    def test_walk_packs_a_model_with_or_without_glass(self):
        import walk_details
        square = np.array([[0, 0, 0], [10, 0, 0], [10, 0, 9], [0, 0, 9]], float)
        faces = [[0, 1, 2], [0, 2, 3]]
        wall = ("wall", "wood", None, square, faces)
        glass = ("window glass", "glass", None, square * [.3, 1, .5] + [2, -.1, 3], faces)
        leaning = ("skylight glass", "glass", None, square * [.3, 1, .5] + [[2, 0, 9], [2, 0, 9], [2, 3, 9], [2, 3, 9]], faces)
        spec = dict(parts=[])
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for d in ("specs", "work/1", "walk/house-models"):
                (root / d).mkdir(parents=True)
            frame = dict(origin=(walk_details.ORIGIN + [500, 500]).tolist(), x_axis_deg=0)
            (root / "specs/1.json").write_text(json.dumps(dict(building_id="1-1", spec=spec, frame=frame)))
            (root / "work/1/made.json").write_text(json.dumps(dict(spec=made.digest(json.dumps(spec, sort_keys=True).encode()))))
            look = ["1-1", "wood", build.COLORS["wood"]]
            (root / "walk/house-models/index.json").write_text(json.dumps(dict(rows={"1": look})))

            plaster = "#eadcb9"

            def packed(*parts):
                (root / "work/1/parts.pkl").write_bytes(pickle.dumps(dict(colors={"stucco": plaster}, parts=parts)))
                with patch.multiple(walk_details, HERE=root, ROOT=root):
                    data, entry = walk_details.pack(1)
                corners = 12 * sum(g[2] for g in entry["groups"])
                self.assertEqual(len(data), entry["bytes"])
                self.assertEqual(len(data), -(-entry["vertices"] * 6 // 4) * 4 + corners + 28 * entry["panes"])
                return data, entry

            blank, none = packed(wall)
            data, one = packed(wall, glass)
            self.assertEqual((none["panes"], one["panes"]), (0, 1))
            self.assertEqual(none["groups"], [["wall", build.COLORS["wood"], 2]])
            self.assertEqual((blank, none["groups"]), (data[:-28], one["groups"]))
            self.assertNotIn("siding", one)
            # A larger stucco base can carry the same clapboards as the
            # next house. Only the explicitly retained boards get courses.
            base = ("base", "stucco", None, square, faces)
            lower = ["1-1", "stucco", plaster, "", "", "", 1, .09]
            index = root / "walk/house-models/index.json"
            index.write_text(json.dumps(dict(rows={"1": lower})))
            self.assertNotIn("siding", packed(base, wall)[1])
            lower.append([["wood", build.COLORS["wood"], 2]])
            index.write_text(json.dumps(dict(rows={"1": lower})))
            upper = packed(base, wall)[1]
            self.assertEqual(upper["siding"], build.COLORS["wood"])
            self.assertEqual(upper["groups"], [["paint", plaster, 2], ["wall", build.COLORS["wood"], 2]])
            index.write_text(json.dumps(dict(rows={"1": look})))
            # Leaning glass is kept as triangles, not as an upright pane.
            _, sloped = packed(wall, leaning)
            self.assertEqual((sloped["panes"], sum(g[2] for g in sloped["groups"])), (0, 4))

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

    def test_wall_hits_inside_the_outline_are_not_scored_as_roof(self):
        """16 Marney St: the outline sat a foot outside the walls, and wall hits outnumbered the roof."""
        roof = [(x, y, 30, 6, 1) for x in range(-12, 13, 2) for y in range(-8, 9, 2)]
        wall = [(x / 4, y, 6 + (x % 23), 6, 1) for x in range(-48, 49) for y in (-9, 9)]
        q, inset = check.roof_returns(np.array(roof + wall, float), Polygon([(-15, -10), (15, -10), (15, 10), (-15, 10)]))
        self.assertEqual((inset, set(q[:, 2])), (2.5, {30.0}))
        # A narrow building keeps the old edge instead of losing its sample.
        strip = np.array([(x / 4, 0, 12, 6, 1) for x in range(-40, 41)], float)
        q, inset = check.roof_returns(strip, Polygon([(-15, -2), (15, -2), (15, 2), (-15, 2)]))
        self.assertEqual((inset, len(q)), (.75, 81))

    def test_roof_score_requires_usable_returns_and_gate_checks_coverage(self):
        for z in ([], [-np.inf], [np.nan, -np.inf]):
            with self.assertRaisesRegex(ValueError, "No finite"):
                check.score(np.array(z), np.ones(len(z)))
        scores = check.score(np.array([1.0] + [-np.inf] * 9), np.ones(10))
        self.assertEqual(scores["median_ft"], 0.0)
        self.assertTrue(gate.roof_issues(scores))
        self.assertTrue(gate.roof_issues(None))
        self.assertTrue(gate.roof_issues(dict(scores, covered=1, median_ft=np.nan)))
        self.assertFalse(gate.roof_issues(dict(scores, covered=.95)))

    def test_gate_reads_each_opening_on_its_own_photo(self):
        with tempfile.TemporaryDirectory() as t, patch.object(gate, "outline", return_value=.8):
            d = Path(t)
            house(d)
            blank = np.zeros((320, 640, 3), np.uint8)
            parts, boxes, cameras = [], {}, {}
            for name, starts in (("front", [40, 230]), ("side", [440])):
                image = blank.copy()
                cameras[name] = dict(median_px=4 if name == "front" else 2)
                for x in starts:
                    key = name + str(x)
                    cv2.rectangle(image, (x, 80), (x + 100, 240), (255, 255, 255), -1)
                    parts.append(dict(name=key, type="window", wall="front", at=-20,
                                      px=[name, x, 80, x + 100, 240]))
                    boxes[key] = [-2, 2, 4, 9]
                cv2.imwrite(str(d / f"{name}.png"), image)
            (d / "spec.json").write_text(json.dumps(dict(parts=parts)))
            (d / "check.json").write_text(json.dumps(dict(model=dict(returns=400, covered=1, median_ft=.1))))

            def result():
                (d / "solved.json").write_text(json.dumps(dict(cameras=cameras, boxes=boxes)))
                gate.main(d)
                return json.loads((d / "gate.json").read_text())

            read = result()
            self.assertTrue(read["pass"], read["why"])
            self.assertEqual(read["openings"], 3)
            self.assertEqual(read["corner_px"], 10)
            self.assertEqual([v["openings"] for v in read["photos"].values()], [2, 1])
            self.assertGreater(read["boxes"], .9)
            cameras = dict(reversed(list(cameras.items())))
            self.assertEqual(result(), read)

            # A third photo with only corner controls has no box score. A
            # building-level defect must still be reported exactly once.
            cv2.imwrite(str(d / "roof.png"), blank)
            cameras["roof"] = dict(median_px=5)
            self.assertTrue(result()["pass"])
            (d / "windows.json").write_text(json.dumps(dict(windows={name: dict(buried=True) for name in ["front40", "front230"]})))
            buried = result()
            self.assertIsNone(buried["photos"]["roof"]["boxes"])
            self.assertEqual(buried["boxes"], read["boxes"])
            self.assertEqual(buried["why"], ["2 windows buried in a wall"])
            (d / "windows.json").unlink()
            del cameras["roof"]

            cv2.imwrite(str(d / "side.png"), blank)
            bad = result()
            self.assertEqual(bad["boxes"], 0)
            self.assertEqual(bad["photos"]["front"], read["photos"]["front"])
            self.assertEqual(bad["why"], ["window boxes do not sit on edges in side"])
            del cameras["side"], boxes["side440"]
            missing = result()
            self.assertIn("no camera for openings in side", missing["why"])
            self.assertIn("almost no openings read", missing["why"])
            self.assertEqual(missing["off_the_wall"], ["side440"])

            # Keep the original single-photo escalation for sparse readings.
            (d / "spec.json").write_text(json.dumps(dict(parts=parts[:2])))
            cv2.imwrite(str(d / "front.png"), blank)
            sparse = result()
            self.assertNotIn("photos", sparse)
            self.assertEqual(sparse["why"], ["almost no openings read"])

    def test_drape_keeps_every_pixel_at_different_photo_aspects(self):
        widths = [96, 90, 90, 90, 97, 90, 90, 90]
        cells = [np.full((72, w, 3), i, np.uint8) for i, w in enumerate(widths)]
        sheet = drape.sheet(cells)
        self.assertEqual(sheet.shape, (288, 194, 3))
        for i, cell in enumerate(cells):
            x, y = 97 * (i % 2), 72 * (i // 2)
            np.testing.assert_array_equal(sheet[y:y+72, x:x+widths[i]], cell)
            self.assertTrue(np.all(sheet[y:y+72, x+widths[i]:x+97] == 255))

    def test_local_assessor_files_never_trigger_a_property_request(self):
        with tempfile.TemporaryDirectory() as t, patch.object(gather, "city") as request:
            root = Path(t)
            path = "/Assess/PropertyDatabase/Photos/0010/front%20view.jpg"
            (root / "111.html").write_text(
                '<h1>Building Information</h1><table><tr><td>Owner</td><td>Private</td></tr>'
                '<tr><td>Style</td><td>Gable</td></tr><tr><td>BAS</td><td>First Floor</td>'
                '<td>1,300</td><td></td></tr></table><a href="' + path + '">Photo</a>')
            photo = root / "Photos/0010/front view.jpg"
            photo.parent.mkdir(parents=True)
            photo.write_bytes(b"local")
            rec, photos, _ = gather.page("111", root)
            self.assertEqual(rec["exterior"], [["Style", "Gable"]])
            self.assertEqual(rec["areas"], [["BAS", "First Floor", 1300]])
            self.assertEqual(gather.property_file(photos[0], root), (b"local", None))
            with self.assertRaises(SystemExit):
                gather.page("222", root)
            request.assert_not_called()

    def test_collection_photo_must_match_its_checksum(self):
        with tempfile.TemporaryDirectory() as t, patch.object(gather, "city") as request:
            root = Path(t)
            (root / "prop-images").mkdir()
            (root / "prop-images/5995.jpg").write_bytes(b"local")
            photo = dict(url="https://housing.crschmidt.net/prop-images/5995.jpg", sha256=hashlib.sha256(b"local").hexdigest())
            self.assertEqual(gather.collection_file(photo, root), (b"local", None))
            for bad in (dict(photo, sha256="0a" * 32), dict(photo, sha256=None),
                        dict(photo, url="https://housing.crschmidt.net/prop-images/1.jpg"),
                        dict(photo, url="https://example.com/prop-images/5995.jpg")):
                with self.subTest(bad=bad), self.assertRaises(SystemExit):
                    gather.collection_file(bad, root)
            request.assert_not_called()

    def test_property_id_and_address_must_match_one_building(self):
        repo = Path(__file__).resolve().parents[1]
        self.assertEqual(gather.find_row(repo, "55 Fayerweather St")[:2], ("9544", "236-143"))
        with self.assertRaisesRegex(SystemExit, "No exact address"):
            gather.find_row(repo, "55 Fayerweather")
        with patch.object(gather, "fetch", return_value='[{"gisid":"236-143"}]'):
            self.assertEqual(gather.find_row(repo, "20144")[:2], ("9544", "236-143"))
        with patch.object(gather, "fetch", return_value='[{"gisid":"98-7"}]'):
            with self.assertRaisesRegex(SystemExit, "specific building"):
                gather.find_row(repo, "123")

    def test_apply_never_replaces_untracked_edits_or_a_failed_reading(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            house(d)
            f, spec = d / "facts.json", d / "spec.json"
            facts = json.loads(f.read_text())
            facts["photos"] = [dict(file="photo-0.png", size=[900, 600])]
            f.write_text(json.dumps(facts))
            draft.main(d)
            who = dict(by="person", date="2026-12-27")
            apply.apply_reading(d, dict(material="brick"), who)
            first = json.loads(spec.read_text())
            apply.apply_reading(d, dict(material="stone"), who)
            self.assertEqual(json.loads(next((d / "readings").glob("*.json")).read_text())["spec"], first)
            before = spec.read_bytes()
            with self.assertRaisesRegex(SystemExit, "missing"):
                apply.apply_reading(d, dict(photo="absent"), who)
            self.assertEqual(spec.read_bytes(), before)
            hand = dict(first, notes=["Keep my changes"])
            spec.write_text(json.dumps(hand))
            with self.assertRaisesRegex(SystemExit, "local edits"):
                apply.apply_reading(d, dict(material="brick"), who)
            self.assertEqual(json.loads(spec.read_text()), hand)

    def test_rebuild_refuses_changed_footprint_before_requesting_any_data(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(model, "step") as step:
            f = Path(tmp) / "rebuild.json"
            f.write_text(json.dumps(dict(snapshot="stale", row=9544)))
            with self.assertRaisesRegex(ValueError, "snapshot"):
                model.main(["rebuild", str(f)])
            step.assert_not_called()

    def test_photo_free_package_never_reuses_a_photo_folder(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(pack, "record", return_value={}):
            d = Path(tmp)
            (d / "parts.pkl").touch()
            (d / "compare.png").write_bytes(b"private")
            with patch.object(pack.pickle, "load", return_value={}), self.assertRaisesRegex(SystemExit, "photo"):
                pack.main(d, to=d)
            self.assertEqual((d / "compare.png").read_bytes(), b"private")

    def test_no_search_and_no_owner_fields(self):
        for path in ("/propertydatabase", "/propertydatabase/search?q=1", "/propertydatabase/20144?q=1", "/Search"):
            with self.assertRaises(SystemExit):
                gather.city(path)
        self.assertFalse([k for k in gather.KEEP if "owner" in k.lower()])

    def test_build_extensions(self):
        with self.assertRaises(SystemExit):
            build.tints({"wood on A": "#112233"})
        self.assertEqual(build.tints({"door on front*": "#112233"}), [("door on front*", "door", "front*")])
        narrow = build.fitted_window({"name": "w", "trim": "casing"}, [0, 0.9, 0, 2.0])
        self.assertEqual(narrow["trim"], "none")
        with self.assertRaises(SystemExit):
            build.fitted_window({"name": "w", "trim": "none"}, [0, 0.2, 0, 2.0])
        low_glass = build.fitted_door({"name": "d", "glass_from": 0.99}, [0, 3.0, 0, 6.0])
        self.assertLessEqual(low_glass["glass_from"], 0.9)
        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            house(d)
            survey.main(d)
            draft.main(d)
            spec = json.load(open(d / "spec.json"))
            spec["colors"] = {"door on front door": "#7a2b22", "trim on front*": "#eeeeee"}
            spec["parts"] += [
                dict(type="door", name="front door", wall="front", at=0, box=[-1.5, 1.5, 0, 7], turn=[-20, 0, 15], **{"from": "photo"}),
                dict(type="fence", name="front fence", style="picket", line=[[-24, -6], [-24, 6]], h=3.0, **{"from": "photo"}),
                dict(type="fence", name="yard wall", style="wall", line=[[-24, 6], [-24, 12]], h=2.5, cap=dict(h=0.3, out=0.1), **{"from": "photo"}),
            ]
            json.dump(spec, open(d / "spec.json", "w"))
            solve.main(d)
            build.main(d)
            built = pickle.load(open(d / "parts.pkl", "rb"))
            mats = {n: m for n, m, *_ in built["parts"]}
            self.assertEqual(mats["front door"], "door on front door")
            self.assertIn("front fence", mats)
            self.assertIn("yard wall cap", mats)

    def test_radial_distortion_and_align_config(self):
        import render

        self.assertTrue(solve.AlignConfig.from_mode("all").enabled)
        self.assertFalse(solve.AlignConfig.from_mode("baseline").enabled)
        with self.assertRaises(ValueError):
            solve.AlignConfig.from_mode("not-a-mode")

        R = np.array([[0.6, -0.8, 0], [0, 0, -1], [0.8, 0.6, 0]])
        eye = np.array([-60.0, -40.0, 6.0])
        size = (1600, 1200)
        cam_k1 = [*cv2.Rodrigues(R)[0][:, 0], *eye, 1200.0, -0.08]
        X = np.array([[-20.0, 4.0, 9.0], [-20.0, -8.0, 18.0], [-20.0, 10.0, 22.0]])
        uv, z = solve.project(cam_k1, X, size)
        uv_r, z_r = render.project(cam_k1, X, size)
        np.testing.assert_array_equal(uv, uv_r)
        np.testing.assert_array_equal(z, z_r)
        for pt, px in zip(X, uv):
            got = solve.back(cam_k1, px, 0, -20.0, size)
            np.testing.assert_allclose(got[1:], pt[1:], atol=1e-3)

        # Extreme corners under strong barrel distortion must clamp without NaN/inf.
        cam_strong = [*cam_k1[:7], -0.12]
        U, V = np.meshgrid(np.array([0.0, 1599.0]), np.array([0.0, 1199.0]))
        xn, yn = solve.undistort_xy(cam_strong, U, V, size)
        self.assertTrue(np.isfinite(xn).all() and np.isfinite(yn).all())
        r_peak = np.sqrt(-1.0 / (3.0 * -0.12))
        self.assertTrue((np.hypot(xn, yn) <= r_peak).all())

        # Rasterizing a box with k1 != 0 via look.raster delegates cleanly without crashing.
        import trimesh
        m = trimesh.creation.box((10, 10, 10))
        P = [("box", "wall", "photo", np.array(m.vertices), np.array(m.faces))]
        im = render.raster(P, build.COLORS, dict(cam=cam_k1, size=size), None, (160, 120))
        self.assertEqual(im.shape, (120, 160, 3))

    def test_preserve_measured_boxes_outside_the_straight_wall_frame(self):
        parts = [dict(type="window", name="gable", px=["front", 2, 2, 8, 9], turn=[0, 0, 80], measure_turn=True),
                 dict(type="window", name="light", px=["front", 1, 2, 5, 6], style="round"),
                 dict(type="window", name="loft", px=["front", 2, 3, 5, 10], style="arched")]
        boxes = {"gable": [1, 3, 2, 5], "light": [2, 4, 6, 8], "loft": [3, 5, 8, 14]}
        fitted, pixels, stats = solve.snap_opening_boxes(parts, boxes, {}, {}, {})
        self.assertEqual(fitted, boxes)
        self.assertEqual(pixels, {})
        self.assertEqual(stats["total"], 0)
        cam = {"cam": [0, 0, 0, -10, 0, 5, 800], "size": [600, 800]}
        with patch("panes.corners", side_effect=AssertionError("requires straight edges")):
            self.assertIsNone(gate._true_sides_score(None, cam, "front", parts, boxes))

    def test_gate_scores_snapped_px(self):
        with tempfile.TemporaryDirectory() as t, patch.object(gate, "outline", return_value=0.8):
            d = Path(t)
            house(d)
            img = np.zeros((320, 640, 3), np.uint8)
            for x in (60, 260, 460):
                cv2.rectangle(img, (x, 80), (x + 100, 240), (255, 255, 255), -1)
            cv2.imwrite(str(d / "photo-0.png"), img)
            parts = [dict(name=f"w{i}", type="window", wall="front", at=-20, px=["photo-0", x - 20, 80, x + 80, 240]) for i, x in enumerate((60, 260, 460))]
            boxes = {f"w{i}": [-2, 2, 4, 9] for i in range(3)}
            snapped = {f"w{i}": [x, 80, x + 100, 240] for i, x in enumerate((60, 260, 460))}
            (d / "spec.json").write_text(json.dumps(dict(parts=parts)))
            (d / "check.json").write_text(json.dumps(dict(model=dict(returns=400, covered=1, median_ft=0.1))))
            (d / "solved.json").write_text(json.dumps(dict(cameras={"photo-0": dict(median_px=4)}, boxes=boxes)))
            gate.main(d)
            self.assertFalse(json.loads((d / "gate.json").read_text())["pass"])
            (d / "solved.json").write_text(json.dumps(dict(cameras={"photo-0": dict(median_px=4)}, boxes=boxes, snapped_px=snapped)))
            gate.main(d)
            self.assertTrue(json.loads((d / "gate.json").read_text())["pass"])


if __name__ == "__main__":
    unittest.main()
