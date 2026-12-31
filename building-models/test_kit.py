#!/usr/bin/env python3
"""Offline tests on an invented house: python building-models/test_kit.py"""

import contextlib, hashlib, io, json, pickle, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch

import cv2
import numpy as np
from shapely.geometry import Polygon

sys.path.insert(0, str(Path(__file__).parent))
import apply, build, check, draft, drape, gate, gather, identity, look, made, model, pack, paint, shorthand, solve, survey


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
    def test_screened_panes_in_both_walk_layouts(self):
        from close_review import screened_panes
        from walk_details import SCALE, align, deltas

        # The glass faces along (.6, .8). Two adjacent boards between
        # one and four inches out nearly cover it. A parallel pane on
        # the other side and a pane above remain clear.
        glass = [[10, -8, 3, .6, .8, 4, 5], [10, -8, 3, -.6, -.8, 4, 5],
                 [10, -8, 9, .6, .8, 4, 5]]

        def board(left, right, depth, end=None):
            end = depth if end is None else end
            return [[10 - .8 * t + .6 * d, -8 + .6 * t + .8 * d, h]
                    for t, d, h in [(left, depth, 3), (right, end, 3), (right, end, 8), (left, depth, 8)]]

        def check(expected, *boards):
            v = np.rint(np.concatenate(boards) * SCALE).astype("<i2")
            f = np.concatenate([np.array([0, 1, 2, 0, 2, 3]) + i * 4 for i in range(len(boards))]).astype("<u4")
            for compact in (False, True):
                item = dict(vertices=len(v), panes=len(glass), groups=[["trim", 0, len(f) // 3]])
                if compact:
                    item["layout"] = "delta16"
                    body = align(deltas(v.T)) + align(deltas(f))
                else:
                    body = align(v.tobytes()) + f.tobytes()
                self.assertEqual(screened_panes(body + np.array(glass, "<f4").tobytes(), item), expected)

        left = board(-3, 0, .1)
        check([dict(pane=0, fraction=.975)], left, board(0, 1.9, .3))
        # The two sides of the same half-width shutter are counted once.
        check([], left, board(-2, 0, .2))
        # Both faces of a 3.6 ft board over 4 ft of glass. The stored
        # normal can give the same edge two slightly different positions.
        # Exactly 90% stays clear. A wider board still raises the flag.
        check([], board(-1.8, 1.8, .1), board(-1.8, 1.8, .3))
        check([dict(pane=0, fraction=.925)], board(-1.8, 1.9, .1), board(-1.8, 1.9, .3))
        check([], board(-2, 2, 0), board(-2, 2, 1.0))
        # A pitched return crosses both sides of the depth interval.
        # Clipping only its bounding box would flag both panes.
        check([], board(-2, 2, -1, 1))
        check([dict(pane=0, fraction=.928)], board(-2, 2, .1, .725))
        self.assertEqual(screened_panes(b"", dict(panes=0)), [])

    def test_sealed_window_inside_a_stepped_wall(self):
        from close_review import sealed_glass

        def part(name, material, solid):
            mesh = build.as_mesh(solid)
            return name, material, "guess", mesh.vertices, mesh.faces

        # At 27 Pleasant the recess cutter stopped well short of the
        # outside. Its back touched the glass 0.02 ft into a 0.13 ft pane.
        rear = build.box(0, 20, -20, 0, 0, 22)
        recess = build.box(2.61, 4.99, -16.88, -15.93, 7.4, 12.54)
        pane = build.box(2.61, 4.99, -16.04, -15.91, 7.4, 12.54)

        def check_wall(name, wall):
            parts = [part(name, "wood", wall), part("rear light", "glass", pane)]
            return sealed_glass(dict(parts=parts, walls=["house"]))

        hit = dict(wall="house", pane="rear light", fraction=.846)
        self.assertEqual(check_wall("house", rear - recess), [hit])
        self.assertEqual(check_wall("house on 1", rear - recess), [dict(hit, wall="house on 1")])
        # Same opening exposed to the outside, even opposite another wall.
        aligned = build.box(0, 20, -16, 0, 0, 22) - recess
        self.assertEqual(check_wall("house", aligned), [])
        self.assertEqual(check_wall("house", aligned + build.box(0, 20, -22, -19, 0, 22)), [])
        self.assertEqual(check_wall("unrelated trim", rear - recess), [])

    def test_glass_clear_of_a_concave_pocket(self):
        from close_review import sealed_glass

        # The lit recess and the enclosed L share a bounding box but
        # none of the pane is inside the L.
        pocket = build.box(1, 8, 1, 3, 1, 8) + build.box(1, 3, 1, 8, 1, 8)
        recess = build.box(4, 6, 5, 11, 2, 7)
        house = build.as_mesh(build.box(0, 10, 0, 10, 0, 10) - pocket - recess)
        light = build.as_mesh(build.box(4, 6, 5, 5.13, 2, 7))
        parts = [("room", "wood", "laser", house.vertices, house.faces),
                 ("side", "glass", "photo", light.vertices, light.faces)]
        self.assertEqual(sealed_glass(dict(parts=parts, walls=["room"])), [])
        self.assertEqual(sealed_glass(dict(parts=parts[:1], walls=["room"])), [])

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

    def test_photo_names_and_tiny_panes(self):
        import panes
        import photo

        v = np.zeros((3, 3))
        parts = [(n, "wood", "photo", v, None) for n in ("front A window 2 frame", "front A window 2 glass", "chimney", "rail 1", "rail 2", "rail 3", "rail 4")]
        out, unknown = photo.pick(parts, ["front A window 2", "chimney", "nope"])
        self.assertEqual([n for n, _ in out], ["front A window 2", "chimney"])
        self.assertEqual(len(out[0][1]), 6)
        self.assertEqual(unknown, ["nope"])
        self.assertEqual([n for n, _ in photo.pick(parts, ["rail*"])[0]], ["rail*"])
        self.assertEqual([n for n, _ in photo.pick(parts, ["front*"])[0]], ["front A window 2 frame", "front A window 2 glass"])
        for w in (3, 10, 30):
            self.assertGreater(len(panes.ring(np.zeros((6, w, 3), np.uint8), 0.4, 0.5)), 0)

    def test_doors_on_angled_walls_face_the_right_way(self):
        import backs

        for wall, turn, faces in (("front", 0, "front"), ("front", 180, "back"), ("left", 0, "left"), ("right", 90, "back")):
            door = dict(type="door", name="d", wall=wall, at=2, turn=[10, 5, turn], box=[0, 3, 0, 7])
            self.assertEqual([h[:2] for h in backs.openings([door], {})], [("door", faces)])
        self.assertEqual(next(backs.openings([dict(door, wall="front", turn=[10, 5, 0])], {}))[3].coords[0], (12, 6.5))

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

    def test_octagonal_light_meets_the_flats_and_leaves_the_corners_intact(self):
        for wall in build.SIDE:
            b = build.Building.__new__(build.Building)
            b.holes, b.out = [], []
            p = dict(type="window", name="gable", wall=wall, at=4, style="octagonal",
                     box=[-1.16, 1.16, 18, 20.52], **{"from": "photo"})
            b.window(p)
            self.assertEqual([m for _, m, _, _ in b.out], ["trim", "frame", "glass"])
            hole = b.holes[0][1]
            self.assertAlmostEqual(hole.volume(), 8 * np.tan(np.pi / 8) * 1 * 1.1 * .95, places=5)
            def probe(u, z):
                return b.on(wall, 4, u - .01, u + .01, -.21, -.11, z - .01, z + .01)
            # The cut reaches the entire middle of each flat, beyond a round light.
            for u, z in [(.37, 18.19), (-.37, 20.33), (.97, 19.64), (-.97, 18.88)]:
                self.assertFalse((hole ^ probe(u, z)).is_empty())
                self.assertFalse((b.out[1][3] ^ probe(u, z)).is_empty())
            self.assertTrue((hole ^ probe(.81, 20.15)).is_empty())
            self.assertTrue((b.out[1][3] ^ probe(0, 19.26)).is_empty())
            with self.assertRaises(ValueError):
                b.window(dict(p, box=[-.45, .45, 18, 20]))

    def test_diamond_keeps_the_four_corners_and_even_diagonal_trim(self):
        for wall in build.SIDE:
            b = build.Building.__new__(build.Building)
            b.holes, b.out = [], []
            p = dict(type="window", name="garden", wall=wall, at=4, style="diamond",
                     box=[2, 6, 5, 8], **{"from": "photo"})
            b.window(p)
            hole = b.holes[0][1]
            trim, frame, glass = [m for _, _, _, m in b.out]
            # Two unequal diagonals, 6 sq ft outside the trim, inradius 1.2 ft.
            cut = 6 * (1 - .16 / 1.2) ** 2
            clear = 6 * (1 - .26 / 1.2) ** 2
            self.assertAlmostEqual(hole.volume(), cut * .95, places=5)
            self.assertAlmostEqual(trim.volume(), (6 - cut) * .16, places=5)
            self.assertAlmostEqual(frame.volume(), (cut - clear) * .23, places=5)
            self.assertAlmostEqual(glass.volume(), cut * .13, places=5)
            for u, z in [(3, 5.8), (5, 5.8), (3, 7.2), (5, 7.2)]:
                probe = b.on(wall, 4, u - .01, u + .01, -.2, -.1, z - .01, z + .01)
                self.assertTrue((hole ^ probe).is_empty())
            with self.assertRaises(ValueError):
                b.window(dict(p, box=[2, 6, 5, 6]))

    def test_quarter_arch_meets_both_jambs_with_a_concentric_frame(self):
        for wall in build.SIDE:
            b = build.Building.__new__(build.Building)
            b.holes, b.out = [], []
            p = dict(type="window", name="sun", wall=wall, at=4, style="quarter-arch",
                     box=[2, 6, 11, 18], **{"from": "photo"})
            b.window(p)
            hole, frame = b.holes[0][1], b.out[1][3]
            def probe(u, z):
                return b.on(wall, 4, u - .01, u + .01, -.22, -.13, z - .01, z + .01)
            # Radial thickness on the arc, and straight runs on all three sides.
            d = (4 - .29) / np.sqrt(2)
            for u, z in [(6 - d, 14 + d), (2.29, 14), (5.71, 17.5), (3, 11.29)]:
                self.assertFalse((frame ^ probe(u, z)).is_empty())
            self.assertTrue((hole ^ probe(2.5, 17.5)).is_empty())
            self.assertFalse((hole ^ probe(5.5, 17.5)).is_empty())
            self.assertTrue((frame ^ probe(5.5, 17.5)).is_empty())
            for box in [[2, 3, 11, 18], [2, 6, 13, 18]]:
                with self.assertRaises(ValueError):
                    b.window(dict(p, box=box))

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

    def flight(self, **more):
        """Parts that build.py makes for steps from a floor at 12 ft down to a landing at 8 ft, over ground at 0."""
        s = build.Building.__new__(build.Building)
        s.out, s.floor = [], -2.0
        s.ground = lambda x, y: 0.0
        p = {"type": "steps", "name": "stair", "wall": "back", "at": 10, "z": 12, "to": 8, "span": [-2, 2], "count": 7, "run": 0.7, "from": "laser", **more}
        with contextlib.redirect_stdout(io.StringIO()):
            s.steps(p)
        return {name: m for name, _, _, m in s.out}

    def test_open_steps_leave_air_below(self):
        for wall, sign, ax in (("back", 1, 0), ("front", -1, 0), ("left", 1, 1), ("right", -1, 1)):
            got = self.flight(wall=wall, open=True)
            self.assertEqual(list(got), ["stair"])
            x0, y0, z0, x1, y1, z1 = got["stair"].bounding_box()
            self.assertGreater(z0, 7.8)  # stops at the landing, not at the ground
            self.assertLess(z1, 12)
            along = [(x0, x1), (y0, y1)][ax]
            far = along[1] if sign > 0 else along[0]
            self.assertAlmostEqual(far, 10 + sign * (0.7 * 6 + 0.06), places=2)
            for k in range(1, 7):  # each tread is where the solid steps have it
                d = 10 + sign * 0.7 * (k - 0.5)
                probe = [d, 0.0] if ax == 0 else [0.0, d]
                rise = 4 / 7
                hit = build.box(probe[0] - 0.05, probe[0] + 0.05, probe[1] - 0.05, probe[1] + 0.05, 0, 13) ^ got["stair"]
                self.assertAlmostEqual(hit.bounding_box()[5], 12 - rise * k, places=2)
                self.assertAlmostEqual(hit.bounding_box()[2], 12 - rise * k - 0.16, places=2)
        solid = self.flight()["stair"]
        self.assertLess(solid.bounding_box()[2], 0)
        self.assertLess(self.flight(open=True)["stair"].volume(), solid.volume() / 8)
        self.assertEqual(len(self.flight(open=True)["stair"].decompose()), 1)  # no loose boards

    def test_rails_follow_steps(self):
        self.assertEqual(list(self.flight(open=True, rail=True)), ["stair rail low", "stair rail high", "stair"])
        self.assertEqual(list(self.flight(rail="high")), ["stair rail high", "stair"])
        low = self.flight(rail="low", rail_h=3.2)["stair rail low"].bounding_box()
        self.assertLess(low[4], -1.6)
        self.assertAlmostEqual(low[5], 12 + 3.2 + 0.1, places=2)
        for bad in (dict(rail="left"), dict(open=True, wrap=[1, 0])):
            with self.assertRaises(SystemExit):
                self.flight(**bad)

    def test_a_flight_that_ends_on_a_landing(self):
        import backs

        deck = dict(type="block", name="deck", area=[6, 10, -2, 2], z=[11.5, 12], material="deck")
        landing = dict(type="block", name="landing", area=[14.2, 18, -6, 2], z=[7.5, 8], material="deck")
        down = dict(type="steps", name="upper", wall="back", at=10, z=12, to=8, span=[-2, 2], count=7, run=0.7)
        rest = dict(type="steps", name="lower", wall="front", at=14.2, z=8, span=[-6, -3], count=13, run=0.8)
        way = lambda *stairs: backs.way_down(backs.shape(deck["area"]), 12, [deck, landing], list(stairs), lambda q: 0.0)  # noqa: E731
        self.assertTrue(way(down, rest))
        self.assertFalse(way(down))  # it reaches the landing, and nothing leads on
        self.assertTrue(way({k: v for k, v in down.items() if k != "to"}))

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

    def test_a_solid_door_has_no_glass(self):
        def made(**o):
            b = object.__new__(build.Building)
            b.boxes, b.holes, b.out = {}, [], []
            b.add = lambda name, material, src, m: b.out.append((name, material, m.volume()))
            b.door(dict(name="d", type="door", wall="front", at=-10, box=[0, 3, 1, 8], **{"from": "photo"}, **o))
            return {n: (m, v) for n, m, v in b.out}

        solid, glazed = made(glass=False), made()
        self.assertIn("d glass", glazed)
        self.assertEqual({m for m, _ in solid.values()}, {"door", "trim"})
        self.assertAlmostEqual(solid["d"][1], 3 * 7 * 0.22, 3)
        self.assertLess(glazed["d"][1], solid["d"][1])
        self.assertEqual(made(glass=True), glazed)
        with self.assertRaises(SystemExit):
            made(glass=0.5)
        spec = dict(corners={}, photos={"photo-0": {}}, parts=[dict(type="mass", name="A", area=[-10, 10, -8, 8], top=20)],
                    openings=[dict(on="front A", door=[[1, 1, 5, 9]], glass=False)], fill=False)
        self.assertIs(next(p for p in shorthand.expand(spec, {}) if p["type"] == "door")["glass"], False)

    def test_a_door_can_be_nearly_all_glass_with_small_panes(self):
        def made(**o):
            b = object.__new__(build.Building)
            b.boxes, b.holes, b.out = {}, [], {}
            b.add = lambda name, material, src, m: b.out.update({name: m})
            b.door(dict(name="d", type="door", wall="front", at=0, box=[0, 3, 0, 7], trim="none", **{"from": "photo"}, **o))
            return b.out

        def shown(door):  # the open part of the front of the door, in square feet
            t = build.as_mesh(door["d"])
            front = (t.face_normals[:, 0] < -0.99) & (t.triangles[:, :, 0].max(1) < 0.21)
            return 21 - t.area_faces[front].sum()

        self.assertAlmostEqual(shown(made(glass_from=0, glass_inset=0.25)), 2.5 * 6.5, 3)
        self.assertAlmostEqual(shown(made(glass_from=0, glass_inset=0.25, grid=[2, 3])), (2.5 - 0.07) * (6.5 - 0.14), 3)
        self.assertAlmostEqual(shown(made()), 2 * (7 * 0.45 - 0.5), 3)
        self.assertEqual(made()["d glass"].bounding_box(), made(grid=[2, 2])["d glass"].bounding_box())
        x0, y0, z0, x1, y1, z1 = made(glass_from=0, glass_inset=0.25)["d glass"].bounding_box()
        np.testing.assert_allclose([y0, y1, z0, z1], [0.15, 2.85, 0.15, 6.85], atol=1e-6)
        for bad in (dict(glass_inset=0.1), dict(glass_inset=1.5), dict(glass_inset="wide"), dict(glass_inset=True), dict(grid=2), dict(grid=[[1, 2], [1, 2]])):
            with self.subTest(bad=bad), self.assertRaises(SystemExit):
                made(**bad)

    def test_a_door_in_openings_keeps_its_glass_and_only_its_own_grid(self):
        def door(**o):
            spec = dict(corners={}, photos={"photo-0": {}}, parts=[dict(type="mass", name="A", area=[-10, 10, -8, 8], top=20)],
                        openings=[dict(on="front A", door=[[1, 1, 5, 9]], glass_from=0.1, glass_inset=0.2, grid=[2, 3], **o)], fill=False)
            return {p["type"]: p for p in shorthand.expand(spec, {})}

        alone, beside = door(), door(px=[[8, 1, 12, 9]])
        self.assertEqual([alone["door"][k] for k in ("glass_from", "glass_inset", "grid")], [0.1, 0.2, [2, 3]])
        self.assertNotIn("grid", beside["door"])
        self.assertEqual(beside["window"]["grid"], [2, 3])
        self.assertNotIn("glass_from", beside["window"])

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

    def test_street_door_relief_follows_the_measured_leaf_and_version(self):
        import walk_details

        for row, site, version, names, width, count in (
            (4544, "641-8", "4939c4ded215", ["front porch wall door 1", "front porch wall door 2"], 4.16, 9),
            (4730, "623-14", "31d738ece952", ["front door"], 2.7, 9),
            (4730, "623-14", "207914414d6e", ["front door"], 2.7, 9),
            (4578, "642-7", "77ab0d70c72a", ["entry door"], 2.41, 2),
            (4659, "630-31", "f98e0903c10a", ["front door"], 2.45, 5),
            (6799, "381-16", "6d5e8980ac58", ["front door"], 3.4, 3),
            (3839, "716-3", "a4bc047179e6", ["door left", "door right"], 3.46, 12),
            (3858, "713-22", "ba6a1449e240", ["door 124", "door 126"], 2.31, 2),
            (5346, "441-40", "213e03cb6b7f", ["front door left", "front door middle", "front door right"], 5.06, 37),
        ):
            door = build.box(-18.1, -17.88, 4, 4 + width, 3.4, 10).to_mesh().vert_properties
            for name in names:
                details = list(walk_details.entrance_joinery(row, site, version, name, door))
                self.assertEqual(len(details), count)
                for _, panel, faces in details:
                    self.assertEqual(len(faces), 12)
                    self.assertTrue((panel[:, 0] > -18.25).all())
                    self.assertLess(panel[:, 0].min(), -18.1)
                    self.assertGreater(panel[:, 0].max(), -18.1)
                    self.assertTrue((panel[:, 1:] > door[:, 1:].min(axis=0)).all())
                    self.assertTrue((panel[:, 1:] < door[:, 1:].max(axis=0)).all())
                for key in ((row, site, version, "rear"), (row, site, "stale", name),
                            (row + 1, site, version, name), (row, "other", version, name)):
                    self.assertFalse(list(walk_details.entrance_joinery(*key, door)))

    def test_porch_profiles_follow_the_saved_block_samples(self):
        import walk_details

        for row, site, version, expected in (
            (4212, "691-2", "c49eb1a040d4", 68),
            (4349, "682-5", "5c360610692c", 18),
        ):
            for wrong in ((row + 1, site, version), (row, "other", version), (row, site, "old")):
                self.assertFalse(walk_details.porch_profiles(*wrong))
            profiles = walk_details.porch_profiles(row, site, version)
            parts = json.loads((walk_details.HERE / "specs" / f"{row}.json").read_bytes())["spec"]["parts"]
            hits = 0
            for name, mesh in profiles.items():
                blocks = [p for p in parts if p["name"].rpartition(" ")[0] == name]
                side = name == "right arch"
                axis, depth = (0, 1) if side else (1, 0)
                bounds = np.asarray([p["area"] for p in blocks]).reshape(-1, 2, 2)
                v = mesh.vert_properties
                np.testing.assert_allclose(v[:, :2].min(axis=0), bounds[:, :, 0].min(axis=0), atol=1e-5)
                np.testing.assert_allclose(v[:, :2].max(axis=0), bounds[:, :, 1].max(axis=0), atol=1e-5)
                outward = v[v[:, depth] == v[:, depth].min()]
                trim = name.endswith("trim")
                rim = outward if trim else outward[outward[:, 2] < outward[:, 2].max()]
                if trim:
                    center = (v[:, axis].min() + v[:, axis].max()) / 2
                    rim = rim[np.hypot(rim[:, axis] - center, rim[:, 2] - 9.25) > 2.2]
                rim = rim[rim[:, axis].argsort()]
                z = np.interp(bounds[:, axis].mean(axis=1), rim[:, axis], rim[:, 2])
                np.testing.assert_allclose(z, [part["z"][int(trim)] for part in blocks], atol=.035)
                hits += len(blocks)
            self.assertEqual(hits, expected)

    def test_entrance_rails_on_measured_steps(self):
        from walk_details import entrance_rails

        for row, site, version, lines, low, high in (
            (4130, "693-12", "b46a91163485", [-7.04, 0, 7.04], (-35.15, 1.294), (-29.53, 4.70)),
            (4322, "683-3", "a7993b202fd6", [-4.84], (-27.19, 1.476), (-21.64, 5.20)),
        ):
            for wrong in ((row + 1, site, version), (row, "other", version), (row, site, "old")):
                self.assertFalse(list(entrance_rails(*wrong)))
            rails = list(entrance_rails(row, site, version))
            posts = set()
            for piece in rails:
                v = piece.vert_properties
                low_point, high_point = v.min(axis=0), v.max(axis=0)
                x, y, _ = (low_point + high_point) / 2
                self.assertLess(min(abs(y - line) for line in lines), .001)
                self.assertGreaterEqual(low_point[0], -35.32 if row == 4130 else -27.4)
                self.assertLessEqual(high_point[0], -27.9 if row == 4130 else -20.8)
                if high_point[2] - low_point[2] > 2.5 and high_point[0] - low_point[0] < .12:
                    posts.add((round(float(x), 2), round(float(y), 2), round(float(low_point[2] + .03), 3)))
            expected = {(x, y, z) for y in lines for x, z in (low, high)}
            if row == 4130:
                expected.update((-30.95, y, 4.7) for y in lines)
                self.assertEqual(sum(len(m.tri_verts) == 64 for m in rails), 2 * 14 * 3)
            self.assertEqual(posts, expected)

    def test_tremont_lead_and_windsor_slate_follow_the_two_surfaces(self):
        import walk_details

        for y, rose in zip((2.75, -3.45), walk_details.tremont_glazing(), strict=True):
            v = rose.vert_properties
            # Each petal and the small central circle pass through the metal.
            self.assertEqual(len(v) - len(rose.tri_verts) // 2, 2 - 2 * 13)
            r = np.hypot(v[:, 1] - y, v[:, 2] - 27.7)
            self.assertAlmostEqual(r.min(), .14, places=4)
            self.assertAlmostEqual(r.max(), 1.965, places=4)
            self.assertTrue(v[:, 0].min() < -37.2 < v[:, 0].max())
        bands = list(walk_details.windsor_course())
        self.assertEqual(len(bands), 3)
        for band in bands:
            x, y, z = band.vert_properties.T
            depth = x - (z - 381.8) / 12
            self.assertTrue(-.06 < depth.min() < 0 < depth.max() < .02)
            for a, b in [(-6.1, -1.6), (4.9, 9.)]:
                self.assertTrue(y.max() <= a + .001 or y.min() >= b - .001)

    def test_illustrated_shutter_panels_only_on_the_observed_faces(self):
        import walk_details

        shutter = build.box(-10.2, -10, 1, 2.4, 5, 10).to_mesh().vert_properties
        self.assertFalse(list(walk_details.otis_panels("back B 1 1 shutters", shutter)))
        for name, axis in [("shutter left", 0), ("right A window 1 shutters", 1)]:
            boxes = list(walk_details.otis_panels(name, shutter))
            self.assertEqual(len(boxes), 3)
            for (v, f), height in zip(boxes, (6.25, 7.5, 8.75)):
                self.assertEqual(f.shape, (12, 3))
                self.assertAlmostEqual(v[:, 2].mean(), height, places=4)
                self.assertAlmostEqual(v[:, axis].min(), shutter[:, axis].min() - .055, places=4)
                self.assertTrue(np.allclose(np.ptp(v[:, [1 - axis, 2]], axis=0), np.ptp(v[:, 2])))

    def test_illustrated_rake_keeps_its_top_and_has_a_closed_scalloped_edge(self):
        import walk_details

        top = [(-12, 19), (.2, 28), (12, 18)]
        edge = np.array([[x, y, z - t] for x in (-22, -21.75) for y, z in top for t in (0, 1)])
        v, f = walk_details.amory_rake(edge)
        self.assertEqual(set(v[:, 0]), {-22, -21.75})
        for y, z in top:
            self.assertTrue(np.any(np.all(np.isclose(v, [-22, y, z]), axis=1)))
        front = v[v[:, 0] == -22]
        depth = np.interp(front[:, 1], *np.array(top).T) - front[:, 2]
        self.assertEqual(np.count_nonzero(np.isclose(depth, .99)), 30)
        self.assertTrue(np.isclose(depth.max(), 1.46))
        directed = [(a, b) for face in f for a, b in zip(face, np.roll(face, 1))]
        self.assertEqual(len(set(directed)), len(directed))
        self.assertEqual(set(directed), {(b, a) for a, b in directed})
        for angle in (-27.36, 19, 76):
            points = walk_details.turn(v, {"x_axis_deg": angle, "origin": walk_details.ORIGIN})
            rounded = np.rint(points * walk_details.SCALE).astype(np.int64)

            def normals(coords):
                a, b, c = coords[f].transpose(1, 0, 2)
                return np.cross(b - a, c - a)

            # Positive dot products rule out both collapsed and inverted triangles.
            self.assertTrue(np.all((normals(points) * normals(rounded)).sum(axis=1) > 0))

    def test_winter_metalwork_attaches_to_the_existing_hood(self):
        import walk_details

        hood = np.array([[-21, -9.3, 7.28], [-17.7, -2.6, 8.041]])
        pieces = list(walk_details.winter_hood(hood))
        self.assertEqual(len(pieces), 14)
        for v, f in pieces:
            self.assertTrue(np.all(v[:, 1] >= -9.301) and np.all(v[:, 1] <= -2.599))
            # Each support reaches into both the wall and the inclined
            # metal cap. The individual folds hang from the outer edge.
            if v[:, 2].min() < 6:
                self.assertGreater(v[:, 0].max(), -17.8)
            else:
                self.assertLess(v[:, 0].min(), -21)
                self.assertGreater(v[:, 0].max(), -21)
            inset = 11.05 + .17 * v[:, 0] - v[:, 2]
            self.assertTrue(np.any((v[:, 0] > -21) & (inset > 0) & (inset < .2)))
            a, b, c = v[f].astype(float).transpose(1, 0, 2)
            self.assertGreater(np.sum(a * np.cross(b, c)), 0)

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

    def test_walk_trim_changes_a_folded_diagonal_but_not_a_crease(self):
        import walk_details
        # A thin triangle flips when its tip snaps to y=0.
        v = np.array([[0, 0, 0], [200, 3.4, 0], [12.6, .34, 0], [185, -31, 0]]) / walk_details.SCALE
        f = np.array([[0, 1, 2], [1, 0, 3]])
        fixed = walk_details.stable_diagonals(v, f)
        np.testing.assert_array_equal(fixed, [[2, 0, 3], [2, 3, 1]])
        t = np.round(v[fixed] * walk_details.SCALE)
        self.assertTrue((np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])[:, 2] > 0).all())
        np.testing.assert_array_equal(walk_details.stable_diagonals(v, fixed), fixed)
        np.testing.assert_array_equal(walk_details.stable_diagonals(v, f[:1]), f[:1])
        v[3, 2] = .1
        np.testing.assert_array_equal(walk_details.stable_diagonals(v, f), f)

    def test_walk_preserves_the_solid_bars_of_long_and_sloping_rails(self):
        import walk_details
        for end in ([20, -48.4, 19.15], [-33.5, -48.4, 17.85]):
            part = dict(type="rail", name="edge", line=[[-36, -48.4, 19.15], end], h=3.3)
            saved = dict(building_id="464-7", spec=dict(parts=[part]))
            self.assertEqual(walk_details.packed_rails(5722, saved, "other"), {})
            self.assertEqual(walk_details.packed_rails(5721, saved, "18f38d1498bd"), {})
            stale = dict(saved, building_id="other")
            self.assertEqual(walk_details.packed_rails(5722, stale, "18f38d1498bd"), {})
            self.assertEqual(walk_details.packed_rails(5722, saved, "18f38d1498bd"), {"edge": part})
            v, f = walk_details.rail_mesh(part)
            self.assertEqual(len(f), 12 * (1 + int((end[0] + 36) / .42)))
            bars = build.rail_members(part)
            solid = build.as_mesh(build.total(bars))
            np.testing.assert_allclose([v.min(0), v.max(0)], solid.bounds, atol=.0001)
            for angle in (0, 24.1, -156.35):
                x = walk_details.turn(v, dict(origin=walk_details.ORIGIN, x_axis_deg=angle))
                a = x[f]
                b = np.round(a * walk_details.SCALE)
                normal = lambda t: np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
                self.assertTrue(np.all((normal(a) * normal(b)).sum(1) > 0))

    def test_howard_shortens_only_the_rear_risers_in_walk(self):
        from walk_details import howard_grade

        tread = np.array([[16, 4.098, 2.117], [16, 5.104, 1.607], [16, 6.110, 1.097]])
        original = tread.copy()
        draw = howard_grade("wing flight", tread)
        np.testing.assert_allclose(np.diff([2.627, *draw[:, 2], .888]), -.43475)
        np.testing.assert_array_equal(draw[:, :2], original[:, :2])
        np.testing.assert_array_equal(tread, original)
        rail = np.array([[18, 1.69, 5.078], [18, 2.673, 5.078], [18, 5.716, 3.536]])
        np.testing.assert_allclose(howard_grade("rear handrail", rail)[:, 2], [5.078, 5.078, 3.837])
        np.testing.assert_allclose(howard_grade("rear post 2", rail)[:, 2], rail[:, 2] + .301)
        for part in ("rear post 1", "rear platform", "stair to drive", "garden flight"):
            self.assertIs(howard_grade(part, tread), tread)

    def test_prince_and_cottage_keep_the_front_stairs_and_landing_heights(self):
        from walk_details import side_grade

        for row, name, count, top, old, foot in (
            (4162, "side steps", 6, 3.232, .185, -.392),
            (4439, "garden flight", 4, 2.061, .021, -.188),
            (4439, "rear flight", 5, 2.766, .014, -.419),
        ):
            z = np.linspace(top, old, count + 1)
            stairs = np.column_stack([z * 2, z - 5, z])
            src = stairs.copy()
            draw = side_grade(row, name, stairs)
            np.testing.assert_allclose(draw[:, 2], np.linspace(top, foot, count + 1))
            np.testing.assert_array_equal(draw[:, :2], stairs[:, :2])
            np.testing.assert_array_equal(stairs, src)
            for part in ("Prince steps", "court steps", "rear boards", "garden landing", "ell return"):
                self.assertIs(side_grade(row, part, stairs), stairs)
            self.assertIs(side_grade(0, name, stairs), stairs)

    def test_cottage_rail_ends_follow_the_first_tread(self):
        from walk_details import side_grade

        for name, post, lower, upper, delta in (
            ("garden rail", "garden outer", [-2.124, -16.477, .652], [.409, -16.477, 2.082], -.15675),
            ("rear rail", "ell newel", [14.187, 12.327, .704], [14.187, 8.837, 2.768], -.3464),
        ):
            v = np.array([lower, upper, np.mean([lower, upper], axis=0)])
            for suffix in (" 0", " 1"):
                rail = side_grade(4439, name + suffix, v)
                np.testing.assert_allclose(rail[:, 2] - v[:, 2], [delta, 0, delta / 2])
                np.testing.assert_allclose(side_grade(4439, post + suffix, v)[:, 2], v[:, 2] + delta)
                self.assertIs(side_grade(4162, name + suffix, v), v)

    def test_perry_steps_keep_the_landing_and_the_two_rail_heights(self):
        from walk_details import perry_grade

        site = (4355, "676-25", "5dd990662826")
        for prefix, a, b, top, foot, walk in (
            ("mid deck ", -11.098, -8.881, 1.901, -.14, .16),
            ("end deck ", 12.002, 14.919, 1.908, -.486, -.104),
        ):
            steps = np.array([[a, 0, z] for z in np.linspace(foot, top, 5)])
            source = steps.copy()
            draw = perry_grade(site, prefix + "stairs", steps)
            np.testing.assert_allclose(draw[:, 2], np.linspace(walk, top, 5))
            np.testing.assert_array_equal(draw[:, :2], steps[:, :2])
            rail = np.array([[a, 0, 3], [(a + b) / 2, 0, 4], [b, 0, 5]])
            shift = draw[1, 2] - source[1, 2]
            for i in ("0", "1"):
                r = perry_grade(site, prefix + "handrail " + i, rail)
                np.testing.assert_allclose(r[:, 2] - rail[:, 2], [shift, shift / 2, 0])
                for end in ("newel ", "button "):
                    post = perry_grade(site, prefix + end + i, rail)
                    np.testing.assert_allclose(post[:, 2] - rail[:, 2], shift)
            for key in ("surface", "post 1", "return", "garden"):
                self.assertIs(perry_grade(site, prefix + key, steps), steps)
            for other in ((0, *site[1:]), (4355, "old", site[2]), (*site[:2], "old")):
                self.assertIs(perry_grade(other, prefix + "stairs", steps), steps)
            np.testing.assert_array_equal(steps, source)
        for part in ("curve ", "nose "):
            for i in range(2):
                v = perry_grade(site, part + str(i), steps)
                np.testing.assert_allclose(v[:, 2] - steps[:, 2], -.105 * (i + 1))
        for part in ("turning stone", "court tread", "covered nosing", "lower bluestone"):
            self.assertIs(perry_grade(site, part, steps), steps)
        np.testing.assert_array_equal(steps, source)

    def test_norfolk_lower_flight_meets_the_flat_sidewalk_in_walk(self):
        from walk_details import norfolk_grade

        tread = np.array([[-49.9, 10.37, .92], [-46.6, 10.37, 1.1], [-49.9, 11.27, 1.1]])
        original = tread.copy()
        for step in range(1, 12):
            drawn = norfolk_grade(f"lower tread {step}", tread)
            np.testing.assert_allclose(drawn[:, :2], tread[:, :2])
            np.testing.assert_allclose(drawn[:, 2], 8 - step * 8 / 12 + np.array([-.18, 0, 0]))
        np.testing.assert_array_equal(tread, original)
        edge = np.array([[-50, 2.2, 8], [-50, 11.6, .6]])
        for name in ("lower stringer wall", "lower rail bar 2"):
            np.testing.assert_allclose(norfolk_grade(name, edge)[:, 2], [8, .11])
        np.testing.assert_allclose(norfolk_grade("end upright 4", edge)[:, 2], [7.51, .11])
        for name in ("street door", "middle landing", "upper tread 1", "end upright 3"):
            self.assertIs(norfolk_grade(name, edge), edge)

    def test_compact_walk_layout(self):
        import walk_details
        # Same seven vertices and three triangles as the viewer's sample.
        v = np.array([[0, 0, 0], [0, 20, 0], [0, 20, 9], [0, 0, 9], [-3, 4, .5], [-3, 8, .5], [0, 8, .5]]) * 200
        f = np.array([0, 1, 2, 0, 2, 3, 4, 5, 6])
        entry = dict(layout="delta16", vertices=7, groups=[["paint", "", 1], ["wall", "", 2]], panes=0)
        data = walk_details.align(walk_details.deltas(v.T)) + walk_details.align(walk_details.deltas(f))
        self.assertEqual(data.hex(), "00000000a8005800a00060202000000008005c000000000000fd0002000f00f003030000000700f900000000"
                                    "000101fe0201010101000000ff00000000000000")
        vertices, faces = walk_details.geometry(data, entry)
        np.testing.assert_array_equal(vertices, v)
        np.testing.assert_array_equal(faces.ravel(), f)
        with self.assertRaisesRegex(ValueError, "padding"):
            walk_details.geometry(data[:-1] + b"\x01", entry)
        with self.assertRaisesRegex(ValueError, "index"):
            walk_details.geometry(data[:44] + b"\x07" + data[45:], entry)
        with self.assertRaisesRegex(ValueError, "layout"):
            walk_details.geometry(data, dict(entry, layout="other"))

    def test_walk_grid_failure_preserves_the_existing_batch(self):
        import walk_details as w

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "index.json").write_text('{"rows": {"1": {}}}')
            previous = (root / "index.json").read_bytes()
            (root / "1.bin").write_bytes(b"previous")
            trial = [(b"new", {"groups": []}), ValueError("ambiguous")]
            with patch.object(w, "OUT", root), patch.object(w, "pack", side_effect=trial):
                with self.assertRaisesRegex(SystemExit, "Row 2: ambiguous"):
                    w.main(["--fit-grid", "1", "2"])
            self.assertEqual((root / "index.json").read_bytes(), previous)
            self.assertEqual((root / "1.bin").read_bytes(), b"previous")
            self.assertFalse((root / "2.bin").exists())

    def test_walk_fits_shared_vertices_only_within_their_grid_cells(self):
        import walk_details as w

        # A reversed tip at y=.34 is also a vertex of the next piece.
        points = np.array([[0, 0, 0], [200, 3.4, 0], [12.6, .34, 0],
                           [0, 100, 1], [13, 0, 2], [-12, 1, -2]], float)
        triangles = points[[[0, 1, 2], [2, 3, 4], [0, 2, 5]]]
        n = w.grid_normals(triangles)
        before = (w.grid_normals(np.rint(triangles)) * n).sum(axis=1)
        self.assertLess(before[0], 0)
        self.assertTrue((before[1:] > 0).all())
        q = w.fit_faces(triangles)
        self.assertTrue(((w.grid_normals(q) * n).sum(axis=1) > 0).all())
        for tip in (q[1, 0], q[2, 1]):
            np.testing.assert_array_equal(q[0, 2], tip)
        np.testing.assert_array_equal(q[0, 0], q[2, 0])
        self.assertTrue(np.logical_or(q == np.floor(triangles), q == np.ceil(triangles)).all())
        np.testing.assert_array_equal(w.fit_faces(triangles), q)
        np.testing.assert_array_equal(w.fit_faces(q), q)

    def test_walk_stops_on_impossible_grid_fits(self):
        import walk_details as w

        flat = np.array([[[0., 0, 0], [1, 0, 0], [2, 0, 0]]])
        with self.assertRaisesRegex(ValueError, "collapsed or reversed"):
            w.fit_faces(flat)
        # A missing corner can be restored without changing adjacent edges.
        thin = np.array([[[0., 0, 0], [1, 0, 0], [0, .2, 0]]])
        np.testing.assert_array_equal(w.fit_faces(thin)[0, 2], [0, 1, 0])
        with self.assertRaisesRegex(ValueError, "range"):
            w.fit_faces(thin + 33000)
        thin[0, 0, 1] = np.nan
        with self.assertRaisesRegex(ValueError, "Non-finite"):
            w.fit_faces(thin)

    def test_walk_only_replaces_a_verified_rail_union_on_a_fold(self):
        import walk_details as w

        part = dict(name="slope", type="rail", line=[[0, 0, 10], [24, 0, 13]])
        mesh = build.total(build.rail_members(part)).to_mesh()
        v, f = mesh.vert_properties[:, :3], mesh.tri_verts
        frame = dict(origin=w.ORIGIN.tolist(), x_axis_deg=26.5)
        local = w.turn(v, frame)
        source = local[f] * w.SCALE
        self.assertTrue(((w.grid_normals(source) * w.grid_normals(np.rint(source))).sum(axis=1) <= 0).any())
        checked = w.fit_rail(part, v, f, local)
        for field, result in zip(w.rail_mesh(part), checked):
            np.testing.assert_array_equal(field, result)
        with self.assertRaisesRegex(ValueError, "slope"):
            w.fit_rail(dict(part, h=5), v, f, local)
        # A run that already fits needs no new geometry.
        a, b = w.fit_rail(part, v, f, v)
        self.assertIs(a, v)
        self.assertIs(b, f)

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
                    compact, small = walk_details.pack(1, compact=True)
                self.assertNotIn("layout", entry)
                self.assertEqual(small["layout"], "delta16")
                self.assertLess(len(compact), len(data))
                for key in ("groups", "origin", "vertices", "panes", "footing", "bbox"):
                    self.assertEqual(entry[key], small[key])
                for old, new in zip(walk_details.geometry(data, entry), walk_details.geometry(compact, small)):
                    np.testing.assert_array_equal(old, new)
                if entry["panes"]:
                    self.assertEqual(data[-28*entry["panes"]:], compact[-28*entry["panes"]:])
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
            # A refresh without the flag must keep a compact row compact.
            out = root / "walk/house-details"
            with patch.multiple(walk_details, HERE=root, ROOT=root, OUT=out), patch("builtins.print"):
                walk_details.main(["1"])
                self.assertEqual((out / "1.bin").read_bytes(), data)
                walk_details.main(["--compact", "1"])
                compact = (out / "1.bin").read_bytes()
                self.assertEqual(walk_details.load()["1"]["layout"], "delta16")
                self.assertLess(len(compact), len(data))
                walk_details.main(["1"])
                self.assertEqual((out / "1.bin").read_bytes(), compact)
                self.assertNotIn("fitGrid", walk_details.load()["1"])
                walk_details.main(["--fit-grid", "--compact", "1"])
                self.assertTrue(walk_details.load()["1"]["fitGrid"])
                walk_details.main(["1"])
                self.assertTrue(walk_details.load()["1"]["fitGrid"])
                self.assertEqual((out / "1.bin").read_bytes(), compact)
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
            self.assertEqual(made.problems(json.loads(f.read_bytes())), [], f.name)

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

    def test_comparison_keeps_photo_edges_and_render_aligned_across_camera_sizes(self):
        def row(h, w):
            image = np.arange(h * w * 3, dtype=np.uint8).reshape(h, w, 3)
            return image, image[::-1], image[:, ::-1]

        a, b = row(7, 9), row(4, 13)
        np.testing.assert_array_equal(look.comparison([a]), np.hstack(a))
        np.testing.assert_array_equal(look.comparison([a, a]), np.vstack([np.hstack(a)] * 2))
        for first, second in ((a, b), (b, a)):
            sheet = look.comparison([first, second])
            self.assertEqual(sheet.shape, (11, 39, 3))
            for y, group in ((0, first), (len(first[0]), second)):
                for i, image in enumerate(group):
                    h, w = image.shape[:2]
                    x = 13 * i
                    np.testing.assert_array_equal(sheet[y:y + h, x:x + w], image)
                    self.assertTrue(np.all(sheet[y:y + h, x + w:x + 13] == 255))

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

    def test_rebuild_takes_only_the_photos_the_model_uses(self):
        photos = [dict(file=f"photo-{i}.png") for i in range(5)]
        def files(used):
            return [p["file"] for p in gather.used_photos(dict(sources=dict(photos=photos), spec=dict(photos=used)))]
        self.assertEqual(files({"photo-3": {}, "photo-1": {}}), ["photo-0.png", "photo-1.png", "photo-3.png"])
        self.assertEqual(len(files({})), 5, "a model made without photo cameras keeps them all")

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
                 dict(type="window", name="loft", px=["front", 2, 3, 5, 10], style="arched"),
                 dict(type="window", name="vent", px=["front", 8, 3, 11, 6], style="octagonal"),
                 dict(type="window", name="garden", px=["front", 12, 4, 16, 8], style="diamond"),
                 dict(type="window", name="sun", px=["front", 17, 2, 21, 9], style="quarter-arch")]
        boxes = {"gable": [1, 3, 2, 5], "light": [2, 4, 6, 8], "loft": [3, 5, 8, 14],
                 "vent": [6, 8, 9, 11], "garden": [9, 13, 3, 7], "sun": [14, 18, 8, 15]}
        fitted, pixels, stats = solve.snap_opening_boxes(parts, boxes, {}, {}, {})
        self.assertEqual(fitted, boxes)
        self.assertEqual(pixels, {})
        self.assertEqual(stats["total"], 0)
        cam = {"cam": [0, 0, 0, -10, 0, 5, 800], "size": [600, 800]}
        with patch("panes.corners", side_effect=AssertionError("requires straight edges")):
            self.assertIsNone(gate._true_sides_score(None, cam, "front", parts, boxes))

    def test_snap_limit_across_both_passes(self):
        # The stronger edge belongs to a post in front of the door.
        # Give every side the same choice on both passes to distinguish
        # a cumulative limit from a limit on a single move or axis.
        def profile(G, mag, a, b, c, d, deltas, size):
            ones = np.ones(len(deltas))
            ranks = .3 * ones
            ranks[len(deltas) // 2 + 4] = .99  # six pixels
            ranks[len(deltas) // 2 + 2] = .84  # three pixels
            return dict(rank=ranks, valid=ones.astype(bool), align=ones, polarity=ones,
                        grad=50 * ones, out_ratio=0 * ones)

        rotation = cv2.Rodrigues(np.array([[0., -1, 0], [0., 0, -1], [1., 0, 0]]))[0].ravel()
        cam = [*rotation, -20, 0, 4, 800]
        size = [1600, 1200]
        photo = np.zeros((1200, 1600, 3), np.uint8)
        door = dict(type="door", name="entry", wall="front", at=0, px=["view", 740, 440, 860, 720])
        boxes = {"entry": [-1.5, 1.5, 1, 8]}

        def distances(**options):
            with patch.object(solve, "_eval_side_profile", side_effect=profile):
                fit, _, _ = solve.snap_opening_boxes([dict(door, **options)], boxes,
                                                     {"view": dict(cam=cam, size=size)}, {"view": photo}, {})
            before, after = (solve._wall_corners_uv(door, b["entry"], cam, size)[0] for b in (boxes, fit))
            return np.linalg.norm(after - before, axis=1)

        self.assertGreater(distances().max(), 12)
        self.assertTrue(np.all(distances(snap_limit_px=5) <= 5))
        self.assertGreater(distances(snap_limit_px=5).min(), 3)
        np.testing.assert_array_equal(distances(snap_limit_px=2), [0] * 4)
        np.testing.assert_array_equal(distances(snap=False, snap_limit_px=5), [0] * 4)
        for value in (-1, 0, True, "6", float("nan"), float("inf")):
            with self.assertRaisesRegex(ValueError, "entry: snap_limit_px"):
                distances(snap_limit_px=value)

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

    def test_camera_height_is_measured_from_the_ground_beneath_it(self):
        hill = np.array([[-60 + i % 5, i // 5, 9.0] for i in range(25)])
        self.assertEqual(solve.eye_ground(hill, [0, 0, 0, -58, 2, 15], 0), 9)
        self.assertEqual(solve.eye_ground(hill, [0, 0, 0, 80, 2, 15], 2), 2)  # too far from any return
        self.assertEqual(solve.eye_ground(np.empty((0, 3)), [0, 0, 0, 0, 0, 5], 1), 1)
        self.assertEqual([solve.eye_miss(h) for h in (-1, 1, 5.5, 12, 22)], [2, 0, 0, 0, 10])

    def test_gate_stops_at_an_unlikely_camera_height(self):
        with tempfile.TemporaryDirectory() as t, patch.object(gate, "outline", return_value=0.8):
            d = Path(t)
            cv2.imwrite(str(d / "photo-0.png"), np.zeros((320, 640, 3), np.uint8))
            for height, stops in ((5.5, False), (22.0, True), (-1.5, True)):
                why = []
                cams = {"photo-0": dict(median_px=4, eye_ft=height)}
                entry = gate.photo_checks(d, cams, [], why)["photo-0"]
                self.assertEqual(entry["eye_ft"], height)
                self.assertEqual(any("above the ground" in w for w in why), stops)

    def test_a_photo_can_say_how_high_it_was_taken(self):
        self.assertIsNone(solve.eye_range("photo-0", {}))
        self.assertEqual(solve.eye_range("photo-0", dict(eye_ft=[60, 100])), [60, 100])
        for bad in (80, [80], [100, 60], [60, "100"], [60, float("nan")], []):
            with self.assertRaises(SystemExit):
                solve.eye_range("photo-0", dict(eye_ft=bad))
        self.assertEqual([solve.eye_miss(h, [60, 100]) for h in (5.5, 80, 130)], [54.5, 0, 30])

        X = np.array([[-20, 12, 18], [-20, -12, 18], [20, -12, 18], [-20, 0, 30], [20, 0, 30], [-20, -12, 0], [-20, 12, 0]], float)
        C = np.array([-90.0, -45, 80])
        z = (X.mean(0) - C) / np.linalg.norm(X.mean(0) - C)
        x = np.cross(z, [0, 0, 1]) / np.linalg.norm(np.cross(z, [0, 0, 1]))
        cam = np.r_[cv2.Rodrigues(np.array([x, np.cross(z, x), z]))[0][:, 0], C, 1200.0]
        uv = solve.project(cam, X, (1600, 1200))[0]
        got = solve.camera(np.c_[uv, X].tolist(), [], 1200.0, (1600, 1200), 0.0, use_k1=False, eye=[60, 100])[0]
        self.assertAlmostEqual(got[5], 80, delta=0.5)

        reading = dict(marks=[[1, 2, "A.fl"]], eye_ft=[60, 100])
        self.assertEqual(apply.apply(dict(parts=[]), reading)["photos"]["photo-0"]["eye_ft"], [60, 100])
        with tempfile.TemporaryDirectory() as t, patch.object(gate, "outline", return_value=0.8):
            cv2.imwrite(str(Path(t) / "photo-0.png"), np.zeros((320, 640, 3), np.uint8))
            for height, stops in ((80, False), (5.5, True), (130, True)):
                why = []
                gate.photo_checks(Path(t), {"photo-0": dict(median_px=4, eye_ft=height, eye_range=[60, 100])}, [], why)
                self.assertEqual(any("not 60 to 100" in w for w in why), stops)

    def test_a_reading_can_use_other_photos(self):
        facts = dict(photos=[dict(file="photo-0.png", size=[1600, 1200]), dict(file="photo-1.png", size=[1024, 768])])
        main = dict(marks=[[1, 2, "A.fl"]], openings=[dict(on="front A", px=[[2, 2, 8, 9]])])
        other = dict(photo="photo-1", marks=[[130, 260, "A.fr"]], align=False, openings=[dict(on="right A", px=[[130, 130, 260, 260]])])
        reading = dict(main, more=[other])
        spec = apply.add_photos(apply.apply(dict(parts=[]), reading), reading, facts)
        self.assertEqual(list(spec["photos"]), ["photo-0", "photo-1"])
        k = 1024 / 1300  # the second sheet has its own scale
        self.assertEqual(spec["photos"]["photo-1"]["marks"], [[round(130 * k), round(260 * k), "A.fr"]])
        self.assertIs(spec["photos"]["photo-1"]["align"], False)
        self.assertEqual(spec["openings"][1]["photo"], "photo-1")
        self.assertEqual(spec["openings"][1]["px"], [[round(v * k) for v in (130, 130, 260, 260)]])
        self.assertEqual(other["marks"], [[130, 260, "A.fr"]])  # the reading itself is left alone
        self.assertEqual(reading["openings"], main["openings"])
        drawn = dict(spec, fill=False, corners={}, parts=[dict(type="mass", name="A", area=[-10, 10, -8, 8], top=20)])
        self.assertEqual({p["name"]: p["px"][0] for p in shorthand.expand(drawn, {}) if "px" in p},
                         {"front A window 1": "photo-0", "right A window 1": "photo-1"})
        for bad in ([dict(other, photo="photo-0")], [other, other], [dict(other, photo="photo-7")], [dict(other, paint=[])], [dict(other, marks=[])]):
            r = dict(main, more=bad)
            with self.assertRaises(SystemExit):
                apply.add_photos(apply.apply(dict(parts=[]), r), r, facts)

    def test_a_reader_can_hold_a_box_or_a_camera(self):
        held = [dict(type="window", name="held", wall="front", at=-20, px=["photo-0", 2, 2, 8, 9], snap=False)]
        boxes, pixels, stats = solve.snap_opening_boxes(held, {"held": [1, 3, 2, 5]}, {}, {}, {})
        self.assertEqual((boxes, pixels, stats["total"]), ({"held": [1, 3, 2, 5]}, {}, 0))
        spec = dict(corners={}, parts=[dict(type="mass", name="A", area=[-10, 10, -8, 8], top=20)],
                    openings=[dict(on="front A", px=[[2, 2, 8, 9], [12, 2, 18, 9]])],
                    windows={"front A window 2": dict(snap=False)})
        self.assertEqual([p.get("snap") for p in shorthand.expand(spec, {}) if p["type"] == "window"], [None, False])
        spec["openings"][0]["snap"] = False
        self.assertEqual([p.get("snap") for p in shorthand.expand(spec, {}) if p["type"] == "window"], [False, False])

        reading = dict(photo="photo-1", marks=[[1, 2, "A.fl"]])
        self.assertNotIn("align", apply.apply(dict(parts=[]), reading)["photos"]["photo-1"])
        self.assertIs(apply.apply(dict(parts=[]), dict(reading, align=False))["photos"]["photo-1"]["align"], False)

        cam = np.array([0, 0, 0, -60, 0, 6, 900], float)
        marks = [[10 * i, 20, -10, i, 15] for i in range(4)]
        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            cv2.imwrite(str(d / "photo-0.png"), np.zeros((120, 160, 3), np.uint8))
            (d / "facts.json").write_text(json.dumps(dict(photos=[dict(file="photo-0.png", size=[160, 120])])))
            (d / "survey.json").write_text(json.dumps(dict(ground={"front left": 0})))
            for align in (True, False):
                photo = dict(marks=marks, **({} if align else dict(align=False)))
                (d / "spec.json").write_text(json.dumps(dict(corners={}, parts=[], photos={"photo-0": photo})))
                with (patch.object(solve, "camera", return_value=(cam, np.zeros(4), 0.0)),
                      patch.object(solve, "_build_coarse_shell", return_value=([], [])),
                      patch.object(solve, "refine_camera_edges", return_value=(cam, {})) as refine,
                      contextlib.redirect_stdout(io.StringIO())):
                    solve.main(d, solve.AlignConfig.from_mode("all"))
                self.assertEqual(refine.called, align)  # a cached aligned camera is never reused for a held one
                self.assertEqual(json.loads((d / "solved.json").read_text())["cameras"]["photo-0"]["eye_ft"], 6)

    def test_door_lights_fit_the_original_glass(self):
        from walk_details import rounded_lights

        for key, name, width, count in (
            ((4544, "641-8", "4939c4ded215"), "front porch wall door 1", 4.17, 3),
            ((4544, "641-8", "4939c4ded215"), "front porch wall door 2", 4.16, 3),
            ((4636, "633-7", "814c583b1173"), "front door", 2.9, 1),
        ):
            door = build.box(-18.1, -17.88, 4, 4 + width, 3.4, 10).to_mesh().vert_properties
            v, f = rounded_lights(key, name, door, None)
            np.testing.assert_allclose(v.min(axis=0), door.min(axis=0))
            np.testing.assert_allclose(v.max(axis=0), door.max(axis=0))
            # A closed extrusion with one handle for each light.
            self.assertEqual(len(f), 2 * len(v) - 4 + 4 * count)
            inner = v[(v[:, 1] > 4.01) & (v[:, 1] < 3.99 + width)]
            self.assertTrue(len(inner) >= 26 * count)
            self.assertTrue(np.all(inner[:, 1:] > [4.4, 3.9]))
            self.assertTrue(np.all(inner[:, 1:] < [3.6 + width, 9.6]))
            self.assertIs(rounded_lights(key, "rear", door, None)[0], door)
            self.assertIs(rounded_lights((*key[:2], "old"), name, door, None)[0], door)

    def test_kenwood_rail_and_river_arch_returns(self):
        import walk_details as w

        deck = (4087, "693-23", "7f852033abd2")
        river = (4617, "628-21", "8e03bc49c3c5")
        for key in (deck, river, (4560, "642-15", "7078f79eaa5f")):
            for bad in ((-1, *key[1:]), (key[0], "other", key[2]), (*key[:2], "old")):
                self.assertEqual(list(w.entrance_edges(bad)), [])
            for _, item in w.entrance_edges(key):
                self.assertGreater(item.volume(), 0)
        rail = [item.to_mesh().vert_properties for _, item in w.entrance_edges(deck)]
        self.assertEqual(len(rail), 11)
        # One sloping rail and seven uprights between the two posts.
        points = np.vstack(rail)
        self.assertLess(points[:, 0].max(), -18.43)
        self.assertLess(points[:, 2].min(), .64)
        self.assertLess(rail[2][:, 1].max(), -15.9)
        self.assertGreater(rail[2][:, 1].max(), -16.3)
        for picket in rail[4:]:
            t = (picket[:, 1].mean() + 20.22) / 4.07
            self.assertAlmostEqual(picket[:, 2].max(), 3.45 + 2.94 * t, places=4)
        arches = [edge.to_mesh().vert_properties for _, edge in w.entrance_edges(river)][:12:4]
        self.assertEqual(len(arches), 3)
        for i, arch in enumerate(arches):
            # Spring at the columns, touch the beam and leave the arch open.
            center = 4.55 if not i else -27.4
            half = 3.1 if not i else 1.65
            span = arch[:, 1 if not i else 0] - center
            self.assertGreater(span.max(), half)
            self.assertLess(span.min(), -half)
            self.assertGreater(arch[:, 2].max(), 14.2)
            self.assertGreater(arch[np.abs(span) < .4, 2].min(), 13.93)

    def test_screen_and_fan_keep_their_lights_within_the_saved_glass(self):
        import walk_details as w

        # Probe from the street through each opening and through the solid rail.
        cases = [
            (w.FRANKLIN_SCREEN, "front door", (.65, 2.91, 1.68, 7.98),
             [(1.78, 6), (1.4, 2.76), (2.15, 2.76), (1.4, 4), (2.15, 4)], (1.78, 3)),
            (w.WILLOW_LIGHT, "front A door 1", (-7.5, -4.18, 2.02, 9.32),
             [(-5.84, 6), (-5.84, 8.3)], (-5.84, 8.0)),
            (w.COLUMBIA_STAIR, "front A door 1", (5.71, 8.63, 3.99, 10.55),
             [(y, z) for y in (6.54, 7.17, 7.8) for z in (9.1, 9.72)], (7.17, 9.45)),
            (w.WARREN_SHOP, "side door", (12.65, 15.1, .6, 6.9),
             [(13.875+y, z) for y, z in ((-.42, 5.8), (-.2, 6.02), (.2, 6.02), (.42, 5.8))],
             (13.875, 5.94)),
            (w.WARREN_SHOP, "shop door", (-11.4, -8.6, .6, 7.1), [(-10, 4)], (-10, 1.39)),
        ]
        for site, name, (a, b, base, top), cuts, solid in cases:
            corners = np.array([[-1., a, base], [-.78, b, top]])
            v, f = w.rounded_lights(site, name, corners, None)
            leaf = build.Manifold(build.Mesh(vert_properties=v, tri_verts=f))
            self.assertGreater(leaf.volume(), 0)
            for y, z in cuts + [solid]:
                probe = build.box(-1.2, -.5, y-.01, y+.01, z-.01, z+.01)
                self.assertEqual((leaf ^ probe).is_empty(), (y, z) != solid, (site, y, z))
            self.assertIs(w.rounded_lights(site, "other door", corners, None)[0], corners)
            for wrong in [(*site[:2], "other"), (site[0], "other", site[2]), (site[0]+1, *site[1:])]:
                self.assertIs(w.rounded_lights(wrong, name, corners, None)[0], corners)
                self.assertFalse(list(w.paired_woodwork(wrong)))

    def test_willow_ring_and_columbia_landings(self):
        import walk_details as w

        for name in ("front A window 2 frame", "front A window 2 casing"):
            v, f = w.paired_entry(w.WILLOW_LIGHT, name, None, None)
            ring = build.Manifold(build.Mesh(vert_properties=v, tri_verts=f))
            self.assertTrue((ring ^ build.box(-23, -21, -10.98, -10.1, 7.73, 8.11)).is_empty())
            self.assertGreater(ring.volume(), .05)
            self.assertEqual(len(v), 32)
        v, f = w.paired_entry(w.COLUMBIA_STAIR, "steps 2", None, None)
        np.testing.assert_allclose(np.unique(v[:, 2])[1:], np.linspace(.248, 2.6, 5), atol=.0001)
        self.assertAlmostEqual(v[:, 0].max(), 30.2, places=4)
        self.assertEqual(w.paired_entry(w.COLUMBIA_STAIR, "entry steps", None, None), (None, None))
        self.assertEqual(w.paired_entry(w.COLUMBIA_PAIR, "steps 2", None, None), (None, None))
        # The rear panel starts at the landing. There is clear space
        # over the steps and the two piers stay beside the street flight.
        wood = [piece for _, piece in w.paired_woodwork(w.COLUMBIA_STAIR)]
        self.assertTrue(any((piece ^ build.box(24.61, 24.68, -.3, 1.4, 2.6, 2.66)).volume() > 0
                            for piece in wood))
        for clear in [build.box(24.88, 30, -2, 2, 2.64, 9), build.box(-29, -24, 4.2, 10, 0, 11)]:
            self.assertTrue(all((piece ^ clear).is_empty() for piece in wood))

    def test_the_429_franklin_rail_stops_at_the_two_newels(self):
        import walk_details as w

        site = (5000, "558-1", "e0870f626974")
        self.assertTrue(w.omit_entry_part(site, "entry rail 1.2"))
        self.assertFalse(w.omit_entry_part(site, "entry rail 1.3"))
        self.assertFalse(w.omit_entry_part((5000, site[1], "other"), "entry rail 1.2"))
        span = np.array([[-17.75, -3.7, .515], [-14.7, 4.6, 1.905]])
        points, _ = w.paired_entry(site, "entry steps", span, None)
        np.testing.assert_allclose(points[:, 1], [-2.72, 1.8])
        np.testing.assert_array_equal(points[:, [0, 2]], span[:, [0, 2]])
        # Headroom over the porch and above the first tread.
        wood = list(w.paired_woodwork(site))
        empty = build.box(-18, -12.1, -2.19, 1.27, 2.61, 9.35)
        self.assertTrue(all((part ^ empty).is_empty() for paint, part in wood))
        for y in (-2.49, 1.57):
            post = build.box(-14.76, -14.67, y-.06, y+.06, 2.7, 5.7)
            self.assertTrue(any((piece ^ post).volume() > .03 for paint, piece in wood))

    def test_harvard_crossfall_stops_at_the_porch(self):
        import walk_details as w

        site = (5931, "453-1", "218885dcac99")
        points = np.array([[x, y, z] for x, z in [(-31.9, .394), (-28.9, 2.1)] for y in (-5.2, 3.9)])
        v, _ = w.paired_entry(site, "front steps", points, None)
        np.testing.assert_allclose(v[:, 2], [.259, .529, 2.1, 2.1], atol=.001)
        self.assertIs(w.paired_entry(site, "landing", points, None)[0], points)
        self.assertIs(w.paired_entry((5931, site[1], "other"), "front steps", points, None)[0], points)
        pane = np.array([[-25.1, -2, 2.1], [-24.88, .9, 8.6]])
        cut, _ = w.rounded_lights(site, "front door", pane, None)
        self.assertEqual(len(np.unique(cut[:, 2])), 4)
        self.assertTrue(np.allclose(np.unique(cut[:, 2]), [2.1, 5.09, 7.717, 8.6]))

    def test_hamlin_and_eighth_storm_lights_stay_inside_their_glass(self):
        import walk_details as w

        for site, name, axis, corners, count in [
            ((5352, "491-9", "66e7584118ea"), "back B door 1", 0, [[13.88, 5.33, 3.53], [14.1, 8.77, 10.81]], 1),
            ((5658, "472-8", "36cfdcdd88ce"), "entry door", 1, [[-6.92, 8.38, 3.45], [-3.79, 8.6, 9.7]], 2),
        ]:
            leaf = np.array(corners)
            points, faces = w.rounded_lights(site, name, leaf, None)
            np.testing.assert_allclose([points.min(0), points.max(0)], leaf, atol=.00001)
            inner = points[(points[:, 2] > leaf[0, 2]+.01) & (points[:, 2] < leaf[1, 2]-.01)]
            self.assertGreater(len(inner), 50)
            self.assertGreater(inner[:, 1-axis].min(), leaf[0, 1-axis]+.4)
            self.assertLess(inner[:, 1-axis].max(), leaf[1, 1-axis]-.4)
            self.assertLess(inner[:, 2].max(), leaf[1, 2]-.4)
            self.assertEqual(len(points) - len(faces)//2, 2 - 2 * count)
            self.assertIs(w.rounded_lights((site[0], "other", site[2]), name, leaf, None)[0], leaf)

    def test_the_hamlin_rail_keeps_the_whole_stair_open(self):
        import walk_details as w

        rail = [m for color, m in w.paired_woodwork(w.HAMLIN_SCREEN) if color == "#302f32"]
        self.assertGreater(len(rail), 4)
        passage = build.box(14.6, 21.2, 4.96, 9.14, 1., 10.23)
        self.assertTrue(all((part ^ passage).is_empty() for part in rail))
        for y in (4.834, 9.266):
            post = build.box(20.74, 20.79, y-.02, y+.02, .96, 1.01)
            self.assertTrue(any((m ^ post).volume() > .00005 for m in rail))
        self.assertFalse(list(w.paired_woodwork((*w.HAMLIN_SCREEN[:2], "other"))))

    def test_solid_leaves_drop_only_their_backing_panes(self):
        import walk_details as w

        for site, name in [
            ((4226, "689-8", "c6234b72ba90"), "front door"),
            *(((5735, "467-5", "dd0602ebd751"), f"unit {n} door") for n in range(1, 5)),
        ]:
            self.assertTrue(w.omit_entry_part(site, name + " glass"))
            self.assertFalse(w.omit_entry_part(site, name + " casing"))
            self.assertFalse(w.omit_entry_part(site, "front window glass"))
            corners = np.array([[-11, 1., .1], [-10.78, 4., 7.]])
            v, f = w.paired_entry(site, name, corners, None)
            self.assertEqual(len(f), 12)
            np.testing.assert_allclose([v.min(0), v.max(0)], corners)
            for wrong in [(site[0]+1, *site[1:]), (site[0], "other", site[2]), (*site[:2], "other")]:
                self.assertFalse(w.omit_entry_part(wrong, name + " glass"))
                self.assertIs(w.paired_entry(wrong, name, corners, None)[0], corners)
                self.assertFalse(list(w.paired_woodwork(wrong)))

    def test_pleasant_place_screen_reveals_only_the_existing_pane(self):
        import walk_details as w

        key = (4560, "642-15", "7078f79eaa5f")
        name = "front entry surround door 1"
        door = np.array([[-26.9, 4.02, .21], [-26.68, 7.29, 7.49]])
        points, faces = w.rounded_lights(key, name, door, None)
        self.assertEqual(len(points), 16)
        self.assertEqual(len(faces), 32)
        inner = points[(points[:, 1] > 4.03) & (points[:, 1] < 7.28)]
        np.testing.assert_allclose(inner.min(axis=0), [-26.9, 4.52, .92], atol=1e-5)
        np.testing.assert_allclose(inner.max(axis=0), [-26.68, 6.79, 6.99], atol=1e-5)
        self.assertTrue(np.all(inner[:, 1:] > [4.42, .71]))
        self.assertTrue(np.all(inner[:, 1:] < [6.89, 7.09]))
        self.assertIs(w.rounded_lights(key, "rear", door, None)[0], door)
        self.assertIs(w.rounded_lights((*key[:2], "old"), name, door, None)[0], door)

    def test_paired_porch_and_william_returns_are_versioned(self):
        import walk_details as w

        pair, william = (4544, "641-8", "4939c4ded215"), (4636, "633-7", "814c583b1173")
        for row, site, version in (pair, william):
            for bad in ((row + 1, site, version), (row, "other", version), (row, site, "old")):
                self.assertFalse(w.porch_profiles(*bad))
                self.assertFalse(list(w.entrance_edges(bad)))
                self.assertFalse(list(w.entrance_rails(*bad)))
        arches = w.porch_profiles(*pair)["arch corner"].vert_properties
        for mid in (3.05, -3.25):
            one = arches[abs(arches[:, 1] - mid) <= 3]
            np.testing.assert_allclose(one.min(axis=0), [-24.25, mid - 2.95, 11.1], atol=1e-5)
            np.testing.assert_allclose(one.max(axis=0), [-23.96, mid + 2.95, 13.29], atol=1e-5)
        self.assertEqual(len(list(w.entrance_edges(pair))), 15)
        edges = list(w.entrance_edges(william))
        bars = list(w.entrance_rails(*william))
        self.assertEqual(len(bars), 6)
        for i in range(2):
            cheek = edges[i][1].to_mesh().vert_properties
            foot = bars[i * 3 + 2].vert_properties
            self.assertGreater(foot[:, 1].min(), cheek[:, 1].min())
            self.assertLess(foot[:, 1].max(), cheek[:, 1].max())
            x = foot[:, 0].min()
            self.assertLess(foot[:, 2].min(), 1.49 + (x + 36.5) * 3.59 / 6.94)

    def test_dana_double_flight_follows_the_crossfall_below_a_level_porch(self):
        import walk_details as w

        key = (6654, "399-7", "6ccc1e35d711")
        for name, count, survey, grade in (
            ("front steps", 4, .7984, [.5284, 1.0684]),
            ("left porch steps", 5, .8069, [1.216, 1.216]),
            ("right porch steps", 5, .0826, [-.424, -.424]),
        ):
            z = np.repeat(np.linspace(3.3, survey, count+1), 2)
            v = np.column_stack((np.arange(len(z)), np.tile([-9.8, 8.2], count+1), z))
            original = v.copy()
            out, _ = w.secondary_flight(key, name, v, None)
            np.testing.assert_array_equal(v, original)
            np.testing.assert_array_equal(out[:, :2], v[:, :2])
            np.testing.assert_allclose(out[:, 2].reshape(-1, 2), np.linspace([3.3, 3.3], grade, count+1))
            self.assertIs(w.secondary_flight((*key[:2], "stale"), name, v, None)[0], v)
        posts = np.array([[-47, -9.6, .6], [-47, -9.6, 4.7]])
        np.testing.assert_allclose(w.secondary_flight(key, "step posts 3", posts, None)[0][:, 2], [.35, 4.7])
        self.assertIs(w.secondary_flight(key, "step posts 1", posts, None)[0], posts)

    def test_lower_tread_and_rail_ends_on_pleasant(self):
        import walk_details as w

        key = (4863, "604-1", "901b9552c321")
        tread, *rails = [piece.bounding_box() for _, piece in w.entrance_edges(key)]
        np.testing.assert_allclose(tread, [-25.57, -5.3, -.55, -24.64, 1.9, .6])
        self.assertEqual(len(rails), 4)
        for post, bar in zip(rails[::2], rails[1::2]):
            self.assertLess(post[2], tread[5])
            self.assertGreater(post[5], bar[2])
            self.assertGreater(bar[3], -24.2)
            self.assertTrue(tread[1] < post[1] < post[4] < tread[4])
        self.assertEqual(list(w.entrance_edges((*key[:2], "stale"))), [])

    def test_thorndike_recess_is_open_from_sill_to_head(self):
        import walk_details as w

        key = (5740, "458-33", "e3ffc321ee7b")
        for name, face, base, top in (
            ("A", -20, -4.38, 28),
            ("arched gable", -21.3, .9, 30),
            ("arched gable on 5", -21.3, -4.38, .9),
        ):
            panel = build.box(face, -15, -5.2, 5.2, base, top).to_mesh()
            v, f = panel.vert_properties, panel.tri_verts
            new_v, new_f = w.thorndike_entry(key, name, v, f)
            solid = build.Manifold(build.Mesh(vert_properties=new_v, tri_verts=new_f))
            self.assertGreater(solid.volume(), 0)
            self.assertAlmostEqual((solid ^ build.box(-22, -17.54, -4, 1.4, 0, 7.9)).volume(), 0)
            self.assertIs(w.thorndike_entry((*key[:2], "old"), name, v, f)[0], v)
        door = np.array([[-21.1, -3.78, .68], [-20.88, .46, 6.69]])
        for name in ("entry", "entry glass"):
            moved, _ = w.thorndike_entry(key, name, door, None)
            np.testing.assert_allclose(moved, [[-17.8, -3.42, 1.82], [-17.58, .82, 7.83]])
        self.assertIs(w.thorndike_entry(key, "entry post right", door, None)[0], door)
        nosings = [edge.bounding_box()[5] for color, edge in w.entrance_edges(key) if color == "#c4c0b4"]
        np.testing.assert_allclose(nosings, [1.212, 1.812])
        self.assertEqual(list(w.entrance_edges((5740, "other", key[2]))), [])

    def test_thorndike_recess_keeps_a_continuous_soffit_above_the_mansard_light(self):
        import walk_details as w

        key = (5740, "458-33", "e3ffc321ee7b")
        for i in range(3):
            self.assertFalse(w.porch_profiles(*key[:i], None, *key[i+1:]))
        arch = w.porch_profiles(*key)["arch band"]
        v = arch.vert_properties
        np.testing.assert_allclose(v.min(0), [-22.6, -5.2, 23])
        np.testing.assert_allclose(v.max(0), [-21.2, 5.2, 29.77])
        soffit = np.unique(v[(v[:, 1]**2 + (v[:, 2]-24.5)**2 < 4.21**2) & (v[:, 2] >= 24.5), 1:], axis=0)
        self.assertEqual(len(soffit), 33)
        np.testing.assert_allclose(soffit[:, 0]**2 + (soffit[:, 1]-24.5)**2, 4.2**2, atol=.00002)

    def test_thorndike_recess_neighbor_has_a_curved_sash_with_the_original_jambs(self):
        import walk_details as w

        v, f = w.thorndike_sash("attic frame", None, None)
        np.testing.assert_allclose(v.min(0), [-33.3, -2.82, 24.97])
        np.testing.assert_allclose(v.max(0), [-33.07, -.27, 30.21])
        self.assertTrue(np.allclose(v[v[:, 2] > 30.205, 1], -1.545))
        glass = np.array([[-33.16, -2.82, 24.97], [-33.03, -.27, 29.32]])
        new, _ = w.thorndike_sash("attic glass", glass, None)
        np.testing.assert_allclose(new-glass, [[0, 0, 0], [0, 0, .89]])
        self.assertIs(w.thorndike_sash("front glass", glass, None)[0], glass)
        self.assertEqual(glass[1, 2], 29.32)

    def test_kenwood_and_pleasant_keep_their_street_flights(self):
        from walk_details import secondary_flight

        faces = np.array([[0, 1, 2]])
        for key, name, count, scan, lawn in (
            ((4087, "693-23", "7f852033abd2"), "steps 1", 5, -.572, -.03),
            ((4578, "642-7", "f10cbb55887e"), "steps 2", 3, .883, .48),
        ):
            v = np.column_stack([np.arange(count + 1), np.ones(count + 1), np.linspace(2.6, scan, count + 1)])
            original = v.copy()
            draw, f = secondary_flight(key, name, v, faces)
            self.assertIs(f, faces)
            np.testing.assert_array_equal(v, original)
            np.testing.assert_array_equal(draw[:, :2], v[:, :2])
            np.testing.assert_allclose(draw[:, 2], np.linspace(2.6, lawn, count + 1))
            self.assertIs(secondary_flight(key, "entry steps", v, faces)[0], v)
            self.assertIs(secondary_flight((*key[:2], "later"), name, v, faces)[0], v)

    def test_pleasant_oval_keeps_the_original_glass_and_frame(self):
        import walk_details as w
        from shapely.geometry import Polygon
        from shapely.ops import unary_union

        key, name = w.PLEASANT_OVAL, "front A door 1"
        a, b, low, top = 6.58, 9.25, 3.49, 10.29
        door = np.array([[-23.7, a, low], [-23.48, b, top]])
        plain = build.outline([(a, low), (b, low), (b, top), (a, top)])
        hole = plain - w.glazed_leaf(key, a, b, low, top)
        u, z, v, h = hole.bounds()
        self.assertTrue(a + .4 < u < v < b - .4 and low + .5 < z < h < top - .4)
        self.assertAlmostEqual(hole.area(), np.pi * .56 * 1.49, delta=.03)
        verts, faces = w.rounded_lights(key, name, door, None)
        np.testing.assert_allclose([verts.min(axis=0), verts.max(axis=0)], door, atol=.00001)
        pieces = list(w.entrance_joinery(*key, name, verts))
        self.assertEqual(len(pieces), 8)
        # Project the actual faces. The raised oval surrounds the pane.
        opening = Polygon(hole.to_polygons()[0]).buffer(-.001)
        for points, indices in [(verts, faces), *((p, i) for _, p, i in pieces)]:
            projected = (Polygon(t) for t in points[indices][:, :, 1:])
            surface = unary_union([t for t in projected if t.area > 0])
            self.assertTrue(surface.disjoint(opening))
        for other, part in [(key, "front A door 2"), (key, "rear"),
                            ((0, *key[1:]), name), ((key[0], "", key[2]), name),
                            ((*key[:2], "changed"), name)]:
            self.assertIs(w.rounded_lights(other, part, door, None)[0], door)
            self.assertEqual(list(w.entrance_joinery(*other, part, door)), [])

    def test_front_and_side_door_lights_fit_over_the_existing_glass(self):
        import walk_details as w

        for key, name, a, b, bottom, top, count in (
            (w.WESTERN_ARCH, "entry door left", 6.75, 9, 2.85, 9.45, 2),
            (w.WESTERN_ARCH, "entry door right", 3.15, 5.45, 2.85, 9.45, 3),
            (w.WESTERN_PAIR, "entry door 1", 1, 4.4, 2.6, 9.4, 2),
            (w.WESTERN_PAIR, "entry door 2", -4.1, -.9, 2.6, 9.4, 2),
            (w.GILMORE_BAY, "entry door", 5.2, 8.2, 3.85, 10.6, 6),
            (w.JAY_BAY, "front A door 1", -.46, 2.45, 5.14, 11.78, 2),
            (w.JAY_BAY, "front A door 2", -3.57, -.75, 5.05, 11.81, 2),
            (w.HOWARD_BAY, "side entry door", -13.4, -10.8, 3., 10., 1),
            (w.CLINTON_PORCH, "front door", -5.89, -2.42, 4.6, 11.73, 2),
        ):
            plain = build.outline([(a, bottom), (b, bottom), (b, top), (a, top)])
            sheet = w.street_lights(key, name, plain, a, b, bottom, top)
            self.assertEqual(len(sheet.to_polygons()), count + 1)
            u, z, v, h = (plain - sheet).bounds()
            self.assertTrue(a + .4 < u < v < b - .4 and bottom + .5 < z < h < top - .4)
            old = np.array([[0., a, bottom], [.22, b, top]])
            verts, faces = w.rounded_lights(key, name, old, None)
            self.assertGreater(len(faces), 12)
            np.testing.assert_allclose([verts.min(axis=0), verts.max(axis=0)], old, atol=1e-5)
            self.assertIs(w.rounded_lights(key, "other door", old, None)[0], old)
            row, city, version = key
            for stale in ((row+1, city, version), (row, "other", version), (row, city, "older")):
                self.assertIs(w.rounded_lights(stale, name, old, None)[0], old)

    def test_gilmore_western_and_auburn_heads_keep_their_spring_points(self):
        import walk_details as w

        for key, name, a, b, low, peak in (
            (w.GILMORE_BAY, "entry arch", 1.99, 9.01, 8.85, 11.35),
            (w.WESTERN_ARCH, "entry arch", 2.34, 9.01, 7, 11),
            (w.AUBURN_GABLE, "arch stones", -5.35, 4.45, 10.395, 14.105),
            (w.AUBURN_GABLE, "fanlight frame", -3.8, 2.9, 10.395, 12.405),
            (w.AUBURN_GABLE, "fanlight glass", -3.4, 2.5, 10.595, 12.155),
        ):
            mesh = w.porch_profiles(*key)[name]
            self.assertGreater(len(mesh.tri_verts), 60)
            yz = mesh.vert_properties[:, 1:]
            np.testing.assert_allclose([yz.min(axis=0), yz.max(axis=0)], [[a, low], [b, peak]], atol=1e-5)
            np.testing.assert_allclose(sorted(set(yz[np.isclose(yz[:, 1], low), 0])), [a, b], atol=1e-5)
            self.assertEqual(w.porch_profiles(*key[:2], "older"), {})

    def test_auburn_side_stairs_end_at_the_two_different_grades(self):
        import walk_details as w

        old = np.array([[27., 13., -2.], [34., 17., 1.9]])
        for name, base, rises, start, run in (
            ("steps 1", .35, 5, 16.2, .875),
            ("steps 2", .7, 4, -14.9, -1.),
        ):
            v, f = w.secondary_flight(w.AUBURN_GABLE, name, old, None)
            self.assertEqual(len(f), 2*len(v)-4)
            self.assertEqual(len(np.unique(v[:, 2])), rises)
            np.testing.assert_allclose(v[:, 2].min(), -2.)
            for i in range(1, rises):
                tread = v[np.isclose(v[:, 2], 2.6-(2.6-base)*i/rises)]
                edge = np.max if run > 0 else np.min
                self.assertAlmostEqual(float(edge(tread[:, 1])), start + run*i, places=5)
            self.assertIs(w.secondary_flight((*w.AUBURN_GABLE[:2], "other"), name, old, None)[0], old)
        self.assertIs(w.secondary_flight(w.AUBURN_GABLE, "steps 3", old, None)[0], old)

    def test_howard_bay_retains_two_high_lights_and_the_angled_sash(self):
        import walk_details as w

        parts = list(w.howard_porch())
        trim = [p for paint, p in parts if paint != "glass"]
        glass = [p for paint, p in parts if paint == "glass"]
        self.assertEqual(len(glass), 3)
        for i, solid in enumerate(glass):
            mesh = solid.to_mesh()
            v, f = mesh.vert_properties, mesh.tri_verts
            x, y, z, u, d, width, height = w.pane(v, f, np.zeros(2))
            if i < 2:
                np.testing.assert_allclose([x, y, z, u, d], [-30.664, (9.92, 5.84)[i], 7.419, -1, 0], atol=1e-5)
            else:
                np.testing.assert_allclose([u, d], [-1/np.sqrt(2), 1/np.sqrt(2)], atol=1e-5)
            # A clear sight line through the top of each leaf and
            # both halves of the diagonal return, past the cross rail.
            for fraction in ([.5] if i < 2 else [.25, .75]):
                mid = np.array([x, y, z+height*fraction])
                for t in (-.32, 0, .32):
                    probe = mid+width*t*np.array([-d, u, 0.])
                    view = build.hull([probe + np.array([s*u+dx, s*d+dy, dz])
                                       for s in (.002, 1.) for dx in (-.01, .01)
                                       for dy in (-.01, .01) for dz in (-.01, .01)])
                    self.assertTrue(all((part ^ view).is_empty() for part in trim))

    def test_howard_stair_descends_beside_the_solid_screen(self):
        import walk_details as w

        old = np.array([[-40.5, -10.5, -2.8], [-37.6, -5.2, 2.44]])
        v, f = w.secondary_flight(w.HOWARD_PANELS, "entry steps", old, None)
        self.assertEqual(len(f), 2*len(v)-4)
        self.assertGreater(v[:, 0].min(), -37.2)
        for i in range(1, 5):
            tread = v[np.isclose(v[:, 2], 3.1-.488*i)]
            self.assertAlmostEqual(float(tread[:, 1].max()), -3.9+1.14*i, places=5)
        stale = (*w.HOWARD_PANELS[:2], "stale")
        self.assertIs(w.secondary_flight(stale, "entry steps", old, None)[0], old)
        self.assertIs(w.secondary_flight(w.HOWARD_PANELS, "entry floor", old, None)[0], old)

    def test_soden_landing_changes_only_the_right_return_and_door_foot(self):
        from walk_details import soden_landing

        deck = np.array([[0., 0., -1.], [1., 1., 1.35]])
        post = np.array([[0., 0., 1.35], [1., 1., 9.]])
        np.testing.assert_allclose(soden_landing("right landing", deck)[:, 2], [-1., .265])
        for piece in ("right door", "right door casing", "right hood post 1", "right hood post 2"):
            np.testing.assert_allclose(soden_landing(piece, post)[:, 2], [.265, 9.])
        self.assertIs(soden_landing("left landing", deck), deck)
        self.assertIs(soden_landing("right door glass", post), post)

    def test_callender_ramp_turns_are_level_and_clear_of_ironwork(self):
        from walk_details import callender_ramp, callender_frame

        pieces = [piece for _, piece in callender_ramp()]
        self.assertEqual(len(build.total(pieces).decompose()), 1)
        for i, y, z in ((0, 28.6, .227), (0, 9.3, 1.36), (1, 9.3, 1.36),
                        (1, 39.7, 3.13), (2, 39.7, 3.13), (2, 9.1, 5.)):
            v = pieces[i].to_mesh().vert_properties
            self.assertAlmostEqual(float(v[np.isclose(v[:, 1], y), 2].max()), z, places=5)
        rails = build.total(pieces[3:])
        for x, u, y, v, z in ((-65.2, -58.6, 9.7, 13.4, 1.36), (-61.85, -53.55, 35.2, 39.2, 3.13)):
            clear = build.box(x, u, y, v, z+.01, z+3.1)
            self.assertTrue((rails ^ clear).is_empty())
        for a, b, z, t in ((11.95, 17.24, 7.8, 14.38), (29.32, 34.75, 7.02, 14.22)):
            old = np.array([[-53.3, a, z], [-53.07, b, t]])
            frame, faces = callender_frame(old)
            np.testing.assert_allclose([frame.min(axis=0), frame.max(axis=0)], old, atol=1e-5)
            # One closed frame with nine lights has Euler characteristic -16.
            self.assertEqual(len(frame) - len(faces)//2, -16)

    def test_fifth_and_gore_and_both_entrance_screens(self):
        import walk_details as w

        # Intersect each leaf through its lights and the intervening rails.
        cases = [
            (w.GORE_LIGHTS, "front A door 1", (-7.71, -4.72, .57, 7.65),
             [(-6.762, 6.5), (-5.668, 6.5)], (-6.215, 6.5)),
            (w.FIFTH_FAN, "front door", (6.35, 9.37, .36, 7.01),
             [(7.86+y, z) for y, z in ((-.64, 5.65), (-.24, 5.97), (.24, 5.97), (.64, 5.65))],
             (7.86, 5.93)),
            (w.WEBSTER_SCREENS, "front door left", (7, 9.9, 3.95, 10.8), [(8.45, 8)], (8.45, 6.77)),
            (w.WEBSTER_SCREENS, "front door right", (3.4, 6.3, 3.95, 10.8), [(4.85, 8)], (4.85, 6.77)),
            (w.PLEASANT_DRIVE, "entry door", (-8.85, -5.95, 3, 9.75), [(-7.4, 6), (-7.4, 8)], (-7.4, 7.57)),
        ]
        for site, name, (a, b, low, top), lights, rail in cases:
            side = site == w.PLEASANT_DRIVE
            corners = np.array([[a, -1., low], [b, -.78, top]])
            if not side:
                corners = corners[:, [1, 0, 2]]
            v, f = w.rounded_lights(site, name, corners, None)
            leaf = build.Manifold(build.Mesh(vert_properties=v, tri_verts=f))
            self.assertGreater(leaf.volume(), 0)
            for y, z in lights + [rail]:
                axis = (y-.01, y+.01)
                bounds = (*axis, -1.2, -.5) if side else (-1.2, -.5, *axis)
                probe = build.box(*bounds, z-.01, z+.01)
                self.assertEqual((leaf ^ probe).is_empty(), (y, z) != rail, (site, y, z))
            self.assertIs(w.rounded_lights(site, "other door", corners, None)[0], corners)
            self.assertTrue(list(w.paired_woodwork(site)))
            for wrong in [(*site[:2], "old"), (site[0], "other", site[2]), (site[0]+1, *site[1:])]:
                self.assertIs(w.rounded_lights(wrong, name, corners, None)[0], corners)
                self.assertFalse(list(w.paired_woodwork(wrong)))

    def test_paired_lights_are_inside_the_measured_backs(self):
        import walk_details as w

        for key, leaves, holes, fittings in (
            (w.WINDSOR_OVALS, [(1.64, 4.34, 5.22, 11.17), (-3.64, -1.18, 5.05, 11.32)], 1, 3),
            (w.THORNDIKE_FANS, [(.34, 2.84, 3.82, 11.08), (-2.64, -.27, 3.39, 11.02)], 4, 11),
        ):
            row, city, version = key
            for i, (a, b, low, top) in enumerate(leaves, 1):
                name = f"front A door {i}"
                sheet = w.glazed_leaf(key, a, b, low, top)
                self.assertEqual(len(sheet.to_polygons()), holes + 1)
                plain = build.outline([(a, low), (b, low), (b, top), (a, top)])
                light = plain - sheet
                u, z, v, h = light.bounds()
                self.assertGreater(light.area(), 1)
                self.assertTrue(a + .4 < u < v < b - .4 and low + .5 < z < h < top - .4)
                original = np.array([[0., a, low], [.22, b, top]])
                verts, faces = w.rounded_lights(key, name, original, None)
                self.assertGreater(len(faces), 12)
                np.testing.assert_allclose([verts.min(axis=0), verts.max(axis=0)], original, atol=.00001)
                trim = list(w.entrance_joinery(*key, name, original))
                self.assertEqual(len(trim), fittings)
                for _, vertex, _ in trim:
                    self.assertLess(vertex[:, 0].min(), 0)
                    self.assertGreater(vertex[:, 0].max(), 0)
                    # No plate, overlay or raised oval covers a light.
                    from shapely.geometry import MultiPoint
                    if key == w.WINDSOR_OVALS and len(vertex) > 8:
                        # The convex hull fills the oval, so check the actual inside edge.
                        y, z = vertex[:, 1:].T
                        self.assertTrue(np.all(((y - (a + b)/2)/.54)**2 + ((z - top + 2.34)/1.56)**2 > 1))
                    else:
                        self.assertTrue(all(MultiPoint(vertex[:, 1:]).convex_hull.disjoint(Polygon(p))
                                            for p in light.to_polygons()))
                for other in ((0, city, version), (row, "", version), (row, city, "changed")):
                    self.assertIs(w.rounded_lights(other, name, original, None)[0], original)
                    self.assertEqual(list(w.entrance_joinery(*other, name, original)), [])
                self.assertIs(w.rounded_lights(key, "side door", original, None)[0], original)

    def test_porch_iron_connects_to_the_two_uprights(self):
        import walk_details as w

        for key, name, width, count in (
            (w.SECKEL_CANOPY, "porch post 3", .4, 18),
            (w.WINDSOR_OVALS, "porch posts 4", .45, 16),
        ):
            row, city, version = key
            post = np.array([[0., -width/2, 3.], [width, width/2, 11.]])
            members = list(w.iron_pier(key, name, post))
            self.assertEqual(len(members), count)
            union = build.total(members)
            self.assertEqual(len(union.decompose()), 1)
            self.assertGreater(union.volume(), 0)
            self.assertLess(union.volume(), width * width * 8 / 3)
            self.assertTrue(union.bounding_box()[2] <= 3 and union.bounding_box()[5] >= 11)
            self.assertEqual(list(w.iron_pier(key, "porch posts 5", post)), [])
            for other in ((0, city, version), (row, "", version), (row, city, "changed")):
                self.assertEqual(list(w.iron_pier(other, name, post)), [])

    def test_side_flights_keep_their_own_landings_and_runs(self):
        import walk_details as w

        for key, name, landing, old, new in (
            (w.SECKEL_CANOPY, "steps 1", 2.94, 1.06, .32),
            (w.WINDSOR_OVALS, "bottom court steps", 4.57, .44, -.29),
            (w.THORNDIKE_FANS, "stoop foot", 3.1, 1.92, 1.1),
        ):
            row, city, version = key
            points = np.array([[0., 0., -3.], [1., 2., old], [2., 5., landing]])
            v, f = w.secondary_flight(key, name, points, None)
            if key == w.THORNDIKE_FANS:
                self.assertGreater(len(f), 12)
                np.testing.assert_allclose(np.unique(v[:, 2]), [-3, new + 2/3, landing - 2/3], atol=.00001)
                np.testing.assert_allclose(np.unique(v[:, 1]), [-16.96, -16.10, -15.04], atol=.00001)
                np.testing.assert_allclose(np.unique(v[:, 0]), [10.9, 14.8], atol=.00001)
            else:
                np.testing.assert_allclose(v[:, :2], points[:, :2])
                np.testing.assert_allclose(v[1:, 2], [new, landing])
            self.assertEqual(points[1, 2], old)
            self.assertIs(w.secondary_flight(key, "porch steps", points, None)[0], points)
            for other in ((0, city, version), (row, "", version), (row, city, "changed")):
                self.assertIs(w.secondary_flight(other, name, points, None)[0], points)

    def test_photo_hoods_and_porch_details_check_all_three_identifiers(self):
        from walk_details import porch_woodwork

        for row, city, version, count in (
            (4179, "689-7", "9f53295b00dc", 2),
            (4580, "646-4", "29560ad575ed", 10),
            (4651, "623-3", "bd1528be1461", 15),
            (4699, "630-12", "8ee4d12da936", 3),
            (4705, "630-10", "bd7a55f726ca", 12),
            (4857, "553-43", "7e04af25eaf2", 171),
            (4860, "578-29", "47376d7d4eec", 20),
            (4911, "553-15", "34c2a9d10309", 6),
            (4934, "578-17", "fa4bf2a5fe14", 36),
            (4944, "558-24", "12b3eab0c0ec", 3),
            (3940, "704-32", "68c41bd3c662", 7),
            (5705, "465-28", "95efc0a19dd5", 10),
            (5331, "462-33", "da723ae02105", 101),
            (6137, "449-5", "ea09a1f73e1f", 40),
            (6499, "418-11", "5945759eeb58", 39),
            (6826, "392-10", "b9378f14ca4d", 42),
            (6924, "381-13", "45f85c698c6a", 12),
            (5351, "504-16", "424cba544094", 12),
            (6073, "435-8", "04455d1b8148", 38),
            (6097, "418-23", "04efb06765a9", 15),
            (6209, "435-2", "86f75030e963", 9),
            (6239, "411-16", "c4afc3c9f7be", 18),
            (6328, "412-28", "f5409316f993", 4),
            (6735, "403-11", "ee30a7d73520", 29),
            (6898, "361-28", "5ba9fd8c91ef", 1),
            (6945, "381-12", "7dc255ff9dde", 10),
        ):
            pieces = list(porch_woodwork((row, city, version)))
            self.assertEqual(len(pieces), count)
            self.assertTrue(all(piece.volume() > 0 for _, piece in pieces))
            for other in ((0, city, version), (row, "other", version), (row, city, "changed")):
                self.assertEqual(list(porch_woodwork(other)), [])

    def test_medeiros_brackets_and_meters_leave_the_side_entry_clear(self):
        import walk_details as w

        pair = w.medeiros_brackets()
        # Two triangular braces, one pierced light in each.
        self.assertEqual(len(pair.vert_properties) - len(pair.tri_verts)//2, 0)
        np.testing.assert_allclose(pair.vert_properties.min(axis=0), [-1.975, 13.1, 6.2], atol=1e-5)
        np.testing.assert_allclose(pair.vert_properties.max(axis=0), [8.275, 15.2, 8.6], atol=1e-5)
        pieces = list(w.porch_woodwork(w.MEDEIROS_REAR))
        meters = [piece.bounding_box() for paint, piece in pieces if paint == "#5e605d"]
        self.assertEqual(len(meters), 6)
        for x, y, z, u, v, a in meters:
            self.assertTrue(x < -32.2 < u and 6.1 < y < v < 10.6 and 2.9 < z < a < 3.8)
        door = build.box(1.41, 4.69, 12.8, 15.7, .61, 7.3)
        self.assertTrue(all((part ^ door).is_empty() for _, part in pieces))

    def test_marcella_steps_keep_the_flight_between_the_handrails(self):
        import walk_details as w

        treads = [piece for paint, piece in w.porch_woodwork(w.MEDEIROS_BAY) if paint == "#a09a90"]
        rails = [piece for paint, piece in w.porch_woodwork(w.MEDEIROS_BAY) if paint == "#3d3834"]
        self.assertEqual(len(treads), 5)
        self.assertEqual(len(rails), 4)
        np.testing.assert_allclose([step.bounding_box()[5] for step in treads],
                                   np.linspace(3.46, .49, 6)[:-1], atol=1e-5)
        gap = build.box(14.8, 18.1, -25.9, -21.54, .49, 6.3)
        self.assertTrue(all((bar ^ gap).is_empty() for bar in rails))
        self.assertEqual(len(build.total(treads + rails).decompose()), 1)

    def test_willow_and_carlisle_ironwork_meets_only_its_own_posts(self):
        import walk_details as w

        willow = [s for c, s in w.porch_woodwork(w.WILLOW_PORCH) if c == "#323339"]
        self.assertEqual(len(willow), 8)
        self.assertEqual(len(build.total(willow).decompose()), 2)
        for y in (5.98, 12.56):
            post = build.box(-48.28, -47.53, y-.025, y+.025, 3.5, 11)
            self.assertEqual(sum((s ^ post).volume() > 0 for s in willow), 3)
        middle = build.total([s for c, s in w.porch_woodwork(w.CARLISLE_FOUR) if c == "#3a3537"])
        self.assertEqual(len(middle.decompose()), 1)
        x, y, z, a, b, h = middle.bounding_box()
        self.assertTrue(-1.45 < y < b < -.3 and -31.5 < x < -27.6 < a and z < .64 < 3 < h)

    def test_windsor_sash_bars_leave_both_door_lights_open(self):
        from walk_details import porch_woodwork

        bars = [piece.bounding_box() for paint, piece in porch_woodwork((6499, "418-11", "5945759eeb58"))
                if paint == "#582628"]
        for a, b, low, high in ((2.61, 5.61, 5.237, 10.01), (-5.29, -2.43, 5.413, 9.96)):
            frame = [bb for bb in bars if a < (bb[1] + bb[4])/2 < b]
            self.assertEqual(len(frame), 7)
            for u in (.125, .375, .625, .875):
                for v in (.1, .3, .5, .7, .9):
                    y, z = a + u*(b-a), low + v*(high-low)
                    self.assertFalse(any(y0 <= y <= y1 and z0 <= z <= z1 for _, y0, z0, _, y1, z1 in frame))
            self.assertTrue(all(x0 < -22.76 < x1 for x0, _, _, x1, _, _ in frame))

    def test_pleasant_and_gilmore_entry_detail_stays_with_its_drawing(self):
        import walk_details as w

        garden = (4578, "642-7", "77ab0d70c72a")
        for key, count in ((garden, 26), ((4593, "642-2", "4038075c3131"), 11),
                           ((4730, "623-14", "207914414d6e"), 11), ((4659, "630-31", "f98e0903c10a"), 5)):
            edges = list(w.entrance_edges(key))
            self.assertEqual(len(edges), count)
            self.assertTrue(all(piece.volume() > 0 for _, piece in edges))
            for bad in ((*key[:2], "old"), (key[0], "other", key[2]), (key[0] + 1, *key[1:])):
                self.assertFalse(list(w.entrance_edges(bad)))
        door = np.array([[-18.25, .52, 2.52], [-18.03, 2.93, 9.07]])
        points, faces = w.rounded_lights(garden, "entry door", door, None)
        inner = points[(points[:, 1] > .53) & (points[:, 1] < 2.92)]
        self.assertEqual(len(faces), 32)
        np.testing.assert_allclose(inner.min(axis=0), [-18.25, 1.02, 3.23], atol=1e-5)
        np.testing.assert_allclose(inner.max(axis=0), [-18.03, 2.43, 8.57], atol=1e-5)
        self.assertIs(w.rounded_lights(garden, "garden door", door, None)[0], door)

    def test_pleasant_roof_lights_and_later_arrays_follow_their_planes(self):
        from walk_details import pleasant_roofs

        wing = (4730, "623-14", "207914414d6e")
        garden = (4578, "642-7", "77ab0d70c72a")
        for key, lights in ((wing, 4), (garden, 2)):
            parts = list(pleasant_roofs(key))
            self.assertEqual(len(parts), 46)
            self.assertEqual(sum(color == "#68838c" for color, _ in parts), lights)
            bounds = []
            for i in range(0, len(parts), 2):
                rim, top = (parts[j][1] for j in (i, i + 1))
                self.assertGreater(top.volume(), 0)
                self.assertGreater((rim ^ top).volume(), 0)
                x, y, _, u, v, _ = rim.bounding_box()
                for a, b, c, d in bounds:
                    self.assertTrue(u <= a or c <= x or v <= b or d <= y)
                bounds.append((x, y, u, v))
                if key == wing:
                    a, b, h = 0, 0, 25.25
                elif x > 18:
                    a, b, h = -.273, 0, 17.88
                elif y > 9:
                    a, b, h = (.6, 0, 31.35) if x < -6.25 else (-.6, 0, 23.85)
                else:
                    a, b, h = (0, .445, 28.86) if y < -3 else (0, -.445, 26.26)
                X, Y, Z = rim.to_mesh().vert_properties[:, :3].T
                gap = Z - (a * X + b * Y + h)
                self.assertAlmostEqual(float(gap.min()), -.04, places=4)
                self.assertAlmostEqual(float(gap.max()), .35 if parts[i + 1][0] == "#68838c" else .145, places=4)
            for other in ((key[0], "other", key[2]), (key[0] + 1, *key[1:]), (*key[:2], "later")):
                self.assertEqual(list(pleasant_roofs(other)), [])
        self.assertEqual(list(pleasant_roofs((4730, "623-14", "31d738ece952"))), [])
        self.assertEqual(list(pleasant_roofs((4578, "642-7", "f10cbb55887e"))), [])

    def test_pleasant_yard_stair_meets_the_court_without_moving_the_front(self):
        from walk_details import secondary_flight

        key = (4593, "642-2", "4038075c3131")
        v = np.array([[17.14, -8.34, .44], [20.08, -8.34, .44 + 3.28 / 6], [20.08, -3.73, 3.72]])
        stair, _ = secondary_flight(key, "yard steps", v, None)
        np.testing.assert_array_equal(stair[:, :2], v[:, :2])
        np.testing.assert_allclose(stair[:, 2], [.15, .15 + 3.57 / 6, 3.72])
        for k in ((4594, *key[1:]), (4593, "other", key[2]), (*key[:2], "later")):
            self.assertIs(secondary_flight(k, "yard steps", v, None)[0], v)
        self.assertIs(secondary_flight(key, "stone stair", v, None)[0], v)

    def test_pleasant_wing_step_count_preserves_the_run(self):
        from walk_details import secondary_flight

        key = (4730, "623-14", "31d738ece952")
        v = np.array([[-8.4, 13.9, -2.493], [-4.2, 17.2, 4.568]])
        stair, faces = secondary_flight(key, "side steps", v, None)
        np.testing.assert_allclose(stair.min(axis=0), [-10, 13.9, -2.493])
        np.testing.assert_allclose(stair.max(axis=0), [-4.2, 17.2, 5.2 - 4.97 / 8])
        for i in range(1, 8):
            tread = stair[np.isclose(stair[:, 2], 5.2 - 4.97 * i / 8)]
            self.assertAlmostEqual(float(tread[:, 0].min()), -4.4 - .8 * i, places=5)
        self.assertEqual(len(faces), 2 * len(stair) - 4)
        repair, triangles = secondary_flight((4730, "623-14", "207914414d6e"), "side steps", v, None)
        np.testing.assert_array_equal(repair, stair)
        np.testing.assert_array_equal(triangles, faces)
        for k in ((4730, "623-14", "later"), (4730, "other", key[2]), (4731, *key[1:])):
            self.assertIs(secondary_flight(k, "side steps", v, None)[0], v)
        self.assertIs(secondary_flight(key, "front steps", v, None)[0], v)

    def test_green_passage_fits_four_rear_flights_and_leaves_the_street_unchanged(self):
        from walk_details import GREEN_PASSAGE, secondary_flight

        for side, start, end, grade, corner, old in [
            ("left", 29.9, 34.85, -.634, -.533, .2336),
            ("right", -35.35, -30.4, -.546, -.491, .1019),
        ]:
            vertices = np.array([[35.3, start, -2.05], [38.4, end, 3.1]])
            name = "rear " + side + " porch steps"
            v, f = secondary_flight(GREEN_PASSAGE, name, vertices, None)
            np.testing.assert_allclose(v.min(0), vertices[0], atol=1e-5)
            np.testing.assert_allclose(v.max(0)[:2], vertices[1, :2])
            np.testing.assert_allclose(np.unique(v[:, 2])[1:], np.linspace(grade, 3.7, 8)[1:-1])
            self.assertTrue(len(f))
            foot = v[v[:, 1].argmax() if side == "left" else v[:, 1].argmin(), 1]
            self.assertAlmostEqual(v[np.isclose(v[:, 1], foot), 2].max(), grade + (3.7 - grade) / 7, places=5)
            for key in ((4971, "558-22", "changed"), (4971, "another", GREEN_PASSAGE[2])):
                self.assertIs(secondary_flight(key, name, vertices, None)[0], vertices)
            for part in (side + " porch steps", "rear " + side + " porch floor"):
                self.assertIs(secondary_flight(GREEN_PASSAGE, part, vertices, None)[0], vertices)
            vertices[:, 2] = [3.45, old]
            name = "rear " + side + " corner porch steps"
            fitted, _ = secondary_flight(GREEN_PASSAGE, name, vertices, None)
            np.testing.assert_array_equal(fitted[:, :2], vertices[:, :2])
            np.testing.assert_allclose(fitted[:, 2], [3.45, corner])

    def test_garden_flights_keep_the_landings_and_handrail_heights(self):
        from walk_details import GARDEN_FLIGHTS, garden_grade

        checked = []
        for (row, city, digest), flights in GARDEN_FLIGHTS.items():
            self.assertNotIn((row, city, "other"), GARDEN_FLIGHTS)
            self.assertNotIn((row, "other", digest), GARDEN_FLIGHTS)
            for steps, rails, feet, axis, start, end, count, landing, foot, grade in flights:
                checked.append(row)
                t = np.linspace(0, 1, count)
                edges = np.zeros((count, 3))
                edges[:, axis] = start + t * (end - start)
                edges[:, 2] = np.linspace(landing, foot, count + 1)[:-1]
                original = edges.copy()
                drawn = garden_grade(flights, steps, edges)
                np.testing.assert_array_equal(edges, original)
                np.testing.assert_array_equal(drawn[:, :2], original[:, :2])
                np.testing.assert_allclose(drawn[:, 2], np.linspace(landing, grade, count + 1)[:-1])
                self.assertTrue(.45 < (landing - grade) / count < .70)
                for rail in rails:
                    bar = garden_grade(flights, rail + " 1", edges + [0, 0, 3])
                    np.testing.assert_allclose(bar, drawn + [0, 0, 3])
                for name in feet:
                    post = np.array([edges[-1], edges[-1] + [0, 0, 3.2]])
                    fitted = garden_grade(flights, name + " post", post)
                    np.testing.assert_allclose(fitted, [drawn[-1], drawn[-1] + [0, 0, 3.2]])
                other = "rear steps" if steps == "front steps" else "front steps"
                for name in (other, "entry steps left", "deck long guard", "rear 1 2 landing rail"):
                    self.assertIs(garden_grade(flights, name, edges), edges)
        self.assertEqual(sorted(checked), [4226, 4354, 4642, 4934, 5312, 5420, 5555, 5555, 5555,
                                           5735, 5735, 5735, 5777, 5777, 5777, 6003, 6124,
                                           6367, 6367, 6945, 8192])

    def test_laurel_side_flight_meets_the_lawn_without_moving_the_front_steps(self):
        from walk_details import laurel_grade

        # The landing and the three treads of the estimated flight.
        steps = np.arange(4)
        edges = np.column_stack([np.full(4, 24.3), -5.2 - .97 * steps, 2.6 - steps * (2.6 - .199) / 4])
        original = edges.copy()
        drawn = laurel_grade("steps 1", edges)
        np.testing.assert_array_equal(drawn[:, :2], original[:, :2])
        np.testing.assert_allclose(drawn[:, 2], np.linspace(2.6, -.186, 5)[:-1])
        np.testing.assert_array_equal(edges, original)
        for name in ("entry step lower", "entry step upper", "entry door"):
            self.assertIs(laurel_grade(name, edges), edges)

    def test_ellery_grade_keeps_the_court_and_matches_the_garden_rail(self):
        from walk_details import ellery_grade

        site = (5644, "453-11", "a2b044992143")
        edges = np.column_stack([-2.373 + .931 * np.arange(6), np.full(6, 19.941),
                                 np.linspace(4.117, .418, 7)[:-1]])
        original = edges.copy()
        steps = ellery_grade(site, "garden stair", edges)
        np.testing.assert_array_equal(edges, original)
        np.testing.assert_array_equal(steps[:, :2], original[:, :2])
        np.testing.assert_allclose(steps[:, 2], np.linspace(4.117, .646, 7)[:-1])
        rail = np.array([[x, 19.779, z + h] for x, z in ((-2.511, 4.09), (2.173, 1.043))
                         for h in (.30, 3.058)])
        delta = ellery_grade(site, "garden handrail", rail) - rail
        np.testing.assert_array_equal(delta[:, :2], 0)
        np.testing.assert_allclose(delta[:, 2], [0, 0, .19, .19])
        self.assertAlmostEqual(delta[2, 2], steps[-1, 2] - edges[-1, 2])
        for name in ("court steps", "north edge", "north platform"):
            self.assertIs(ellery_grade(site, name, edges), edges)
        for other in ((5644, "453-11", "later"), (5644, "other", site[2]), (5645, *site[1:])):
            self.assertIs(ellery_grade(other, "garden stair", edges), edges)
            self.assertIs(ellery_grade(other, "garden handrail", rail), rail)

    def test_valentine_flights_meet_four_grades_without_moving_the_decks(self):
        from walk_details import valentine_flights, valentine_grade

        parts = []
        names = ("west entry", "east entry", "west garden", "east garden")
        # 15-1 and 15-2. The two entry stairs run down in opposite
        # directions. Both back stairs end on higher surveyed ground.
        for key, start, end, z, to, n in zip(names, [-9.87, 10.36, -13.88, 14.66],
                                              [-16.78, 18.22, -18.33, 19.04],
                                              [5.77, 5.77, 5.85, 5.85], [.31, -.77, 1.57, 1.68], [9, 11, 7, 7]):
            parts.extend([dict(name=key + " risers", z=z, to=to, count=n),
                          dict(name=key + " 0 slope", line=[[start, 0, z], [end, 0, to + (z - to) / n]])])
        site = (4105, "691-25", "852f3fd09d60")
        for other in ((4106, *site[1:]), (4105, "other", site[2]), (4105, site[1], "later")):
            self.assertFalse(valentine_flights(other, parts))
        flights = valentine_flights(site, parts)
        for key, foot in zip(names, [.94, .856, .949, .851]):
            step, line, _ = flights[key]
            n = step["count"]
            t = np.linspace(*line, n)
            before = t.copy()
            risers = valentine_grade(flights, key + " risers", t)
            np.testing.assert_array_equal(t, before)
            np.testing.assert_array_equal(risers[:, :2], before[:, :2])
            np.testing.assert_allclose(risers[:, 2], np.linspace(step["z"], foot, n + 1)[:-1])
            delta = risers[:, 2] - t[:, 2]
            for side in ("0", "1"):
                for h in (.18, 3.05):
                    rail = valentine_grade(flights, key + " " + side + " slope", t + [0, 0, h])
                    np.testing.assert_allclose(rail, risers + [0, 0, h])
                for label in ("cap", "newel"):
                    post = valentine_grade(flights, key + " " + side + " " + label, t)
                    np.testing.assert_allclose(post - t, np.tile([0, 0, delta[-1]], (n, 1)))
            for i in range(1, n):
                board = valentine_grade(flights, key + " nose " + str(i), t)
                np.testing.assert_allclose(board - t, np.tile([0, 0, delta[i]], (n, 1)))
            for name in ("west entry door", "west entry 1 head", "garden guard", "towers", "east garden 0 post"):
                self.assertIs(valentine_grade(flights, name, t), t)

    def test_cambridge_apron_uses_the_outer_tread_height(self):
        from walk_details import cambridge_entry

        apron = np.array([[-60.17, -2.56, -1.05], [-57.95, 1.86, -1.05], [-60.17, 1.86, -2.01]])
        np.testing.assert_allclose(cambridge_entry("inset apron", apron), [
            [-63.06, -2.56, .296], [-57.95, 1.86, .296], [-63.06, 1.86, -2.01],
        ])
        self.assertEqual(apron[0, 2], -1.05)
        leaf = np.array([[-58., 1.9, z] for z in (-1.06, 1.452, 6.29, 6.79)])
        for name in ("front door", "front door casing", "grip stile"):
            shown = cambridge_entry(name, leaf)
            np.testing.assert_array_equal(shown[:, :2], leaf[:, :2])
            np.testing.assert_allclose(shown[:, 2], [.29, 1.452, 6.29, 6.79])
        glass = np.array([[-58., 0., z] for z in (-.56, 6.39)])
        np.testing.assert_allclose(cambridge_entry("front door glass", glass)[:, 2], [.8, 6.39])
        for name in ("jamb foot 0", "entrance lintel", "window 1", "step 2"):
            self.assertIs(cambridge_entry(name, leaf), leaf)

    def test_putnam_garden_flight_keeps_the_landing_and_run(self):
        from walk_details import putnam_grade

        steps = np.arange(6)
        edges = np.column_stack([21.73 + steps * .83, np.full(6, -10.2), 3.66 - steps * .568])
        original = edges.copy()
        drawn = putnam_grade("garden flight", edges)
        np.testing.assert_array_equal(drawn[:, :2], original[:, :2])
        np.testing.assert_allclose(drawn[:, 2], np.linspace(3.66, .30, 6))
        np.testing.assert_array_equal(edges, original)
        for name in ("garden exit", "blue porch steps"):
            self.assertIs(putnam_grade(name, edges), edges)

    def test_laser_summary_and_box_class_z_ranges(self):
        import contextlib, io, laser

        # Class-2 ground at 0, class-3 raised courtyard at 3.5, class-6 roof at 20, class-5 chimney at 25 (4 returns).
        g = np.array([[x, y, 0.0, 2, 1] for x in (-10, 10) for y in (-10, 10)], float)
        c3 = np.array([[x, y, 3.5, 3, 1] for x in range(-4, 0) for y in range(-2, 0)], float)
        r = np.array([[x, y, 20.0, 6, 1] for x in range(-8, 9, 4) for y in range(-8, 9, 4)], float)
        ch = np.array([[0.0, 0.0, 25.0, 5, 1], [0.5, 0.0, 25.1, 5, 1], [0.0, 0.5, 24.9, 5, 1], [0.5, 0.5, 25.0, 5, 1]], float)
        P = np.vstack([g, c3, r, ch])
        with tempfile.TemporaryDirectory() as t:
            d = Path(t)
            np.save(d / "points.npy", P)
            (d / "facts.json").write_text(json.dumps({"footprint": [[[-10, -10], [10, -10], [10, 10], [-10, 10]]]}))
            with contextlib.redirect_stdout(io.StringIO()) as out:
                laser.summary(d)
            text = out.getvalue()
            self.assertIn("low veg 8 (z 3.5..3.5)", text)
            self.assertIn("high veg 4", text)
            self.assertIn("25.0", text)
            with contextlib.redirect_stdout(io.StringIO()) as out2:
                laser.box(P, [-2, 2, -2, 2])
            self.assertIn("high veg 4 (z 24.9..25.1)", out2.getvalue())

    def test_shorthand_keeps_snap_limit_px(self):
        import shorthand

        self.assertIn("snap_limit_px", shorthand.KEEP)

    def test_backs_ignores_skylight_and_front_side_phrase(self):
        import backs
        import re

        self.assertIsNotNone(re.search(backs.NOT_FLOORS, "roof skylight", re.I))
        self.assertIsNotNone(re.search(backs.NOT_FLOORS, "center skylight", re.I))
        s = "The right side of the front window is guessed; no door at the back."
        self.assertIsNone(re.search(r"\bright\b(?!\s+(?:side\s+)?(?:of\s+the\s+)?(?:front|street))", s, re.I))
        self.assertIsNotNone(re.search(r"\bno\b[^.;,]*doors?\b", s, re.I))


if __name__ == "__main__":
    unittest.main()
