#!/usr/bin/env python3
"""Pack the measured windows, doors, porches and trim of chosen houses for Walk. No AI, no downloads.

  python building-models/walk_details.py 10683 [more rows]   packs or refreshes these rows from their work folders
  python building-models/walk_details.py --compact ROW...   opts these rows into lossless 16-bit deltas
  python building-models/walk_details.py --fit-grid ROW...  checks triangle winding and fits narrow faces to the grid
  python building-models/walk_details.py --check             compares the packed rows with their saved specs, offline

walk.py packs the plain shape of every saved building, and Walk adds its own openings. Rows packed here are drawn close up
from the finished model instead. Choose houses whose openings were measured from photos. Writes walk/house-details/.

Each file holds triangles (vertices as int16 at SCALE to the foot from the origin in index.json, then uint32 corners) and
panes of glass (float32: x, y, bottom, outward normal x and y, width, height). A model
with only blank walls has no panes. index.json lists the groups in triangle order.
Optional delta16 files keep the same coordinates, triangle order and glass.
They store consecutive differences for x, y, z and corner indices, starting
at zero for each run, modulo 65536. The three coordinate runs together
and the corner run each store all low bytes then all high bytes. Both
sections end on a four-byte boundary for the following typed array.
`footing` colors the wall that Walk extends below the model on a sloping lot.
`siding` names the timber color when the clapboards share a house
with a larger brick or stucco section.
"""

import json, pickle, struct, sys
from itertools import chain
from pathlib import Path
import numpy as np
import build, identity, made, school_ground
from build import COLORS, SIDE
from walk import MASONRY, ORIGIN, ROOT

HERE = Path(__file__).resolve().parent
OUT = ROOT / "walk/house-details"
SCALE = 200
AUBURN_GABLE = (4580, "646-4", "29560ad575ed")
CALLENDER_RAMP = (4857, "553-43", "7e04af25eaf2")
SODEN = (4851, "572-44", "377f9e32bf49")
FAIRMONT_BAYS = (4179, "689-7", "9f53295b00dc")
KINNAIRD = (4651, "623-3", "bd1528be1461")
GILMORE_BAY = (4672, "630-28", "ed158020a6be")
WESTERN_ARCH = (4699, "630-12", "8ee4d12da936")
WESTERN_PAIR = (4705, "630-10", "bd7a55f726ca")
JAY_BAY = (4860, "578-29", "47376d7d4eec")
HOWARD_PANELS = (4911, "553-15", "34c2a9d10309")
HOWARD_BAY = (4934, "578-17", "fa4bf2a5fe14")
GREEN_PASSAGE = (4971, "558-22", "141ecfc4d55e")
FRANKLIN_PLACE = (4944, "558-24", "12b3eab0c0ec")
CLINTON_PORCH = (5242, "506-10", "df5f780339fc")
KENWOOD_DECK = (4087, "693-23", "7f852033abd2")
PLEASANT_PLACE = (4560, "642-15", "7078f79eaa5f")
RIVER_PORCH = (4617, "628-21", "8e03bc49c3c5")
PLEASANT_PAIR = (4544, "641-8", "4939c4ded215")
WILLIAM_ENTRY = (4636, "633-7", "814c583b1173")
PLEASANT_WING = (4730, "623-14", "31d738ece952")
PLEASANT_WING_REPAIR = (4730, "623-14", "207914414d6e")
PLEASANT_GARDEN = (4578, "642-7", "77ab0d70c72a")
PLEASANT_CENTER = (4593, "642-2", "4038075c3131")
GILMORE_FRONT = (4659, "630-31", "f98e0903c10a")
DANA_STEPS = (6654, "399-7", "6ccc1e35d711")
PLEASANT_HOOD = (4863, "604-1", "901b9552c321")
THORNDIKE_SASH = (5743, "465-21", "57fda73efe73")
THORNDIKE_RECESS = (5740, "458-33", "e3ffc321ee7b")
TREMONT_VIOLET = (5331, "462-33", "da723ae02105")
OTIS_HOOD = (6137, "449-5", "ea09a1f73e1f")
WINDSOR_LIGHTS = (6499, "418-11", "5945759eeb58")
WINDSOR_GARDEN = (6826, "392-10", "b9378f14ca4d")
TREMONT_GREEN = (6924, "381-13", "45f85c698c6a")
PEARL_GABLE = (3940, "704-32", "68c41bd3c662")
SECKEL_CANOPY = (5406, "503-2", "334788d8b3e2")
PLEASANT_OVAL = (4354, "682-4", "8550114c4d09")
WINDSOR_OVALS = (5699, "459-14", "2c3968a029da")
THORNDIKE_FANS = (5705, "465-28", "95efc0a19dd5")
SPRING_PAIR = (5351, "504-16", "424cba544094")
MEDEIROS_REAR = (6073, "435-8", "04455d1b8148")
WILLOW_PORCH = (6097, "418-23", "04efb06765a9")
MEDEIROS_BAY = (6209, "435-2", "86f75030e963")
LINCOLN_PORCH = (6239, "411-16", "c4afc3c9f7be")
MARCELLA_PAIR = (6328, "412-28", "f5409316f993")
CRAWFORD_ROW = (6367, "428-2", "3f7ad5f20df2")
CARLISLE_FOUR = (6735, "403-11", "ee30a7d73520")
HARDING_CORNER = (6898, "361-28", "5ba9fd8c91ef")
NORFOLK_FRONT = (6945, "381-12", "7dc255ff9dde")
FAIRMONT_BRACKETS = (4226, "689-8", "c6234b72ba90")
FRANKLIN_FAN = (5000, "558-1", "e0870f626974")
HAMLIN_SCREEN = (5352, "491-9", "66e7584118ea")
EIGHTH_SCREEN = (5658, "472-8", "36cfdcdd88ce")
FULKERSON_ROW = (5735, "467-5", "dd0602ebd751")
HARVARD_STEPS = (5931, "453-1", "218885dcac99")
FRANKLIN_SCREEN = (4956, "572-22", "8ffade0fd920")
WILLOW_LIGHT = (6003, "418-24", "20eb3b218b9b")
COLUMBIA_STAIR = (6040, "434-20", "795d452ec4f4")
COLUMBIA_PAIR = (6124, "434-15", "ac0f52ec2c62")
WARREN_SHOP = (6899, "373-13", "6a5d621d011e")
PLEASANT_DRIVE = (4520, "642-31", "3f9924f39d3c")
WEBSTER_SCREENS = (5839, "459-8", "3696ae8c2917")
GORE_LIGHTS = (6756, "393-28", "2c9caad651ac")
FIFTH_FAN = (6804, "393-22", "aa8e13900d48")
BALDWIN = (10380, "214-12", "63960cb3c368")
WALLS = MASONRY | {"wood", "wall", "shingle"}


def fingerprint(row):
    return made.digest(json.dumps(json.loads((HERE / "specs" / f"{row}.json").read_text())["spec"], sort_keys=True).encode())


def turn(v, frame):
    a = np.radians(frame["x_axis_deg"])
    out = np.array(v, float)
    out[:, :2] = out[:, :2] @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]) + np.array(frame["origin"]) - ORIGIN
    return out


def opening_normals(spec, frame):
    """The outside of a courtyard window can face the building's own origin."""
    normals = {}
    for p in spec["parts"]:
        if p["type"] not in ("window", "door", "windows", "fill"):
            continue
        axis, sign = SIDE[p["wall"]]
        angle = frame["x_axis_deg"] + (p["turn"][2] if "turn" in p and p["type"] != "door" else 0)
        a = np.radians(angle + 90 * axis)
        outward = sign * np.array([np.cos(a), np.sin(a)])
        # Match the individual glass parts made by Building.window, windows and door.
        if p["type"] in ("windows", "fill"):
            for i in range(len(p["centers"])):
                normals[f"{p['name']} {i + 1} glass"] = outward
        else:
            normals[p["name"] + " glass"] = outward
    return normals


def pane(v, f, middle, outward=None):
    """A flat box of glass as one rectangle on its outer face. None if it leans, as a skylight does."""
    t = v[f]
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    area = np.linalg.norm(n, axis=1)
    n = n[area.argmax()] / area.max()
    if abs(n[2]) > .02:
        return None
    n = n[:2] / np.linalg.norm(n[:2])
    c = (v.min(0) + v.max(0)) / 2
    if n @ (outward if outward is not None else c[:2] - middle) < 0:
        n = -n
    along, out = v[:, :2] @ np.array([-n[1], n[0]]), v[:, :2] @ n
    u, d = (along.min() + along.max()) / 2, out.max()
    return [*(u * np.array([-n[1], n[0]]) + d * n), v[:, 2].min(), *n, np.ptp(along), np.ptp(v[:, 2])]


def packed_rails(row, saved, digest):
    """Only the checked, uncut runs on Union, West, Elm and Tremont."""
    if (row, saved.get("building_id"), digest) not in {
        (5558, "443-40", "a71a2c84b528"),
        (5722, "464-7", "18f38d1498bd"),
        (6716, "391-17", "e06aff688227"),
        (6974, "377-21", "c2d56eac52e3"),
    }:
        return {}
    return {p["name"]: p for p in saved["spec"]["parts"] if p["type"] == "rail"}


def rail_mesh(part):
    # The solid union spans dozens of uprights with thin triangles that
    # can fold on the 1/200 ft grid. Keep the same bars and their hidden
    # joints. The model, contact checks and GLB still use the union.
    points, faces, n = [], [], 0
    for bar in build.rail_members(part):
        mesh = bar.to_mesh()
        points.append(mesh.vert_properties[:, :3])
        faces.append(mesh.tri_verts + n)
        n += len(points[-1])
    return np.concatenate(points), np.concatenate(faces)


def stable_diagonals(v, faces):
    """Keep flat trim facing out on the 1/200 ft grid, without moving a vertex."""
    q = np.round(v * SCALE)

    def normal(t):
        return np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])

    def facing(f):
        return (normal(v[f]) * normal(q[f])).sum(axis=1)

    # A thin corner can fold across a long diagonal when the two ends
    # round in opposite directions. Try the other diagonal of the same
    # flat quadrilateral. Never cross a crease or a material boundary.
    bad = np.flatnonzero(facing(faces) <= 0)
    if not len(bad):
        return faces
    faces = faces.copy()
    for i in bad:
        best, match = 0, None
        for k in range(3):
            a, b, c = np.roll(faces[i], k)
            for j in np.flatnonzero((faces == a).any(axis=1) & (faces == b).any(axis=1)):
                if j == i:
                    continue
                d = next(p for p in faces[j] if p != a and p != b)
                n, other = normal(v[faces[[i, j]]])
                length = np.linalg.norm(other)
                if n @ other <= .99999 * np.linalg.norm(n) * length:
                    continue
                if abs((v[c] - v[a]) @ other) > .00001 * length:
                    continue
                if np.any((faces == c).any(axis=1) & (faces == d).any(axis=1)):
                    continue
                new = np.array([[c, a, d], [c, d, b]])
                # Reject a concave patch, a zero area or a new reversal.
                if (normal(v[new]) @ other).min() <= 1e-8 * length:
                    continue
                score = min(facing(new))
                if score > best:
                    best, match = score, (j, new)
        if match is not None:
            j, new = match
            faces[[i, j]] = new
    return faces


def howard_grade(name, vertices):
    """Fit the small rear stair at 56½ Howard to the lawn in Illustrated."""
    # The front drive and the lawn differ by .394 ft in the scan but
    # by .093 ft in Walk. Keep the porch, landings and survey fixed.
    # Reduce the rear drop by .301 ft, equally across all four risers.
    if name == "wing flight":
        v = np.array(vertices, float)
        t = np.clip((2.627 - v[:, 2]) / (2.627 - .587), 0, 1)
    elif name == "rear handrail":
        v = np.array(vertices, float)
        t = np.clip((v[:, 1] - 2.673) / (5.716 - 2.673), 0, 1)
    elif name == "rear post 2":
        v, t = np.array(vertices, float), 1
    else:
        return vertices
    v[:, 2] += .301 * t
    return v


def side_grade(row, name, vertices):
    """Keep the front thresholds fixed while fitting the other flights to Walk."""
    # 64 Prince. Walk falls .397 ft between sidewalk and lawn where
    # the scan rises .18 ft. Distribute that change over all six rises.
    if row == 4162 and name == "side steps":
        top, foot, change = 3.232, .185, -.577
    # 14½ Cottage. Relative to the court steps, the garden path rises
    # .225 ft and the back lawn falls .006 ft. The original stairs
    # reached .434 and .427 ft above the lower court respectively.
    elif row == 4439 and name == "garden flight":
        top, foot, change = 2.061, .021, -.209
    elif row == 4439 and name == "rear flight":
        top, foot, change = 2.766, .014, -.433
    elif row == 4439:
        # Drop the low end of each rail with the first tread. Keep
        # the upper post, landing and the level return in place.
        if name in ("garden rail 0", "garden rail 1", "garden outer 0", "garden outer 1"):
            t = 1 if name.startswith("garden outer") else np.clip((.409 - vertices[:, 0]) / (.409 + 2.124), 0, 1)
            change = -.209 * 3 / 4
        elif name in ("rear rail 0", "rear rail 1", "ell newel 0", "ell newel 1"):
            t = 1 if name.startswith("ell") else np.clip((vertices[:, 1] - 8.837) / (12.327 - 8.837), 0, 1)
            change = -.433 * 4 / 5
        else:
            return vertices
        v = np.array(vertices, float)
        v[:, 2] += change * t
        return v
    else:
        return vertices
    v = np.array(vertices, float)
    v[:, 2] += change * np.clip((top - v[:, 2]) / (top - foot), 0, 1)
    return v


def perry_grade(site, name, vertices):
    """Fit the two deck flights and the turning steps to Illustrated terrain."""
    if site != (4355, "676-25", "5dd990662826"):
        return vertices
    # With the two front stones on the drive, the yard at the bottom
    # tread is .16 ft above the survey origin on the middle flight and
    # .10 ft below on the end flight. Leave the two decks at scan height.
    if name.startswith("mid deck "):
        top, foot, delta, lower, upper = 1.901, -.14, .30, -11.098, -8.881
    elif name.startswith("end deck "):
        top, foot, delta, lower, upper = 1.908, -.486, .382, 12.002, 14.919
    elif name in ("curve 0", "nose 0", "curve 1", "nose 1"):
        # The paved court rises less steeply than the flight. Shift
        # each riser with its stone cap, preserving both high landings.
        v = np.array(vertices, float)
        v[:, 2] -= .105 if name.endswith("0") else .21
        return v
    else:
        return vertices
    part = name.split(" ", 2)[2]
    if part == "stairs":
        fraction = np.clip((top - vertices[:, 2]) / (top - foot), 0, 1)
    elif part.startswith("handrail "):
        fraction = .75 * np.clip((upper - vertices[:, 0]) / (upper - lower), 0, 1)
    elif part.startswith(("newel ", "button ")):
        fraction = .75
    else:
        return vertices
    v = np.array(vertices, float)
    v[:, 2] += delta * fraction
    return v


def norfolk_grade(name, vertices):
    """Seat the lower flight at 300 Norfolk without sinking the street door."""
    # The scan rises .49 ft along the brick sidewalk from the door to
    # the stair. Walk loses that rise. Keep the landing at 8 ft, distribute
    # the drop over twelve risers and leave each metal tread level.
    if name.startswith("lower tread "):
        v = np.array(vertices, float)
        step = int(name.split()[-1])
        v[:, 2] += 8 * (1 - step / 12) - v[:, 2].max()
    elif name.startswith(("lower stringer ", "lower rail bar ")) or name == "end upright 4":
        v = np.array(vertices, float)
        # The top of each stringer is at Y 2.2. Translate the terminal
        # upright as one piece and keep the rail height above the steel.
        fraction = 1 if name == "end upright 4" else np.clip((v[:, 1] - 2.2) / 9.4, 0, 1)
        v[:, 2] -= .49 * fraction
    else:
        return vertices
    return v


def jay_grade(name, vertices):
    """Meet the pavement at 33 Jay in Walk, leaving the survey and GLB alone."""
    # The scanned walk is 1.83 ft above the patio. Walk's sidewalk is
    # only about .09 ft higher. Keep the deck, garden steps and street
    # landing fixed. Distribute the drop over all ten street risers.
    landing, measured, drawn = 6.50, .68, -1.075
    if name.startswith(("Jay tread ", "Jay riser ")) or name in ("Jay soffit", "Jay north stringer", "Jay south stringer"):
        v = np.array(vertices, float)
        v[:, 2] = landing + (v[:, 2] - landing) * ((landing - drawn) / (landing - measured))
    elif name in ("Jay north post", "Jay south post", "Jay north rail", "Jay south rail"):
        # Follow the new slope without stretching the handrail height.
        v = np.array(vertices, float)
        v[:, 2] += (measured - drawn) * np.clip((v[:, 0] + 16.43) / (9 * .684), -1, 0)
    elif name.startswith(("east lift section ", "west lift section ")) or name in (
        "garage lip", "concrete bed", "east reveal", "west reveal", "middle divider",
        "garage surround start", "garage surround end",
    ):
        # The brick apron beside the garden sits higher in Walk. Keep
        # all four panels above it, preserving both heads at 5.10 ft.
        v = np.array(vertices, float)
        v[:, 2] = 5.10 + (v[:, 2] - 5.10) * ((5.10 + .99) / (5.10 + 1.80))
    else:
        return vertices
    return v


def montgomery_grade(name, vertices):
    """Keep 59 Montgomery's court stair fixed and meet Walk's higher rear lawn."""
    # The two stair feet are about .08 ft apart in height in the scan.
    # After the court is seated, the lawn at the bottom of the garden
    # flight is +.34 in the model frame. Keep the back landing level.
    landing, measured, lawn = 4.547, -.179, .34
    if name == "garden flight":
        v = np.array(vertices, float)
        v[:, 2] = landing + (v[:, 2] - landing) * ((landing - lawn) / (landing - measured))
    elif name in ("garden slant", "back newel"):
        # Keep the handrail height as the bottom tread rises.
        v = np.array(vertices, float)
        v[:, 2] += (lawn - measured) * (6 / 7) * np.clip((4.916 - v[:, 1]) / (4.916 + .155), 0, 1)
    else:
        return vertices
    return v


def fit_flight(vertices, landing, measured, lawn):
    """Fit the risers between two levels without moving the landing or changing the run."""
    v = np.array(vertices, float)
    v[:, 2] = landing + (v[:, 2] - landing) * ((landing - lawn) / (landing - measured))
    return v


# Seat each house on its photographed entrance. The terrain beneath
# a secondary stair can differ from the surveyed lawn or drive. Heights
# here are in local feet, relative to that entrance seat in Walk.
# For each flight: steps, rails, feet, axis and stations along the rail,
# then number of rises, landing, surveyed foot and displayed foot.
GARDEN_FLIGHTS = {
    WILLOW_LIGHT: [
        # The front steps meet the sidewalk. Seating them at the saved
        # grade instead buries the little two-light cellar window.
        ("entry steps", (), (), 0, -27.1, -29.2, 3, 2.2, .64645, .13),
    ],
    COLUMBIA_PAIR: [
        # Clear the lower door on the return without burying the
        # lowest rise at the street. Keep the estimated eight rises.
        ("front steps", (), (), 0, -47.6, -54.1, 8, 4.3, -.6936, .19),
    ],
    FAIRMONT_BRACKETS: [
        # The granite tread at .95 sits BELOW the flight of wooden steps.
        # Without the offset there is a .056 ft sliver above the granite.
        ("entry steps", ("entry stair rail",), ("entry post right foot", "entry post left foot"),
         0, -14.4, -17.8, 6, 5, .207, .95),
    ],
    FULKERSON_ROW: [
        # Four separate flights. The walk slopes down from the first
        # to the last, while the four porch floors remain at 2.7.
        ("unit 1 steps", ("unit 1 stair rail",), ("unit 1 stair post",), 1, 20, 22.7, 4, 2.7, .169, .369),
        ("unit 3 steps", ("unit 3 stair rail",), ("unit 3 stair post",), 1, -13.4, -10.7, 4, 2.7, .355, .159),
        ("unit 4 steps", ("unit 4 stair rail",), ("unit 4 stair post",), 1, -29.9, -27.2, 4, 2.7, .314, .057),
    ],
    (4934, "578-17", "fa4bf2a5fe14"): [
        # 80–86 Howard. The lawn is higher than the porch approach.
        ("side entry steps", (), (), 0, 8.4, 5, 5, 3.0, .09, .355),
    ],
    CRAWFORD_ROW: [
        # Seat all three porticoes on the middle drive. The right end of
        # the row meets a steeper drive, the left one a short paved walk.
        ("portico steps R", (), (), 0, -21.9, -25.7, 5, .8, -2.245, -1.769),
        ("portico steps L", (), (), 0, -23.3, -27.1, 5, 4.3, 1.188, 1.211),
    ],
    NORFOLK_FRONT: [
        # The plain side flight lands farther up the yard than the
        # street-facing stair with the iron rails.
        ("front vestibule door 1 steps", (), (), 0, -5.8, -10.55, 6, 3.81, -.082, -.213),
    ],
    PLEASANT_OVAL: [
        # 88 Pleasant. The plainer stair turns down to the side lawn,
        # below the grade set by the pictured front door.
        ("yard flight", (), (), 1, -9.84, -12.33, 4, 2.69, .48, -.056),
    ],
    (4642, "623-26", "61eef7f9609d"): [
        # 113 River. The drive meets the treads behind the wing as
        # well as the side entrance beneath the projecting hood.
        ("steps 1", ("rear slope",), ("rear foot",), 0, 22.373, 24.79, 4, 2.6, .48, -.081),
    ],
    (5312, "507-6", "fdebd9964852"): [
        # Spring. The street is at 22.921 and the driveway falls to 20.367.
        ("porch steps", ("step handrail",), ("garden toe",), 1, -12.36, -15.559, 6, 1.59, -1.482, -2.554),
    ],
    (5420, "503-5", "9eb6bd541728"): [
        # Webster. The south end of the garden lands partly on the drive.
        ("south garden steps", ("south descent",), ("south end post 1",), 0, 22.38, 25.89, 5, 3.55, .46, .651),
    ],
    (5555, "451-27", "3a94f09a1ed6"): [
        # Windsor. The grass slopes up slightly along the three landings.
        (f"rear {i} steps", tuple(f"rear {i} {j} handrail" for j in (1, 2)),
         tuple(f"rear {i} {j} lower" for j in (1, 2)), 0, start, start + 4.72, 6, top, foot, yard)
        for i, start, top, foot, yard in (
            (1, 25.62, 3.55, .14, -.216), (2, 25.5, 3.55, .16, -.163), (3, 25.5, 3.65, .31, -.118)
        )
    ],
    (5777, "471-8", "ead486c42b23"): [
        # Otis. The two short flights face one another along one drive.
        # The garden steps descend to a different drive on the other side.
        ("drive stairs", ("drive stair rail",), ("drive lower post",), 0, 19.64, 22.958, 5, 3.03, -.084, .063),
        ("return stairs", ("return stair rail",), ("return lower post",), 0, 33.91, 29.625, 6, 3.025, -.231, -.131),
        ("deck flight", ("deck handrail",), ("deck newel",), 0, 34.42, 29.62, 7, 3.015, -.915, -1.271),
    ],
    (8192, "296-39", "7cd6ae4de3d6"): [
        # Irving Terrace. The north yard is higher than the opposite end.
        ("yard steps 2", ("yard slant 2",), ("yard newel 2",), 1, 15.436, 19.436, 6, 3.342, -.335, -.153),
    ],
}


def garden_grade(flights, name, vertices):
    """Adjust only the vertical drop. Keep the handrail above each tread."""
    for steps, rails, feet, axis, start, end, count, landing, foot, grade in flights:
        if name == steps:
            fraction = np.clip((landing - vertices[:, 2]) / (landing - foot), 0, 1)
        elif name.startswith(rails):
            fraction = (1 - 1 / count) * np.clip((vertices[:, axis] - start) / (end - start), 0, 1)
        elif name.startswith(feet):
            fraction = 1 - 1 / count
        else:
            continue
        result = np.array(vertices, float)
        result[:, 2] += (grade - foot) * fraction
        return result
    return vertices


def secondary_flight(key, name, vertices, faces):
    """Meet the illustrated yard while keeping the street entrance at its own level."""
    if key == GREEN_PASSAGE:
        # The street porches set the height of the whole Green St row.
        # The ground in Walk at the ends of the four rear stairs is
        # lower than in the scan. Keep each landing and the full run.
        if name == "rear left corner porch steps":
            return fit_flight(vertices, 3.45, .2336, -.533), faces
        if name == "rear right corner porch steps":
            return fit_flight(vertices, 3.45, .1019, -.491), faces
        if name in ("rear left porch steps", "rear right porch steps"):
            # An extra rise in the two long flights keeps the treads
            # about .61 ft apart. Keep the overlap with the porch.
            left = name == "rear left porch steps"
            low, high = vertices.min(axis=0), vertices.max(axis=0)
            grade = -.634 if left else -.546
            start = 30.1 if left else -30.6
            end = high[1] if left else low[1]
            steps = []
            for i in range(1, 7):
                edge = start + (end - start) * i / 6
                a, b = (low[1], edge) if left else (edge, high[1])
                top = 3.7 + (grade - 3.7) * i / 7
                steps.append(build.box(low[0], high[0], a, b, low[2], top))
            mesh = build.total(steps).to_mesh()
            return mesh.vert_properties[:, :3], mesh.tri_verts
    if key == HOWARD_PANELS and name == "entry steps":
        # 65–67 Howard. The saved guess runs across the sidewalk.
        # Photo-0 shows a solid front screen. The reduced heights in
        # the scan run down the left instead, 3.1 to .66 ft from the
        # porch towards the tree pit. Estimate five rises in that run.
        floor = vertices[:, 2].min()
        steps = [build.box(-37.09, -33.22, -4.07, -3.9 + 1.14*i, floor, 3.1 - .488*i)
                 for i in range(1, 5)]
        mesh = build.total(steps).to_mesh()
        return mesh.vert_properties[:, :3], mesh.tri_verts
    if key == AUBURN_GABLE and name in ("steps 1", "steps 2"):
        # The reconstruction used one shallow tread on each side of
        # the wing. Both surveyed runs drop across the entire stair
        # outline. Keep the estimated counts, no additional doorway.
        floor = vertices[:, 2].min()
        if name == "steps 1":
            steps = [build.box(27.7, 32.4, 14.9, 16.2 + .875*i, floor, 2.6 - (2.6-.35)*i/5)
                     for i in range(1, 5)]
        else:
            steps = [build.box(28.3, 34, -14.9 - i, -13.6, floor, 2.6 - (2.6-.7)*i/4)
                     for i in range(1, 4)]
        mesh = build.total(steps).to_mesh()
        return mesh.vert_properties[:, :3], mesh.tri_verts
    if key == SECKEL_CANOPY and name == "steps 1":
        # 10–16 Seckel. Walk puts the rear apron just .32 ft above the
        # base set by the stairs on opposite ends of the front porch.
        return fit_flight(vertices, 2.94, 1.06, .32), faces
    if key == WINDSOR_OVALS and name == "bottom court steps":
        # 370–372 Windsor. The front walk sits above the grass. Keep
        # the turn and the entire upper flight of the gallery in place.
        return fit_flight(vertices, 4.57, .44, -.29), faces
    if key == THORNDIKE_FANS and name == "stoop foot":
        # 89–91 Thorndike. The short side walk is at 39.35 + .356 ft
        # against a base of 38.60. Keep the landing, width and .86 ft
        # tread depth. Add one rise to span the extra .82 ft in Walk.
        floor = vertices[:, 2].min()
        stair = build.total([
            build.box(10.9, 14.8, -15.24 - .86 * i, -15.04, floor, 3.1 - 2 * i / 3)
            for i in (1, 2)
        ]).to_mesh()
        return stair.vert_properties[:, :3], stair.tri_verts
    if key == DANA_STEPS:
        # 45–47 Dana. The walk rises .54 ft across the three posts in
        # photo 10867. Carry the crossfall through the bottom tread and
        # taper it to zero at the level porch. Both side porches have
        # that same landing height, but the lawns differ by 1.64 ft.
        if name == "front steps":
            grade = .7984 + .030 * (vertices[:, 1] + .8)
            return fit_flight(vertices, 3.3, .7984, grade), faces
        if name == "left porch steps":
            return fit_flight(vertices, 3.3, .8069, 1.216), faces
        if name == "right porch steps":
            return fit_flight(vertices, 3.3, .0826, -.424), faces
        if name == "step posts 3":
            v = vertices.copy()
            v[v[:, 2] < .61, 2] = .35
            return v, faces
    if key == KENWOOD_DECK and name == "steps 1":
        # Kenwood. Walk models a smaller drop from the deck to the rear
        # yard. Its lawn is at 8.89 + .31 ft against a 9.23 ft base.
        return fit_flight(vertices, 2.60, -.572, -.03), faces
    if key == PLEASANT_CENTER and name == "yard steps":
        # 46 Pleasant. The stone entry sets a base of 18.69 ft.
        # The rear court meets the last riser at 18.48 + .356 ft.
        return fit_flight(vertices, 3.72, .44, .15), faces
    if key == (4578, "642-7", "f10cbb55887e") and name == "steps 2":
        # 48 Pleasant. Keep the landing. The lawn at the side door is
        # 18.73 + .31 ft against a base of 18.56.
        return fit_flight(vertices, 2.60, .883, .48), faces
    if key in (PLEASANT_WING, PLEASANT_WING_REPAIR) and name == "side steps":
        # 27 Pleasant. The car hides the stair below the wing. The model
        # estimates six rises from +1.406 ft. Walk puts the foot at
        # 15.53 + .31 minus 15.61 = +.23 ft. Use the eight rises in
        # the spec at the original .8 ft run, extending 1.6 ft into the yard.
        floor = vertices[:, 2].min()
        stair = build.total([
            build.box(-4.4 - .8 * i, -4.2, 13.9, 17.2, floor, 5.2 - (5.2 - .23) * i / 8)
            for i in range(1, 8)
        ]).to_mesh()
        return stair.vert_properties[:, :3], stair.tri_verts
    return vertices, faces


def laurel_grade(name, vertices):
    # At 15 Laurel the porch sets the base at 18.864 ft. The lawn
    # below the estimated side stair is at 18.368 + .31 ft in Walk,
    # or -.186 ft from that base. The survey gives +.199 ft.
    if name != "steps 1":
        return vertices
    return fit_flight(vertices, 2.60, .199, -.186)


def ellery_grade(site, name, vertices):
    """Meet the garden without shifting the landing or the court stairs."""
    if site != (5644, "453-11", "a2b044992143"):
        return vertices
    # Seated at the parking court, the north lawn in Walk is
    # 42.641 + .31 - 42.305 = +.646 ft. The scan puts it at +.418.
    if name == "garden stair":
        return fit_flight(vertices, 4.117, .418, .646)
    if name == "garden handrail":
        # The rail ends on the last tread, five of the six rises down.
        # Vary the shift along its run so the uprights keep their height.
        v = np.array(vertices, float)
        v[:, 2] += (.646 - .418) * 5 / 6 * (v[:, 0] + 2.511) / (2.173 + 2.511)
        return v
    return vertices


# The scan follows the dip under the Valentine St decks and rises
# again at the gardens. Walk's single terrain surface crosses the
# drive above that dip. Heights here are relative to the illustrated
# base in houseSeats at the west and east ends of each pair of stairs.
VALENTINE_FEET = {
    #                                  entries         gardens
    (4105, "691-25", "852f3fd09d60"): (.940, .856,   .949, .851),
    (4125, "691-27", "c61104f52e00"): (1.14, 1.031, 1.151, 1.039),
    (4144, "691-29", "5933f1fb694b"): (.850, .706,   .861, .933),
}


def valentine_flights(site, parts):
    """Read the separate stair runs and rail endpoints from these three surveys only."""
    feet = VALENTINE_FEET.get(site)
    if feet is None:
        return {}
    lookup = {p["name"]: p for p in parts}
    names = ("west entry", "east entry", "west garden", "east garden")
    return {key: (lookup[key + " risers"], lookup[key + " 0 slope"]["line"], foot)
            for key, foot in zip(names, feet)}


def valentine_grade(flights, name, vertices):
    """Refit each flight to the ground, keeping both decks and all handrail heights."""
    fields = name.split(" ", 2)
    if len(fields) != 3:
        return vertices
    side, run, piece = fields
    flight = flights.get(side + " " + run)
    if not flight:
        return vertices
    steps, line, foot = flight
    if piece == "risers":
        return fit_flight(vertices, steps["z"], steps["to"], foot)
    part, _, suffix = piece.partition(" ")
    count = steps["count"]
    if part == "nose" and suffix.isdecimal() and 0 < int(suffix) < count:
        # Each plank translates as a solid, preserving its thickness.
        fraction = int(suffix) / count
    elif part in ("0", "1") and suffix in ("slope", "newel", "cap"):
        # Both handrails end at the last tread, one rise above grade.
        fraction = (count - 1) / count
        if suffix == "slope":
            start, end = line[0][0], line[1][0]
            fraction *= (vertices[:, 0] - start) / (end - start)
    else:
        return vertices
    v = np.array(vertices, float)
    v[:, 2] += (foot - steps["to"]) * fraction
    return v


def cambridge_entry(name, vertices):
    """1697 Cambridge. The survey descends more than a foot from the walk
    to the recessed doorway. The street terrain here is nearly level.
    Continue the outer tread back to the sill in the close drawing and
    shorten only the bottom of the estimated door, below its cross rail.
    Keep the survey model, jambs, window heads and brickwork as measured.
    """
    if name == "inset apron":
        v = vertices.copy()
        v[v[:, 0] < -60, 0] = -63.06
        v[v[:, 2] > -1.1, 2] = .296
        return v
    if name in ("front door", "front door casing", "front door glass", "grip stile"):
        v = vertices.copy()
        v[v[:, 2] < 0, 2] = .8 if name == "front door glass" else .29
        return v
    return vertices


def putnam_grade(name, vertices):
    """Keep the street steps and back landing fixed at 543 Putnam."""
    # At the illustrated porch grade, the lawn at the garden foot
    # (16.90 + .31) is .30 ft above Walk's seated base (16.91).
    # The scan has .82 ft here. Spread the difference over five rises.
    if name != "garden flight":
        return vertices
    return fit_flight(vertices, 3.66, .82, .30)


def deltas(values):
    """Separate the high bytes so runs of small differences compress well."""
    d = np.diff(values, axis=-1, prepend=0).astype("<u2", order="C")
    return d.view(np.uint8).reshape(-1, 2).T.tobytes()


def align(data):
    return data + bytes(-len(data) % 4)


def geometry(data, entry):
    """Read either layout for offline checks and neighboring building footprints."""
    n = entry["vertices"]
    count = 3 * sum(g[2] for g in entry["groups"])
    start = (6 * n + 3) // 4 * 4
    compact = entry.get("layout") == "delta16"
    if "layout" in entry and not compact:
        raise ValueError("Unknown house detail layout")
    end = start + count * (2 if compact else 4)
    glass = (end + 3) // 4 * 4
    if glass + 28 * entry["panes"] != len(data) or any(data[6*n:start]) or any(data[end:glass]):
        raise ValueError("Bad house detail length or padding")
    if compact:
        if n > 65536:
            raise ValueError("Too many vertices for delta16")

        def decode(offset, size):
            lo, hi = np.frombuffer(data, np.uint8, 2 * size, offset).reshape(2, size)
            return lo + (hi.astype(np.uint16) << 8)

        v = np.cumsum(decode(0, 3*n).reshape(3, n), axis=1, dtype=np.int16).T
        f = np.cumsum(decode(start, count), dtype=np.uint16)
    else:
        v = np.frombuffer(data, "<i2", 3*n).reshape(n, 3)
        f = np.frombuffer(data, "<u4", count, start)
    if f.size and int(f.max()) >= n:
        raise ValueError("Bad house detail index")
    return v, f.reshape(-1, 3)


def iron_pier(key, name, v):
    """Replace only the square placeholder posts in the two porch photos."""
    if key == SECKEL_CANOPY:
        prefix, count = "porch post ", 3
    elif key == WINDSOR_OVALS:
        prefix, count = "porch posts ", 4
    else:
        return
    if name not in (prefix + str(i + 1) for i in range(count)):
        return

    # The paired black uprights run to the soffit. Approximate the pattern
    # between them, crossed diamonds on Seckel and scrolls on Windsor.
    x, a, base = v.min(axis=0)
    back, b, head = v.max(axis=0)
    face, mid = (x + back) / 2, (a + b) / 2
    span = (b - a) / 2 - .032
    for y in (mid - span, mid + span):
        yield build.box(face - .068, face + .068, y - .044, y + .044, base, head)
    for z in (base + .045, head - .045):
        yield build.box(x, back, a - .027, b + .027, z - .05, z + .05)

    if key == SECKEL_CANOPY:
        for z in np.linspace(base + .57, head - .57, 7):
            for s in (-1, 1):
                yield build.hull([[face + d, mid + t * span, z + s * t * .45 + h]
                                  for t in (-1, 1) for d in (-.04, .04) for h in (-.069, .069)])
    else:
        for z in np.linspace(base + .63, head - .63, 6):
            for sign in (-1, 1):
                def curl(r):
                    return [(mid + sign * r * np.cos(t), z + sign * (.26 + 2.2 * r * np.sin(t)))
                            for t in np.linspace(0, 1.49 * np.pi, 11)]

                loop = build.outline(curl(.171) + curl(.125)[::-1])
                yield build.Manifold.extrude(loop, .08).rotate([90, 0, 90]).translate([face - .04, 0, 0])


def profiled_light(key, name):
    if key == PLEASANT_OVAL:
        return name == "front A door 1"
    return key in (WINDSOR_OVALS, THORNDIKE_FANS) and name in ("front A door 1", "front A door 2")


def oval_outline(key, mid, head, pad=0):
    if key == PLEASANT_OVAL:
        # 88 Pleasant. Photo-0 around (873,720), allowing for
        # the recess from the casing to the leaf.
        mid, z, w, h = mid - .12, head - 2.30, .56, 1.49
    else:
        # Windsor. Photo-0, centers around (805,645) and (985,648).
        z, w, h = head - 2.34, .54, 1.56
    return build.outline([(mid + (w + pad) * np.cos(t), z + (h + pad) * np.sin(t))
                          for t in np.linspace(0, 2 * np.pi, 28, endpoint=False)])


def glazed_leaf(key, a, b, bottom, top):
    """Door section in y and z. Each light sits inside its existing backing pane."""
    leaf = build.outline([(a, bottom), (b, bottom), (b, top), (a, top)])
    mid = (a + b) / 2
    if key in (WINDSOR_OVALS, PLEASANT_OVAL):
        return leaf - oval_outline(key, mid, top)
    # 89 and 91 Thorndike have three narrow spokes over a level rail.
    # Four cuts keep the solid hub at the base of each fan.
    for i in range(4):
        angle = np.linspace(i * np.pi / 4 + .038, (i + 1) * np.pi / 4 - .038, 6)
        leaf -= build.outline([(mid + .746 * r * np.cos(t), top - 1.74 + 1.078 * r * np.sin(t))
                               for r, steps in ((1, angle), (.19, angle[::-1])) for t in steps])
    return leaf


def street_lights(key, name, face, a, b, bottom, top):
    """Estimate the visible lights within the saved door and backing glass."""
    mid = (a+b)/2

    def rectangle(y, z, width, height):
        return build.outline([(y-width/2, z), (y+width/2, z),
                              (y+width/2, z+height), (y-width/2, z+height)])

    if key == WESTERN_ARCH:
        # 234–236 Western. Two small staggered lights clear of the
        # left bracket in photo-0, three descending across the right.
        if name == "entry door left":
            lights = ((7.96, 7.55), (7.345, 7.04))
        else:
            lights = ((4.76, 8.02), (4.30, 7.61), (3.84, 7.2))
        for y, z in lights:
            face -= rectangle(y, z, .313, .72)
    elif key == WESTERN_PAIR:
        # 228–230. The two top panels are separate. The one at
        # the right is darker. Its glazing follows the saved guess.
        for y in (mid-.54, mid+.54):
            face -= rectangle(y, 8.05, .556, .46)
    elif key == GILMORE_BAY:
        for y in (mid-.619, mid, mid+.619):
            for z in (8.85, 9.475):
                face -= rectangle(y, z, .542, .526)
    elif key == JAY_BAY:
        # 35–41 Jay. Two narrow vertical strips in each measured
        # opening. Only the thin pale glazing bars cross them.
        for y in (mid-.556, mid+.556):
            face -= rectangle(y, bottom+.904, .645, 4.967)
    elif key == HOWARD_BAY:
        # The small high light in the side wing is clearer on
        # p. 5 of the 2021 MLS 72894794 sheet than in photo-0.
        face -= rectangle(mid, 8.047, 1.63, 1.209)
    elif key == CLINTON_PORCH:
        # 20 Clinton. Photo-1 shows two narrow round heads between
        # the evergreens. Do not infer a second door behind the tree.
        for y in (mid-.633, mid+.633):
            cut = [(y+.328*np.cos(t), 10.497+.428*np.sin(t))
                   for t in np.linspace(0, np.pi, 11)]
            face -= build.outline(cut + [(y-.328, 7.185), (y+.328, 7.185)])
    elif key == HARVARD_STEPS:
        # 346 Harvard. The two rails and two stiles divide a
        # single high light into nine, above the paneled base.
        face -= rectangle(mid, 5.09, 1.767, 2.627)
    elif key == FRANKLIN_FAN:
        # Four wedge-shaped openings over the center panel.
        for i in range(4):
            arc = np.linspace(i*np.pi/4+.038, (i+1)*np.pi/4-.038, 6)
            face -= build.outline([(mid+.97*r*np.cos(t), top-1.641+.99*r*np.sin(t))
                                   for r, angles in ((1, arc), (.18, arc[::-1])) for t in angles])
    elif key == FRANKLIN_SCREEN:
        # One large screen over four smaller panels.
        face -= rectangle(mid, 4.682, 1.376, 2.79)
        for y in (mid-.371, mid+.371):
            for z in (2.26, 3.455):
                face -= rectangle(y, z, .626, 1.066)
    elif key == COLUMBIA_STAIR:
        # 319 Columbia. Six lights above two long panels, photo-0.
        for y in (mid-.631, mid, mid+.631):
            for z in (8.854, 9.491):
                face -= rectangle(y, z, .555, .551)
    elif key == WARREN_SHOP:
        if name == "shop door":
            face -= rectangle(mid, 1.729, 1.846, 4.737)
        else:
            # Separate entrance beside the display windows.
            for i in range(4):
                arc = np.linspace(i*np.pi/4+.05, (i+1)*np.pi/4-.05, 6)
                face -= build.outline([(mid+.748*r*np.cos(t), 5.59+.762*r*np.sin(t))
                                       for r, angles in ((1, arc), (.218, arc[::-1])) for t in angles])
    elif key == GORE_LIGHTS:
        # Two small lights over the four fielded panels on 111 Gore.
        for y in (mid-.547, mid+.547):
            face -= rectangle(y, 6.127, .884, .856)
    elif key == FIFTH_FAN:
        # The four sectors, central boss and raised panels are estimates
        # from photo-1. Keep the narrower dark sash inside the white frame.
        for i in range(4):
            angles = np.linspace(i*np.pi/4+.04, (i+1)*np.pi/4-.04, 6)
            face -= build.outline([(mid+.986*r*np.cos(t), 5.391+.932*r*np.sin(t))
                                   for r, arc in ((1, angles), (.173, angles[::-1])) for t in arc])
    return face


def screen_door(key, name, vertices):
    """White storm doors with scalloped lights on Hamlin, Eighth, Willow and Webster."""
    webster = key == WEBSTER_SCREENS and name in ("front door left", "front door right")
    hamlin = key == HAMLIN_SCREEN and name == "back B door 1"
    willow = key == WILLOW_LIGHT and name == "front A door 1"
    if not (hamlin or willow or webster or (key == EIGHTH_SCREEN and name == "entry door")):
        return
    axis = 0 if hamlin or willow or webster else 1
    x, a, bottom = vertices.min(axis=0)[[axis, 1-axis, 2]]
    back, b, top = vertices.max(axis=0)[[axis, 1-axis, 2]]
    leaf = build.outline([(a, bottom), (b, bottom), (b, top), (a, top)])
    low = bottom + (3.72 if hamlin else 3.04)
    edge = np.linspace(a+.54, b-.54, 41)
    scallops = .106 * np.abs(np.sin(np.linspace(0, 5*np.pi, len(edge))))
    opening = [(y, low-z) for y, z in zip(edge, scallops)]
    opening += [(y, top-.67+z) for y, z in zip(edge[::-1], scallops)]
    light = build.outline(opening)
    if willow:
        light -= build.outline([(a, 7.938), (b, 7.938), (b, 8.055), (a, 8.055)])
    elif not (hamlin or webster):
        # The Eighth St house also has a horizontal storm sash.
        light -= build.outline([(a, 7.854), (b, 7.854), (b, 8.018), (a, 8.018)])
    body = build.Manifold.extrude(leaf - light, back-x)
    if hamlin or willow or webster:
        return body.rotate([90, 0, 90]).translate([x, 0, 0]).to_mesh()
    return body.rotate([90, 0, 0]).translate([0, back, 0]).to_mesh()


def rounded_lights(key, name, vertices, faces):
    """Replace the rectangular cut in the leaf. Keep the glass, opening and frame."""
    if key == PLEASANT_DRIVE and name == "entry door":
        # Photo-0 looks along the garden side. The sash rail and plain
        # kick plate are estimates. The saved opening faces local +Y.
        a, y, low = vertices.min(axis=0)
        b, back, high = vertices.max(axis=0)
        face = build.outline([(a, low), (b, low), (b, high), (a, high)])
        for u, v in ((4.62, 7.51), (7.62, 9.14)):
            face -= build.outline([(a+.5, u), (b-.5, u), (b-.5, v), (a+.5, v)])
        mesh = build.Manifold.extrude(face, back-y).rotate([90, 0, 0]).translate([0, back, 0]).to_mesh()
        return mesh.vert_properties, mesh.tri_verts
    screen = screen_door(key, name, vertices)
    if screen is not None:
        return screen.vert_properties, screen.tri_verts
    pleasant = key == PLEASANT_PAIR and name in (
        "front porch wall door 1", "front porch wall door 2")
    william = key == WILLIAM_ENTRY and name == "front door"
    storm = ((key == PLEASANT_PLACE and name == "front entry surround door 1") or
             (key == PLEASANT_GARDEN and name == "entry door"))
    if profiled_light(key, name):
        x, a, bottom = vertices.min(axis=0)
        back, b, top = vertices.max(axis=0)
        solid = build.Manifold.extrude(glazed_leaf(key, a, b, bottom, top), back - x)
        mesh = solid.rotate([90, 0, 90]).translate([x, 0, 0]).to_mesh()
        return mesh.vert_properties, mesh.tri_verts
    street = ((key == GORE_LIGHTS and name == "front A door 1") or
              (key == FIFTH_FAN and name == "front door") or
              (key == WESTERN_ARCH and name in ("entry door left", "entry door right")) or
              (key == WESTERN_PAIR and name in ("entry door 1", "entry door 2")) or
              (key == FRANKLIN_SCREEN and name == "front door") or
              (key == COLUMBIA_STAIR and name == "front A door 1") or
              (key == WARREN_SHOP and name in ("shop door", "side door")) or
              (key == HARVARD_STEPS and name == "front door") or
              (key == FRANKLIN_FAN and name == "front A door 1") or
              (key == GILMORE_BAY and name == "entry door") or
              (key == JAY_BAY and name in ("front A door 1", "front A door 2")) or
              (key == HOWARD_BAY and name == "side entry door") or
              (key == CLINTON_PORCH and name == "front door"))
    if not (pleasant or william or storm or street):
        return vertices, faces
    x, a, bottom = vertices.min(axis=0)
    back, b, top = vertices.max(axis=0)
    face = build.outline([(a, bottom), (b, bottom), (b, top), (a, top)])
    if street or storm:
        if street:
            face = street_lights(key, name, face, a, b, bottom, top)
        else:
            # Both the screen at Pleasant Place and the narrow storm light at 48 run low.
            # The original high light concealed the bottom of the saved pane.
            face -= build.outline([(a+.5, bottom+.71), (b-.5, bottom+.71),
                                   (b-.5, top-.5), (a+.5, top-.5)])
        mesh = build.Manifold.extrude(face, back - x).rotate([90, 0, 90]).translate([x, 0, 0]).to_mesh()
        return mesh.vert_properties, mesh.tri_verts
    if pleasant:
        # Three tall lights per opening in photo-0, the outer one on
        # the narrow leaf. The estimated arcs stay over the existing glass.
        centers = [(a + b)/2 + t * (b - a) for t in (-.32, 0, .32)]
        sill, spring, radius = bottom + .492 * (top - bottom), top - .86, .28
    else:
        # The little half-round over the panels at 39 William is also
        # visible in photo-0, between the iron rail and the cornice.
        centers = [(a + b)/2]
        sill, spring, radius = top - 1.52, top - 1.52, .79
    for mid in centers:
        points = [(mid + radius * np.cos(t), spring + radius * np.sin(t))
                  for t in np.linspace(0, np.pi, 13)]
        if sill < spring:
            points.extend([(mid - radius, sill), (mid + radius, sill)])
        face -= build.outline(points)
    mesh = build.Manifold.extrude(face, back - x).rotate([90, 0, 90]).translate([x, 0, 0]).to_mesh()
    return mesh.vert_properties, mesh.tri_verts


def thorndike_sash(name, vertices, faces):
    """109 Thorndike. The pale eyebrow follows the bowed top of the glass.

    Retain the photo's jambs, sill, meeting rail and pane depth. In the
    drawing the separate cap above them was solid. Open it to the arc
    visible in photo-0, masking the corners of the same rectangular pane.
    """
    def whole(solid):
        mesh = solid.to_mesh()
        return mesh.vert_properties[:, :3], mesh.tri_verts

    def front(section, x, end):
        return build.Manifold.extrude(section, end-x).rotate([90, 0, 90]).translate([x, 0, 0])

    def arc(r, rise):
        return [(-1.545 + r*np.cos(t), 29.32 + rise*np.sin(t)) for t in np.linspace(np.pi, 0, 25)]

    if name == "attic glass":
        v = vertices.copy()
        v[v[:, 2] > 29, 2] = 30.21
        return v, faces
    if name in ("A front", "attic casing"):
        # Cut to the back of the same reveal. Trim the existing square
        # head off the casing without shortening the two straight jambs.
        cut = build.outline(arc(1.275, .89) + [(-.27, 29), (-2.82, 29)])
        body = build.Manifold(build.Mesh(vert_properties=np.array(vertices, np.float32),
                                         tri_verts=np.array(faces, np.uint32)))
        if name == "attic casing":
            return whole(body - build.box(-34, -33, -4, 1, 29.32, 30))
        return whole(body - front(cut, -33.57, -33.05))
    if name == "attic frame":
        # The photograph reads as a single sash above the meeting rail.
        outer = build.outline(arc(1.275, .89) + [(-.27, 24.97), (-2.82, 24.97)])
        inner = build.outline(arc(1.115, .73) + [(-.43, 25.13), (-2.66, 25.13)])
        return whole(front(outer - inner, -33.30, -33.07)
                     + build.box(-33.26, -33.12, -2.71, -.38, 27.07, 27.23))
    if name in ("attic arch", "attic arch cornice", "attic arch roof"):
        # Three nested profiles for the casing, outer bead and drip.
        r, h, x, width = {
            "attic arch": (1.275, .89, -33.54, .36),
            "attic arch cornice": (1.52, 1.135, -33.60, .14),
            "attic arch roof": (1.61, 1.225, -33.67, .105),
        }[name]
        return whole(front(build.outline(arc(r, h) + arc(r+width, h+width)[::-1]), x, -33.38))
    return vertices, faces


def thorndike_entry(key, name, vertices, faces):
    """Set the existing entrance behind the two pale tread edges in photo 1273."""
    if key != THORNDIKE_RECESS:
        return vertices, faces
    if name in ("entry", "entry glass"):
        return vertices + [3.3, .36, 1.14], faces
    if name in ("A", "arched gable", "arched gable on 5"):
        # The arch springs from a projection spanning both the narrow
        # middle wall and its isolated dark foundation course.
        solid = build.Manifold(build.Mesh(vert_properties=np.array(vertices, np.float32),
                                          tri_verts=np.array(faces, np.uint32)))
        void = build.box(-22, -17.53, -4.15, 1.55, -.6, 7.97)
        cut = solid - void
        if not 0 < cut.volume() < solid.volume():
            raise ValueError(f"Check the Thorndike recess against {name}")
        mesh = cut.to_mesh()
        return mesh.vert_properties[:, :3], mesh.tri_verts
    return vertices, faces


def soden_landing(name, vertices):
    """The two ends at 10 Soden meet different grades.

    The north and south blocks in the file used the same estimated
    height. The return on the right has hits near .4 ft along its
    outer edge. In Walk the lawn there is 1.05 ft lower than on the
    left. Continue the posts and opaque foot to that lower landing.
    """
    if name not in ("right landing", "right door casing", "right door",
                    "right hood post 1", "right hood post 2"):
        return vertices
    v = np.array(vertices, float)
    if name == "right landing":
        v[v[:, 2] > 1, 2] = .265
    else:
        v[v[:, 2] < 1.45, 2] -= 1.085
    return v


def panel_moulding(x, y, low, high, width, lip=.083):
    """Raised frame on a solid part of a street door, in local feet."""
    a, b = y-width/2, y+width/2
    return (build.box(x-.067, x+.046, a, b, low, high)
            - build.box(x-.12, x+.12, a+lip, b-lip, low+lip, high-lip))


def willow_trim(x, back, outside, inside):
    """Fit the octagonal trim around the existing light, in local feet."""
    def octagon(radius):
        scale = radius / np.cos(np.pi/8)
        return build.outline([(-10.535+scale*np.cos(t), 7.92+scale*np.sin(t))
                              for t in np.arange(8)*np.pi/4+np.pi/8])
    ring = octagon(outside) - octagon(inside)
    return build.Manifold.extrude(ring, back-x).rotate([90, 0, 90]).translate([x, 0, 0])


def paired_entry(site, name, v, f):
    """Keep the measured openings. Fit the visible leaf and stair within them."""
    if site == WILLOW_LIGHT and name in ("front A window 2 casing", "front A window 2 frame"):
        # Photo-0 distinguishes this light from the rectangles above it.
        casing = name.endswith("casing")
        trim = (willow_trim(-22.354, -21.965, 1.041, .645) if casing else
                willow_trim(-22.006, -21.77, .735, .505))
        mesh = trim.to_mesh()
        return mesh.vert_properties, mesh.tri_verts
    if site == COLUMBIA_STAIR and name == "steps 2":
        # The saved estimate calls for six rises on the short rear
        # drive. The scan-based adjustment leaves a single high block.
        # The 2021 returns level off around x=27, then fall to the
        # drive at 30.2. Estimate five rises to meet Walk's grade.
        steps = build.total(build.box(23.7, 26.92+i*.82, -2.9, 3.3, -2.733, 2.6-i*.588)
                            for i in range(5))
        mesh = steps.to_mesh()
        return mesh.vert_properties, mesh.tri_verts
    if site == FRANKLIN_FAN and name == "entry steps":
        # The kit spans the whole porch. In photo-0 the stair ends
        # between two newels at y -2.49 and 1.57, near x -14.55.
        v = np.array(v, float)
        v[:, 1] = np.interp(v[:, 1], [-3.7, 4.6], [-2.72, 1.8])
    if site == HARVARD_STEPS and name == "front steps":
        # 346 Harvard. Spread the crossfall of the brick walk over the
        # four rises, keeping the landing and doorway level.
        v = np.array(v, float)
        course = np.clip((2.10 - v[:, 2]) / (2.10 + .1745), 0, 1)
        v[:, 2] += course * np.interp(v[:, 1], [-5.2, 3.9], [-.18, .18])
    if ((site == FAIRMONT_BRACKETS and name == "front door") or
            (site == FULKERSON_ROW and name in ("unit 1 door", "unit 2 door", "unit 3 door", "unit 4 door"))):
        # glass_from .9 leaves a slit even on the solid leaves. On
        # Fulkerson the other three are estimates from the nearest.
        x, a, bottom = v.min(axis=0)
        back, b, top = v.max(axis=0)
        mesh = build.box(x, back, a, b, bottom, top).to_mesh()
        return mesh.vert_properties, mesh.tri_verts
    return v, f


def omit_entry_part(site, name):
    if site == FRANKLIN_FAN:
        return name in ("entry rail 1.2", "entry post 1", "entry post 2")
    if site == FAIRMONT_BRACKETS:
        return name == "front door glass"
    if site == FULKERSON_ROW:
        return name in ("unit 1 door glass", "unit 2 door glass", "unit 3 door glass", "unit 4 door glass")
    return False


def franklin_fan():
    # The side returns meet the turned columns above the corner plinths.
    # The front railing stops either side of a narrower flight.
    white = "#eceae3"
    for column, outer, y in ((-4.2, -4.15, -2.49), (5.1, 5.05, 1.57)):
        for bar in build.rail_members({"line": [[-14.55, outer, 2.6], [-14.55, y, 2.6]]}):
            yield white, bar
        for bar in build.rail_members({"line": [[-14.75, y, 2.60], [-17.4, y, .515]]}):
            yield white, bar
        for x, base, top in [(-14.71, 2.6, 5.98), (-17.37, .515, 3.706)]:
            yield white, build.box(x-.164, x+.164, y-.164, y+.164, base-.176, top)
            yield white, build.box(x-.212, x+.212, y-.212, y+.212, top-.122, top+.044)
        yield white, build.box(-14.94, -14.26, column-.34, column+.34, 2.59, 3.21)
        yield white, build.box(-14.94, -14.26, column-.34, column+.34, 10.38, 10.76)
        for base, height, r0, r1 in ((3.18, 7.24, .238, .182), (3.21, .15, .31, .29),
                                     (5.45, .132, .25, .255), (8.79, .113, .231, .23),
                                     (10.18, .21, .214, .298)):
            yield white, build.Manifold.cylinder(height, r0, r1, 12).translate([-14.6, column, base])

    # White lattice in front of the dark plinth, on both sides
    # of the stair. Keep the solid porch underneath.
    for a, b in ((-4.23, -2.72), (1.8, 5.13)):
        yield "#494650", build.box(-14.932, -14.86, a, b, .12, 2.2)
        for sign in (-1, 1):
            for y in np.arange(a-2, b+.25, .85):
                lo, hi = max(a, y), min(b, y+2.08)
                if hi-lo < .08:
                    continue
                yield white, build.hull([[-14.98+dx, u, 1.16+sign*(u-y-1.04)+dz]
                                          for dx in (0, .087) for u in (lo, hi) for dz in (-.068, .068)])
    # Narrow sidelights read as reflected panels over the wood backing.
    # Four lights on each side in the photograph. No new room or opening.
    for y in (-2.335, 1.725):
        yield white, build.box(-10.413, -10.19, y-.428, y+.428, 2.93, 10.166)
        for z in (5.44, 6.5, 7.56, 8.62):
            yield "#445059", build.box(-10.455, -10.40, y-.241, y+.241, z, z+.996)
    yield "#b3a783", build.box(-10.15, -10.079, -1.704, 1.093, 3.05, 3.77)
    for y in (-1.004, .393):
        yield "#744c41", panel_moulding(-10.109, y, 4, 7.79, 1.07)
    yield "#bdb6b1", build.box(-10.531, -9.88, -1.82, 1.21, 2.567, 3.006)


def storm_woodwork(key):
    # The two different views of the scalloped screen show the X below.
    hamlin = key == HAMLIN_SCREEN
    white = "#e7e8e2"
    face, mid, low, high = (14.1, 7.05, 4.07, 6.64) if hamlin else (8.6, -5.355, 3.92, 6.05)

    def front(x, y, z):
        return [x, y, z] if hamlin else [y, x, z]

    if hamlin:
        # The small metal canopy has a brace on each side in photo-0.
        for y in (4.578, 9.522):
            yield "#dadcd7", build.hull([[x, y+dy, z+dz]
                                         for x, z in ((14.264, 10.709), (16.29, 11.389))
                                         for dy in (-.045, .045) for dz in (-.05, .05)])
        # Iron at both edges in the 2024 view. Estimate the open
        # ornament from the better view of the right landing in photo-0.
        ink = "#302f32"
        for y in (4.834, 9.266):
            for x, z in ((14.71, 3.53), (15.29, 3.53), (16.59, 3.53), (17.18, 3.53), (20.767, 1.017)):
                yield ink, build.box(x-.042, x+.042, y-.042, y+.042, z-.089, z+2.944)
            yield ink, build.box(14.36, 17.25, y-.054, y+.054, 6.388, 6.498)
            yield ink, build.hull([[x, y+dy, z+dz]
                                   for x, z in ((17.18, 6.43), (20.88, 3.86))
                                   for dy in (-.054, .054) for dz in (-.058, .058)])
            for z in (4.268, 5.7):
                ring = build.Manifold.cylinder(.061, .661, .661, 16) - build.Manifold.cylinder(
                    .12, .591, .591, 16).translate([0, 0, -.02])
                yield ink, ring.rotate([90, 0, 0]).translate([15.94, y+.03, z])
    for side in (-1, 1):
        yield white, build.hull([front(face+dx, mid+side*y+dy, z)
                                 for y, z in ((-.90, low), (.90, high))
                                 for dx in (-.012, .094) for dy in (-.13, .13)])
    for z in (low, high, high+.352):
        x0, y0, z0 = front(face-.008, mid-1.05, z-.07)
        x1, y1, z1 = front(face+.102, mid+1.05, z+.07)
        yield white, build.box(x0, x1, y0, y1, z0, z1)
    y = mid + (1.37 if hamlin else 1.24)
    yield "#383435", build.Manifold.cylinder(.29, .079, .091, 8).translate(front(face+.064, y, high+.17))


def harvard_entrance():
    # Projecting trim over the front door and the half-round air vent
    # in the pediment above it. The louver spacing is an estimate.
    white = "#eeeeec"
    arch = build.Manifold.cylinder(.137, 1.309, 1.309, 24).rotate([0, -90, 0])
    yield white, arch.translate([-26.559, 0, 22.821]) ^ build.box(-27, -26.4, -1.4, 1.4, 22.79, 24.2)
    for z in (22.86, 23.093, 23.326, 23.559):
        radius = np.sqrt(1.07**2 - (z-22.82)**2)
        yield "#70727b", build.box(-26.744, -26.677, -radius, radius, z, z+.106)
    yield white, build.box(-26.801, -26.567, -1.52, 1.52, 22.682, 22.879)
    yield white, build.box(-26.013, -25.44, -3.67, 2.57, 9.358, 9.55)
    for y in np.linspace(-3.48, 2.38, 22):
        yield white, build.box(-25.927, -25.788, y-.064, y+.064, 9.206, 9.39)
    for y in (-2.825, 1.725):
        for z, h in ((2.095, .461), (8.37, .17), (8.681, .212)):
            yield white, build.box(-25.873, -25.36, y-.774, y+.774, z, z+h)
        mid = -.55 + (-.67 if y < 0 else .67)
        yield "#28252a", panel_moulding(-25.121, mid, 2.59, 4.575, 1.024)
    for y in (-4.17, 3.07):
        yield "#302f2d", build.box(-25.63, -25.24, y-.188, y+.188, 8.35, 8.98)
        yield "#bfa977", build.box(-25.97, -25.554, y-.236, y+.236, 8.22, 8.895)
        yield "#383738", build.Manifold.cylinder(.309, .416, .085, 8).translate([-25.757, y, 8.885])
        yield "#383738", build.Manifold.cylinder(.242, .058, .33, 8).translate([-25.757, y, 8.233])
    # Two vertical glazing bars and two shorter rails, just proud of
    # the high sash. Keep them off the glass at x -25.06.
    for y in (-.8585, -.2415):
        yield "#272930", build.box(-25.146, -25.081, y-.042, y+.042, 5.082, 7.728)
    for z in (5.952, 6.855):
        yield "#272930", build.box(-25.134, -25.084, -1.442, .342, z-.041, z+.041)
    # Brick risers and stone nosings. Match the tread crossfall below.
    for i, z in enumerate((1.531, .963, .394)):
        x = -28.9 - i
        stone = build.hull([[u, y, z+dz+fall*(i+1)/4]
                            for u in (x-1.08, x+.075) for y, fall in ((-5.237, -.18), (3.937, .18))
                            for dz in (-.165, .02)])
        yield "#aca9a4", stone
    for y, fall in ((-5., -.18), (3.7, .18)):
        end = .394 + .75*fall
        for x, z in ((-28.71, 2.1), (-31.529, end)):
            yield "#272725", build.box(x-.059, x+.059, y-.065, y+.065, z-.114, z+2.97)
        yield "#272725", build.hull([[x, y+dy, z+height]
                                      for x, z in ((-28.725, 2.10), (-31.60, end))
                                      for dy in (-.077, .077) for height in (2.819, 2.957)])


def paired_woodwork(site):
    """Street details estimated from photo-0, limited to the saved revisions."""
    if site == PLEASANT_DRIVE:
        # The two painted consoles, dark box and pale front rail are
        # visible in the two 6322 exposures. Keep the recorded brackets.
        for x in (-9.8, -4.9):
            yield "#97a8a5", build.hull([(u, y, z) for u in (x-.128, x+.128)
                                         for y, z in ((15.6, 9.51), (15.6, 11.12), (17.24, 11.12))])
            yield "#c5cfc9", build.box(x-.247, x+.247, 15.14, 15.76, 9.171, 9.328)
        yield "#423c37", build.box(-10.494, -9.345, 15.015, 15.916, 5.732, 6.468)
        yield "#2f3031", build.box(-10.569, -9.27, 15.032, 15.97, 6.409, 6.547)
        yield "#e6e5df", build.box(-8.539, -6.261, 14.849, 14.966, 7.521, 7.609)
    elif site == WEBSTER_SCREENS:
        # In photo-1 both storm doors have a pierced upper half with a
        # narrow rail above the solid lower panel.
        for center in (4.85, 8.45):
            yield "#ece8dd", panel_moulding(-20.2, center, 4.327, 6.556, 2.18, .093)
            yield "#474545", build.box(-20.35, -20.163, center-1.32, center-1.233, 6.33, 6.77)
    elif site == GORE_LIGHTS:
        # Both sills meet the edge of the pavement. Depth and color
        # are estimates. Keep them clear of the saved glass.
        yield "#aaa69c", build.box(-13.032, -12.447, -7.793, -4.637, -.47, .585)
        for y in (-6.832, -5.598):
            for a, b in ((.939, 3.08), (3.777, 5.823)):
                yield "#aa4725", panel_moulding(-12.5, y, a, b, 1.03, .076)
        yield "#c28f4e", build.box(-12.599, -12.474, -6.741, -5.689, 3.273, 3.51)
        yield "#694b29", build.box(-12.646, -12.554, -6.618, -5.812, 3.355, 3.455)
    elif site == FIFTH_FAN:
        yield "#afaca2", build.box(-10.754, -10.14, 6.237, 9.483, -.71, .379)
        for y in (7.225, 8.495):
            for a, b in ((.791, 3.845), (4.208, 5.098)):
                yield "#54362a", panel_moulding(-10.2, y, a, b, 1.066)
        # Narrow boards above the recessed door and flutes in the lintel.
        for y in np.linspace(6.11, 9.48, 9):
            yield "#b0aea6", build.box(-10.535, -10.46, y-.021, y+.021, 7.35, 11.234)
        for y in np.linspace(4.392, 10.732, 17):
            yield "#b1aea6", build.box(-10.997, -10.91, y-.03, y+.03, 11.29, 12.388)
    if site == FRANKLIN_FAN:
        yield from franklin_fan()
    elif site == FAIRMONT_BRACKETS:
        for y in (-13.019, -11.777):
            yield "#6e351f", panel_moulding(-9.514, y, 5.635, 10.986, .99, .094)
            yield "#88472b", build.box(-9.549, -9.482, y-.31, y+.31, 5.845, 10.776)
        yield "#433a32", build.box(-9.998, -9.663, -15.753, -14.401, 7.806, 8.925)
        yield "#51463b", build.box(-10.057, -9.634, -15.798, -14.356, 8.814, 9.012)
        for y in (-15.41, -9.42):
            yield "#bfb29e", build.box(-10.14, -9.618, y-.188, y+.188, 11.446, 11.67)
            yield "#bfb29e", build.Manifold.cylinder(.454, .426, .123, 10).translate([-10.146, y, 11.095])
    elif site in (HAMLIN_SCREEN, EIGHTH_SCREEN):
        yield from storm_woodwork(site)
    elif site == FULKERSON_ROW:
        # Only the nearest mail slot is resolved in photo-0.
        yield "#bbb6a8", build.box(-16.629, -16.488, 17.206, 18.05, 5.428, 5.681)
    elif site == HARVARD_STEPS:
        yield from harvard_entrance()
    elif site == WILLOW_LIGHT:
        yield "#d4d5d8", panel_moulding(-21.9, -5.84, 2.481, 4.692, 2.18)
        yield "#47434a", build.box(-22.055, -21.851, -7.249, -7.122, 5.078, 5.527)
        yield "#80848e", willow_trim(-22.18, -21.961, .647, .562)
        # Pale projecting caps on the two exposed brick treads.
        for x, z in ((-29.27, .82), (-28.32, 1.51)):
            yield "#aaa39a", build.box(x, x+1.041, -13.251, -3.549, z-.074, z+.009)
    elif site == COLUMBIA_STAIR:
        for y in (6.586, 7.754):
            yield "#67708b", panel_moulding(-22.7, y, 4.449, 8.452, .916)
        # Both 2023 and 2024 City views show a dark door here,
        # directly under the middle window. The old estimate stops
        # at a window sill. Keep the upper light, extend the trim
        # to the landing and estimate the opaque panel below it.
        yield "#464341", build.box(24.558, 24.738, -.672, 1.872, 2.574, 6.513)
        for y in (-1.019, 1.812):
            yield "#dcdcd5", build.box(24.554, 24.854, y, y+.409, 2.594, 6.263)
        # The cheek walls follow the fall of the stair in photo-0.
        for y in (3.307, 10.107):
            yield "#918e84", build.hull([(x, y+dy, z) for dy in (0, .686)
                                          for x, h in ((-29.49, 2.152), (-26.54, 5.989))
                                          for z in (-1.443, h)])
    elif site == COLUMBIA_PAIR:
        # The center rail is visible in photo-1. Post spacing and the
        # tread below the door on the return are estimates.
        yield "#343339", build.hull([(x, y, z+dz) for y in (.966, 1.095)
                                     for x, z in ((-53.976, 3.519), (-47.455, 7.14))
                                     for dz in (0, .15)])
        for x, z, h in ((-53.756, .66, 3.701), (-50.912, 2.17, 5.296), (-47.51, 4.24, 7.211)):
            yield "#302f33", build.box(x-.058, x+.058, .974, 1.087, z, h)
        yield "#a6a49f", build.box(19.326, 23.1, -22.903, -21.333, -.598, .94)
    elif site == WARREN_SHOP:
        # A shallow hem below the awning. Do not infer shop lettering.
        yield "#434754", build.box(-30.392, -30.303, -14.506, 17.306, 7.157, 7.291)
        for y in (13.413, 14.337):
            yield "#d1d3d2", panel_moulding(-28.2, y, 1.117, 5.235, .768)
        yield "#524744", build.box(-28.383, -28.115, -10.941, -9.06, 5.437, 5.538)


def howard_rail():
    """The short flared stairs at 80–86 Howard, leaving the way in open.

    The left rail is visible at the edge of photo-0. The separate
    side stair is clearer in the 2021 listing for 80 Howard, p. 5.
    Estimate post spacing and return lengths against the treads.
    """
    white = "#e7e7e4"
    for a, b, y, end, z, top, count in ((-36.77, -34.37, 10.895, -34.37, .586, 2.8, 5),
                                     (5.21, 8.43, -14.46, 12.03, .813, 3, 7)):
        for t, base in ((a, z), (b, top)):
            yield white, build.box(t-.124, t+.124, y-.12, y+.12, base-.235, base+3.059)
            yield white, build.box(t-.164, t+.164, y-.16, y+.16, base+3.015, base+3.107)
        for left, right, bottom, high, n in [(a, b, z, top, count), (b, end, top, top, count)]:
            if left == right:
                continue
            for rise in (.399, 2.878):
                yield white, build.hull([[u, y+dy, v+rise+dz]
                                         for u, v in ((left, bottom), (right, high))
                                         for dy in (-.081, .081) for dz in (-.058, .058)])
            for i in range(1, n):
                u = left + (right-left)*i/n
                v = bottom + (high-bottom)*i/n
                yield white, build.box(u-.043, u+.043, y-.043, y+.043, v+.365, v+2.94)


def callender_frame(vertices):
    """5 Callender. The lower sashes either side of the lights on the
    Community Center's FY27 project photo have narrow perimeter lights.
    Fit their bars inside the measured openings, keeping the glazing.
    """
    x, a, bottom = np.min(vertices, axis=0)
    end, b, top = np.max(vertices, axis=0)
    frame = (build.box(x, end, a, b, bottom, top)
             - build.box(x-.1, end+.1, a+.16, b-.16, bottom+.16, top-.16))
    for y in (a+.24*(b-a), a+.615*(b-a)):
        frame += build.box(x, end, y-.059, y+.059, bottom, top)
    for z in (bottom+.213*(top-bottom), bottom+.792*(top-bottom)):
        frame += build.box(x, end, a, b, z-.072, z+.072)
    mesh = frame.to_mesh()
    return mesh.vert_properties, mesh.tri_verts


def callender_entry():
    # The dark pair under the canopy shares a single glazed opening.
    # Estimate the division and the two lights above the front ramp.
    yield "#303136", build.box(-53.33, -53.086, 2.523, 2.677, 5.147, 12.086)
    for y in (1.765, 3.435):
        yield "#353638", build.box(-53.272, -53.087, y-.762, y+.762, 5.172, 7.961)
        yield "#63605d", build.box(-53.312, -53.109, y-.762, y+.762, 7.942, 8.11)
    yield "#d7d2c8", build.box(-53.506, -53.267, .79, 4.41, 12.122, 12.369)
    for y in (18.062, 35.405):
        yield "#272932", build.box(-54.029, -53.29, y-.64, y+.64, 14.761, 15.436)
        yield "#9f9a90", build.box(-54.114, -53.97, y-.453, y+.453, 14.879, 15.283)


def howard_porch():
    """The recessed entrance and angled return at 80–86 Howard.

    See MLS PIN 72138207, photo 1 (2017):
    https://ssl.cdn-redfin.com/photo/52/bigphoto/207/72138207_1.jpg
    Register the frontal view on the upper corners and the wood bay.
    Estimate the widths, depths and sill heights. Only the two high
    lights show above the van, so leave the lower leaves plain. These
    three extra panes do not take part in the saved camera solve.
    """
    cream = "#e6e5dd"
    for y in (9.92, 5.84):
        frame = (build.box(-30.854, -30.32, y-1.792, y+1.792, 2.72, 10.654)
                 - build.box(-31, -30.541, y-1.492, y+1.492, 2.751, 9.314))
        yield cream, frame
        yield "#f2eee7", panel_moulding(-30.887, y, 9.698, 10.585, 3.22)
        leaf = (build.box(-30.731, -30.479, y-1.522, y+1.522, 2.762, 9.351)
                - build.box(-31, -30.39, y-.853, y+.853, 7.43, 8.604))
        yield "#333337", leaf
        yield "#6c6960", panel_moulding(-30.77, y, 7.353, 8.681, 1.854, .08)
        yield "glass", build.box(-30.664, -30.543, y-.871, y+.871, 7.419, 8.615)
    # Follow the sloped underside of the porch roof.
    yield "#e8d7bc", build.hull([[x, y, 11.49+.2*(x+35.3)+h]
                                for x in (-32.94, -32.21) for y in (7.461, 8.248)
                                for h in (-.159, .067)])

    # Close the reentrant angle between the low bay and the wall at
    # the entrance. Keep both original window openings and roof edges.
    def diagonal(solid):
        return solid.rotate([0, 0, -45]).translate([-37.25, -.8, 0])

    face = build.outline([(-.074, -1.687), (-.074, 1.687),
                          (.25, 1.687), (1.83, 0), (.25, -1.687)])
    wall = build.Manifold.extrude(face, 12.664).translate([0, 0, -.51])
    wall -= build.box(-.51, .43, -.844, .844, 4.606, 10.252)
    yield cream, diagonal(wall)
    yield "glass", diagonal(build.box(.087, .193, -.877, .877, 4.551, 10.274))
    yield "#efede5", diagonal(build.box(-.12, .169, -.9, .9, 7.294, 7.441))
    yield "#ecebe2", diagonal(build.box(-.244, .067, -1.088, 1.088, 4.376, 4.598))
    for z, top in ((.06, 4.391), (10.62, 11.509)):
        yield "#66605a", diagonal(build.box(-.094, .023, -.9, .9, z, top))


def callender_ramp():
    """Follow the three legs of the sidewalk approach at 5 Callender.

    The mapped run at x -65.7 to -62.1 and the low returns along it
    continue down from the two saved slopes. Level the turns across
    both runs at the measured 1.36 and 3.13 ft. Estimate the thin
    ironwork from the 2014 photo. Leave both turns open.
    """
    for left, right, profile in (
        (-65.7, -62.1, [(9.3, 1.36), (13.6, 1.36), (27.9, .227), (28.6, .227)]),
        (-62.1, -58.25, [(9.3, 1.36), (13.6, 1.36), (35, 3.13), (39.7, 3.13)]),
        (-58.25, -53.3, [(9.1, 5), (10, 5), (35, 3.13), (39.7, 3.13)]),
    ):
        side = build.outline([*profile, (profile[-1][0], -1), (profile[0][0], -1)])
        yield "#b3aea4", build.Manifold.extrude(side, right-left).rotate([90, 0, 90]).translate([left, 0, 0])

    iron = "#313233"
    for x, path in (
        (-65.55, [(9.45, 1.36), (13.6, 1.36), (27.9, .227)]),
        (-62.04, [(13.72, 1.37), (35, 3.13), (39.5, 3.13)]),
        (-58.14, [(9.48, 5), (10, 5), (34.92, 3.14)]),
    ):
        for y, z in path:
            yield iron, build.box(x-.063, x+.063, y-.063, y+.063, z-.15, z+3)
        for (y, z), (end, top) in zip(path, path[1:]):
            for h in (.33, 1.6, 2.94):
                yield iron, build.hull([[x+dx, u, v+h+dz] for u, v in ((y, z), (end, top))
                                        for dx in (-.055, .055) for dz in (-.052, .052)])
            count = int(np.ceil((end-y) / (.49 if x > -62.1 else 4.4)))
            for i in range(1, count):
                a = y + (end-y)*i/count
                b = z + (top-z)*i/count
                yield iron, build.box(x-.031, x+.031, a-.031, a+.031, b-.055, b+2.96)
    for y, left, right, z in ((9.45, -65.55, -58.2, 1.36), (39.5, -62.04, -54, 3.13)):
        for h in (.33, 1.6, 2.94):
            yield iron, build.box(left, right, y-.055, y+.055, z+h-.05, z+h+.05)
        for x in np.linspace(left, right, 17 if z > 3 else 4)[1:]:
            yield iron, build.box(x-.031, x+.031, y-.031, y+.031, z-.1, z+2.96)


def medeiros_brackets():
    """Pierce the two square cheek pieces under the rear house's hood.
    Keep both existing seats. The brace profile is approximate.
    """
    outer = build.outline([(13.1, 6.2), (13.39, 6.2), (15.2, 8.22), (15.2, 8.6), (13.1, 8.6)])
    hole = build.outline([(13.45, 6.84), (14.77, 8.28), (13.45, 8.28)])
    bracket = build.Manifold.extrude(outer - hole, .35).rotate([90, 0, 90])
    return build.total([bracket.translate([x, 0, 0]) for x in (-1.975, 7.925)]).to_mesh()


def porch_woodwork(key):
    """Street photographs, in the saved local frames. Depths, moulding
    profiles and hardware are estimates. Keep the original glass rectangles.
    """
    if key == SPRING_PAIR:
        # Photo-0. Two deep recesses under a common corrugated awning.
        # Only a sliver of the far door is visible. Keep its plain leaf.
        # Both recesses have a shallow peak beneath the awning. Keep
        # the header inside the gap between the existing wall returns.
        for a, b in ((-6.4, -.9), (2.2, 7)):
            edges = [(a, 10.25), ((a+b)/2, 10.98), (b, 10.25), (b, 11.18), (a, 11.18)]
            yield "#e4e0d9", build.Manifold.extrude(build.outline(edges), .31).rotate(
                [90, 0, 90]).translate([-17.34, 0, 0])
        for y in (-8.27, .48, 8.47):
            yield "#aba9a3", build.hull([[x, y+d, z+h]
                                         for x, z in ((-17.15, 11.1), (-19.66, 11.60))
                                         for d in (-.047, .047) for h in (0, .09)])
        for y in (-6.36, -.94, 2.24, 6.96):
            yield "#ece9e3", build.box(-17.28, -17.06, y-.077, y+.077, 2.06, 11.54)
        for y in (-6.36, 2.24):
            yield "#343132", build.box(-15.47, -14.43, y-.13, y+.22, 5.53, 6.36)
        yield "#c0a364", build.box(-13.61, -13.48, 2.6, 2.74, 5.17, 5.39)
        return
    if key == MEDEIROS_REAR:
        # The basement sill is lower than the side door. A low step
        # under the canopy bridges the remaining drop to the shared drive.
        # Photo-1 shows a toothed edge under the hood. Both archive
        # views show the row of six meters on the short return.
        for x in np.linspace(-1.65, 7.95, 17):
            yield "#d4d5d6", build.box(x-.116, x+.116, 15.07, 15.63, 8.29, 8.67)
        yield "#ccccca", build.box(-2.14, 8.44, 15.49, 15.68, 8.13, 8.36)
        for y in np.linspace(6.48, 10.22, 6):
            yield "#5e605d", build.Manifold.cylinder(.43, .294, .276, 12).rotate(
                [0, -90, 0]).translate([-32.16, y, 3.35])
            yield "#a8a79c", build.Manifold.cylinder(.087, .21, .214, 12).rotate(
                [0, -90, 0]).translate([-32.55, y, 3.35])
            yield "#676965", build.box(-32.066, -31.94, y-.055, y+.055, 2.39, 2.98)
        yield "#a6a5a0", build.box(1.02, 5.08, 13.1, 14.87, -.92, .061)
        yield "#cecdc7", build.box(1.41, 4.69, 12.97, 13.49, -.06, .602)
        return
    if key == WILLOW_PORCH:
        # Photo-0. Three bars at each side of the brick flight and a
        # pale kick plate. The red-brown risers end at the white nosing.
        for y in (5.98, 12.56):
            for high in (6.42, 5.46, 4.5):
                yield "#323339", build.hull([[x, y + d, z + h]
                                             for x, z in ((-47.98, high), (-52.32, high-3))
                                             for d in (-.053, .053) for h in (-.085, .04)])
            yield "#323339", build.box(-52.39, -52.25, y-.069, y+.069, .36, 3.45)
        for i in range(5):
            x = -48.3 - i * .9
            yield "#994f42", build.box(x-.025, x+.047, 5.63, 12.67, 2.887-i*.62, 3.402-i*.62)
        yield "#7a7974", build.box(-41.95, -41.28, 7.04, 9.86, 3.4, 4.19)
        yield "#ccbfae", build.box(-41.36, -41.27, 7.13, 9.77, 4.19, 4.93)
        return
    if key == MEDEIROS_BAY:
        # The narrow return off Marcella appears in both archive views.
        # Photo-1 gives the doorway. Estimate the five risers between
        # its sill and the sidewalk. The rail is partly behind the car.
        top, rise = 3.46, (3.46 - .49) / 5
        for i in range(5):
            y = -22.74 - .785 * i
            yield "#a09a90", build.box(14.52, 18.38, y, -21.32 if i == 0 else y+.8,
                                       -.25, top - i * rise)
        for x in (14.68, 18.22):
            yield "#3d3834", build.hull([[x+dx, y, z+h] for dx in (-.053, .053)
                                         for y, z in ((-21.48, 6.16), (-25.54, 3.73))
                                         for h in (0, .117)])
            yield "#3d3834", build.box(x-.053, x+.053, -25.60, -25.48, 1.03, 3.81)
        return
    if key == LINCOLN_PORCH:
        # Photo-1 shows paired red rings on the posts, a pierced red
        # storm door, two panels below the glass and a dark mail slot.
        red, dark = "#a1323d", "#862d34"
        for y in (-10.10, -2.70):
            for z in (5.42, 5.74, 9.37, 9.82, 10.89):
                yield red, build.box(-24.20, -23.60, y-.30, y+.30, z, z+.110)
            yield "#dcd7cf", build.box(-24.23, -23.57, y-.33, y+.33, 10.12, 10.44)
        bars = []
        for y in (-7.235, -5.495):
            bars.append(build.box(-21.16, -21.08, y-.041, y+.041, 6.50, 9.98))
        for z in (6.90, 8.04, 8.40, 9.62):
            bars.append(build.box(-21.16, -21.08, -7.33, -5.40, z, z+.073))
        for i in range(6):
            y = -7.145 + i * .31
            for z in (6.48, 8.04, 9.62):
                bars.append(build.box(-21.16, -21.08, y-.031, y+.031, z, z+.385))
        yield red, build.total(bars)
        for y in (-6.92, -5.81):
            yield dark, build.box(-21.154, -21.08, y-.44, y+.44, 3.78, 5.49)
            yield red, build.box(-21.192, -21.15, y-.33, y+.33, 3.91, 5.36)
        yield "#594842", build.box(-21.173, -21.08, -6.79, -5.96, 5.94, 6.16)
        return
    if key == MARCELLA_PAIR:
        # Narrow thresholds below the two tall lights. Both are set
        # back from the public sidewalk under the arched heads.
        for a, b, z in ((-16.92, -13.34, .88), (12.49, 16.37, .95)):
            x = -22.72 if a < 0 else -21.89
            yield "#8e8980", build.box(x, -21.26, a-.18, b+.18, -.12, z-.012)
            yield "#2c2c2e", build.box(-21.396, -21.28, a+.08, b-.08, z+3.21, z+3.33)
        return
    if key == CARLISLE_FOUR:
        # Photo-0, four distinct door boxes. Paired bells on the stiles,
        # a mail slot under each of the middle lights, raised panels below.
        for a, b, z in ((3.61, 6.88, 3.40), (-.20, 2.45, 3.29),
                        (-3.89, -1.14, 3.32), (-7.20, -4.86, 3)):
            if z > 3:
                yield "#827364", build.box(-25.03, -24.53, a, b, 2.92, z)
            for h in (.55, 1.91):
                yield "#342424", build.box(-24.65, -24.56, a+.33, b-.33, z+h, z+h+.94)
                yield "#55352c", build.box(-24.69, -24.64, a+.47, b-.47, z+h+.118, z+h+.818)
        # A single handrail running from the middle post, between
        # the two approaches. Its foot is hidden by a parked car.
        yield "#3a3537", build.hull([[x, y, z+h]
                                     for x, z in ((-27.47, 5.59), (-31.17, 3.17))
                                     for y in (-.596, -.48) for h in (0, .128)])
        yield "#3a3537", build.box(-31.23, -31.10, -.602, -.474, .55, 3.26)
        for y, slot in ((3.18, 1.14), (-4.39, -2.52)):
            yield "#b9aa84", build.box(-24.986, -24.735, y-.178, y+.178, 6.5, 7.61)
            for z in (6.75, 7.315):
                yield "#6e5940", build.box(-25.01, -24.97, y-.068, y+.068, z, z+.122)
            yield "#c4ab78", build.box(-24.74, -24.57, slot-.496, slot+.496, 6.36, 6.55)
        return
    if key == HARDING_CORNER:
        # The dark leaf in photo-0 sits inside the broad pale trim.
        # The car hides the threshold. Keep it close to sidewalk height.
        yield "#aaa6a1", build.box(-14.40, -11.70, -15.21, -13.25, -.27, .69)
        return
    if key == NORFOLK_FRONT:
        # The frontmost door in the shared Norfolk photograph has a
        # white storm grille. Keep it off the vestibule in the shadow.
        white = "#e4e4df"
        for y in (-6.83, -6.49, -6.14, -5.79, -5.45):
            yield white, build.box(-18.917, -18.86, y-.024, y+.024, 4.42, 10.10)
        for z in (4.36, 7.38, 9.99):
            yield white, build.box(-18.944, -18.78, -7.25, -5, z, z+.136)
        for y in (-7.18, -5.09):
            yield white, build.box(-18.933, -18.78, y-.07, y+.07, 4.12, 10.25)
        return
    if key == PEARL_GABLE:
        # White bargeboards, boxed ends and a pale surround around the bay.
        ridge = (33.2 - 32.05) / (.618 + .602)
        for y0, y1, slope, constant in ((-14.8, ridge, .602, 32.05), (ridge, 15.6, -.618, 33.2)):
            yield "#e7e6df", build.hull([[x, y, slope * y + constant + z]
                                         for x in (-28.695, -28.46) for y in (y0, y1) for z in (-.686, -.056)])
        for y in (-13.3, 13.86):
            yield "#d9d9d5", build.box(-27.186, -26.94, y - .124, y + .124, 3.04, 23.34)
        for y in (5.25, 11.55):
            yield "#efeee9", build.box(-28.785, -28.49, y - .139, y + .139, 3.61, 13.2)
        yield "#d3d0c8", build.box(-28.98, -28.57, 5.09, 11.71, 12.68, 13.18)
        return

    if key == THORNDIKE_FANS:
        # The street photo shows two mailboxes on each side, the right
        # ones stacked against the casing. A pale cornice rims the hood.
        for y, z in ((4.58, 7.59), (5.82, 7.59), (-4.72, 8.41), (-4.72, 7.17)):
            yield "#373333", build.box(-34.5, -33.95, y - .58, y + .58, z - .319, z + .319)
            yield "#605750", build.box(-34.57, -34, y - .62, y + .62, z + .22, z + .38)
        for x, z in ((-38.54, 12.59), (-38.44, 12.27)):
            yield "#ede8dc", build.box(x, -37.8, -6.54, 6.55, z, z + .184)
        return

    if key == CALLENDER_RAMP:
        yield from callender_ramp()
        yield from callender_entry()
        return
    if key == FAIRMONT_BAYS:
        # The brass mail plate and transom rail of the dark leaf at
        # the right. The shrub masks the foot of its neighbor.
        yield "#b5a064", build.box(-28.954, -28.79, -2.75, -1.65, 6.30, 6.49)
        yield "#25272a", build.box(-28.925, -28.83, -3.55, -.84, 9.76, 9.91)
        return
    if key == KINNAIRD:
        # The mail slots are set into the two glazed storm doors.
        for y, z in ((1.91, 6.3), (-3.01, 5.86)):
            yield "#a89155", build.box(-15.896, -15.681, y-.535, y+.535, z, z+.19)
        # The open ironwork on the right in photo-0 continues down
        # the stair. Keep the landing rail and tie its end to the deck.
        iron = "#373638"
        yield iron, build.box(-19.32, -19.20, -4.56, -4.39, 3.38, 6.329)
        yield iron, build.box(-24.073, -23.953, -4.362, -4.242, .979, 4.022)
        for dz in (.458, 2.8):
            yield iron, build.hull([[x, y+dy, z+dz+h]
                                    for x, y, z in ((-24.041, -4.309, 1.163), (-19.23, -4.441, 3.497))
                                    for dy in (-.049, .049) for h in (-.055, .055)])
        for t in np.linspace(.1, .9, 9):
            x, y, z = -24.041+4.811*t, -4.309-.132*t, 1.163+2.334*t
            yield iron, build.box(x-.034, x+.034, y-.034, y+.034, z+.412, z+2.835)
        return
    if key == AUBURN_GABLE:
        # Photo-1. Six raised panels, two sidelights with a projecting
        # sill and a white rail below the fan. The solid dark leaf
        # behind the new mouldings already covers the backing pane.
        for y in (-.794, .374):
            for lo, hi in ((4.045, 5.552), (6.031, 8.117), (8.443, 9.308)):
                yield "#312f2e", panel_moulding(-34.7, y, lo, hi, .896)
        for y in (-2.605, 2.214):
            yield "#e9ebec", build.box(-34.994, -34.7, y-.447, y+.447, 6.861, 7.005)
        yield "#e9ebec", build.box(-34.986, -34.58, -3.76, 2.939, 10.25, 10.59)
        yield "#b5a482", build.box(-34.919, -34.641, .687, 1.135, 5.892, 6.014)
        return
    if key == WESTERN_ARCH:
        # The narrow moulding projects in front of the cut scrolls.
        angles = np.linspace(0, np.pi, 33)
        edge = [(5.675+3.302*np.cos(t), 7+3.43*np.sin(t)) for t in angles]
        edge += [(5.675+3.489*np.cos(t), 7+3.674*np.sin(t)) for t in angles[::-1]]
        yield "#e6e3da", build.Manifold.extrude(build.outline(edge), .118).rotate(
            [90, 0, 90]).translate([-24.43, 0, 0])
        yield "#e2e0d9", build.box(-24.532, -24.314, 5.478, 5.872, 10.219, 10.859)
        yield "#deddd8", build.box(-24.489, -24.355, 5.588, 5.762, 9.966, 10.35)
        return
    if key == WESTERN_PAIR:
        # The narrow dark mouldings pick out three pairs on each leaf.
        # Keep both openings through the small top pair.
        for y in (2.7, -2.5):
            for u in (y-.54, y+.54):
                for lo, hi in ((3.24, 5.067), (5.605, 7.61), (7.952, 8.611)):
                    yield "#382d35", panel_moulding(-25.3, u, lo, hi, .755, .091)
        return
    if key == JAY_BAY:
        # The vertical lights run almost to the foot of both leaves.
        for y in (.995, -2.16):
            for u in (y-.556, y+.556):
                yield "#ede9de", panel_moulding(-25.8, u, 5.861, 11.167, .889, .097)
                for z in (7.018, 8.027, 9.044, 10.062):
                    yield "#ede9de", build.box(-25.866, -25.724, u-.384, u+.384, z, z+.053)
        return
    if key == HOWARD_PANELS:
        # Two rows of raised green panels above the old fence rail.
        # The bottom is hidden. Keep the saved leaf below the rail.
        for y in (-7.16, -6.35, -5.54):
            for lo, hi in ((6.07, 7.101), (7.328, 8.285)):
                yield "#17532f", panel_moulding(-28.1, y, lo, hi, .667, .062)
        return
    if key == HOWARD_BAY:
        yield from howard_rail()
        # Side entry only. The front door is hidden. Boarded surround,
        # shallow paired panels and dark box in MLS 72894794, page 5.
        for a, b in ((-14.61, -13.64), (-10.56, -10.32)):
            yield "#b18a62", build.box(11.917, 12.175, a, b, 3.061, 10.356)
        yield "#b18a62", build.box(11.915, 12.22, -14.61, -10.32, 10.2, 11.411)
        yield "#363638", build.box(11.584, 12.02, -14.52, -13.79, 6.155, 7.239)
        for y in (-12.626, -11.574):
            yield "#55595e", panel_moulding(12.3, y, 3.734, 7.627, .775, .061)
        return
    if key == FRANKLIN_PLACE:
        # 369 Franklin. The pale step in photo-0 is on the left of the
        # courtyard screen. Returns along y 8 to 12 climb at x -36 to
        # -34 and level off at 1.05 ft. Estimate one exposed tread above
        # the higher Walk paving. Keep the opening behind the screen.
        yield "#ad9181", build.box(-36.27, -34.84, 6.086, 12.712, -.353, .701)
        yield "#b7a598", build.box(-35.07, -26.169, 6.068, 12.748, -.367, 1.047)
        yield "#b7a598", build.box(-26.32, -15.85, -12.604, 7.709, -.367, 1.039)
        return
    if key == TREMONT_VIOLET:
        # 3–5 Tremont. Violet scallops hang from a white shelf. The
        # vertical pairs of panels are on the right return, not a third leaf.
        # A white corner board, narrow brackets above the bay, and
        # varnished cap rails on the two white balustrades.
        yield "#ecece8", build.box(-29.235, -28.75, 11.26, 11.724, 11.14, 32.99)
        yield "#e6e6ea", build.box(-29.419, -29.05, 1.57, 11.921, 32.883, 33.106)
        for x, first, last, count in ((-30.02, 2.65, 11.75, 10), (-32.56, -8.11, -1.11, 8)):
            for y in np.linspace(first, last, count):
                yield "#ebeae8", build.box(x, x+.68, y-.166, y+.166, 33.82, 34.28)
                yield "#e0e0dd", build.box(x+.093, x+.541, y-.128, y+.128, 33.68, 33.94)
        for y in (3.4, 11.5):
            cap = build.outline([(-33.44, 2.919), (-29.403, 5.644), (-29.403, 5.791), (-33.44, 3.066)])
            yield "#b18654", build.Manifold.extrude(cap, .247).rotate([90, 0, 0]).translate([0, y+.123, 0])
        lilac, plum = "#726ca5", "#514879"
        yield "#efeeeb", build.box(-31.6, -30.95, 2.27, 12.04, 11.15, 11.33)
        for center in (3.57, 5.96, 8.35, 10.74):
            skirt = [(center + 1.195, 11.22), (center - 1.195, 11.22)]
            skirt += [(center - 1.195*np.cos(t), 11.13 - .34*np.sin(t)) for t in np.linspace(0, np.pi, 11)]
            yield lilac, build.Manifold.extrude(build.outline(skirt), .14).rotate([90, 0, 90]).translate([-31.41, 0, 0])
        for y in np.linspace(2.02, 12.28, 31):
            yield "#edece9", build.box(-31.69, -31.26, y-.077, y+.077, 12.42, 12.73)
        for y in (3.68, 4.51):
            for low, high in ((3.14, 5.29), (5.84, 8.04), (8.59, 10.73)):
                yield lilac, build.box(-29.36, -29.28, y-.218, y+.218, low, high)
                yield plum, build.box(-29.377, -29.31, y-.20, y+.20, low+.04, high-.04)
        for a, b in ((5.4, 8.1), (9, 11)):
            for z in (3.45, 5.12):
                yield plum, build.box(-28.938, -28.88, a+.34, b-.34, z, z+1.07)
                yield lilac, build.box(-28.96, -28.92, a+.423, b-.423, z+.094, z+.976)
            y = b-.23
            yield "#9e8049", build.box(-29.067, -28.89, y-.08, y+.08, 5.77, 6.01)
        yield "#48404b", build.box(-29.02, -28.92, 6.22, 7.29, 3.89, 4.09)
        yield "#363233", build.box(-29.89, -29.26, 8.51, 8.71, 9.41, 9.6)
        yield "#c3b79b", build.Manifold.cylinder(.44, .108, .236, 10).translate([-29.81, 8.61, 9.07])
        return
    if key == OTIS_HOOD:
        # 184–186 Otis. Dark, stepped corbels under the cream fascia
        # and twin letter boxes across a single, divided side panel.
        red = "#6d3935"
        # The hairline red paint runs outside the cream window casing.
        for x, a, b, low, top in ((-26.86, 5.58, 9.06, 24.84, 30.4),
                                  (-26.86, 5.38, 8.89, 14.42, 19.92),
                                  (-28.86, -6.09, -2.62, 25.17, 30.61),
                                  (-28.86, -6.27, -2.71, 14.72, 20.39),
                                  (-28.86, -6.31, -2.68, 4.65, 10.31)):
            yield red, build.box(x-.049, x+.16, a-.082, a+.016, low+.03, top-.024)
            yield red, build.box(x-.049, x+.16, b-.016, b+.082, low+.03, top-.024)
            yield red, build.box(x-.073, x+.15, a-.098, b+.098, top-.047, top+.059)
            yield "#ece5d6", build.box(x-.148, x+.08, a-.12, b+.12, low-.075, low+.055)
        outline = [(-28.78, 11.34), (-28.78, 11.09), (-28.53, 11.09),
                   (-28.53, 10.85), (-28.26, 10.85), (-28.13, 10.44),
                   (-27.72, 10.26), (-27.52, 10.00), (-27.51, 9.76),
                   (-27.26, 9.57), (-27.26, 9.29), (-26.84, 9.29), (-26.84, 11.34)]
        for y in (3.99, 11.47):
            yield red, build.Manifold.extrude(build.outline(outline), .33).rotate([90, 0, 0]).translate([0, y+.165, 0])
            yield "#804a43", build.box(-28.97, -26.72, y-.264, y+.264, 11.16, 11.35)
        yield "#efe6ce", build.box(-29.24, -28.97, 3.76, 12.54, 11.38, 11.545)
        yield "#e0dacc", build.box(-26.686, -26.56, 4.07, 6.12, 2.32, 11.19)
        for y in (4.62, 5.54):
            for low, high in ((2.73, 4.25), (4.69, 10.82)):
                yield red, build.box(-26.77, -26.65, y-.353, y+.353, low, high)
                yield "#a9a59b", build.box(-26.785, -26.71, y-.272, y+.272, low+.11, high-.11)
        for z in (5.29, 6.56):
            yield "#2e2a29", build.box(-27.13, -26.71, 4.32, 5.83, z, z+.42)
            yield "#4c4242", build.box(-27.22, -26.98, 4.26, 5.89, z+.38, z+.5)
        yield "#dbd7cb", build.box(-26.444, -26.38, 6.91, 9.09, 2.8, 4.83)
        yield "#4c302d", build.box(-26.531, -26.39, 8.63, 9.06, 5.16, 5.32)
        return
    if key == WINDSOR_LIGHTS:
        # 442–448 Windsor. Photo 1 shows two pairs of narrow leaves.
        # Keep a clear border on both sides of each ten-light sash.
        # The narrow white fascia follows the jogs in the flat roof.
        outline = [(-23.69, -23.05), (-27.55, -19.32), (-27.55, -11.79),
                   (-24.9, -9.127), (-24.9, 9.082), (-27.55, 11.69),
                   (-27.55, 19.51), (-23.7, 23.3)]
        for (x, y), (u, v) in zip(outline, outline[1:]):
            dx, dy = u-x, v-y
            length = np.hypot(dx, dy)
            ang = np.degrees(np.arctan2(dy, dx))
            band = build.box(-.047, length+.047, -.23, .074, 33.864, 34.689)
            yield "#ebeae7", band.rotate([0, 0, ang]).translate([x, y, 0])
        red = "#582628"
        for a, b, low, high in ((2.11, 6.11, 5.237, 10.01), (-5.79, -1.93, 5.413, 9.96)):
            mid = (a+b)/2
            yield red, build.box(-22.866, -22.745, mid-.132, mid+.132, low-1.24, high+.13)
            for y in ((a+.5+mid-.132)/2, (b-.5+mid+.132)/2):
                yield red, build.box(-22.815, -22.75, y-.03, y+.03, low-.02, high+.02)
            for z in np.linspace(low, high, 6)[1:-1]:
                yield red, build.box(-22.816, -22.714, a+.47, b-.47, z-.033, z+.033)
            yield "#c7b99b", build.box(-22.967, -22.85, mid-.12, mid+.036, 6.76, 6.925)
            yield "#4b4242", build.box(-23.14, -22.96, mid-.74, mid+.74, high+1.14, high+1.69)
            yield "#e9e7e1", build.box(-23.165, -23.12, mid-.67, mid+.67, high+1.21, high+1.62)
        for y, z in ((7.42, 7.64), (.87, 7.64), (-.63, 7.64), (.87, 6.25), (-.63, 6.25), (-7.08, 7.64)):
            yield "#e8e8e5", build.box(-23.48, -22.97, y-.607, y+.607, z-.37, z+.37)
            yield "#b6bec0", build.box(-23.55, -23.18, y-.626, y+.626, z+.244, z+.401)
        return
    if key == WINDSOR_GARDEN:
        # 473–475 Windsor. Pale bead around the high light of the dark door.
        rake = [(-11.53, 18.04), (-.55, 26.24), (10.43, 18.07),
                (10.43, 17.41), (-.55, 25.54), (-11.53, 17.38)]
        yield "#d8d9d5", build.Manifold.extrude(build.outline(rake), .19).rotate([90, 0, 90]).translate([-20.716, 0, 0])
        for y in (10.82, 12.83):
            yield "#cbc9bc", build.box(-6.562, -6.478, y-.055, y+.055, 5.37, 8.33)
        for z in (5.441, 8.262):
            yield "#cbc9bc", build.box(-6.558, -6.489, 10.765, 12.885, z-.054, z+.054)
        yield "#bf9848", build.box(-6.655, -6.469, 10.453, 10.62, 5.087, 5.31)
        for y in (9.98, 13.872):
            yield "#292a2e", build.box(-7.21, -6.67, y-.301, y+.301, 6.31, 7.26)
            yield "#454449", build.box(-7.31, -7.16, y-.327, y+.327, 7.17, 7.33)
            yield "#36353a", build.box(-7.24, -6.69, y-.095, y+.095, 8.151, 8.378)
            yield "#b6ad9a", build.Manifold.cylinder(.426, .106, .17, 8).translate([-7.18, y, 7.874])
        # Brick gate piers, with the walk left open. The porch and street
        # views do not establish gate swings or the obscured inner return.
        for y in (10.33, 14.32, 15.995):
            yield "#974d3b", build.box(-19.59, -18.82, y-.361, y+.361, -.51, 4.06)
            for z in (1.224, 1.876, 2.528, 3.18, 3.832):
                yield "#aa7663", build.box(-19.606, -18.801, y-.374, y+.374, z-.023, z+.023)
            yield "#b6ada0", build.box(-19.669, -18.749, y-.436, y+.436, 3.99, 4.185)
        yield "#974d3b", build.box(-19.53, -18.899, 14.52, 15.74, -.51, 2.58)
        for y in (10.074, 13.798):
            for x, z in ((-11.20, 1.122), (-9.526, 2.24)):
                yield "#373436", build.box(x-.064, x+.064, y-.064, y+.064, z-.406, z+2.766)
            rail = build.outline([(-11.309, 3.76), (-9.51, 4.873), (-6.66, 4.873),
                                  (-6.66, 5.024), (-9.551, 5.024), (-11.309, 3.929)])
            yield "#353134", build.Manifold.extrude(rail, .117).rotate([90, 0, 0]).translate([0, y+.058, 0])
        return
    if key == TREMONT_GREEN:
        # 76–80 Tremont. Curved knees under the three arms on the visible
        # porch. Leave the opposite, unseen porch's square brackets alone.
        gable = [(-18.33, 21.338), (-6.72, 30.532), (7.193, 30.532), (18.82, 21.417),
                 (18.82, 20.77), (7.02, 29.94), (-6.55, 29.94), (-18.33, 20.684)]
        yield "#eeede5", build.Manifold.extrude(build.outline(gable), .213).rotate([90, 0, 90]).translate([-27.022, 0, 0])
        for y in (-17.182, 17.487):
            yield "#efece6", build.box(-26.504, -26.103, y-.221, y+.221, -.15, 21.63)
        # Two green boards and the pale sill separating them from the yellow.
        yield "#ecebe3", build.box(-26.638, -26.34, -17.36, 17.66, 14.57, 14.849)
        yield "#617455", build.box(-26.465, -26.36, -17.1, 17.37, 13.41, 13.483)

        def knee(r):
            return [(20.287-r*np.cos(t), 8.831+r*np.sin(t)) for t in np.linspace(0, np.pi/2, 15)]
        profile = build.outline(knee(2.61) + knee(2.355)[::-1])
        for x in (-18.9, -10.2, -1.8):
            yield "#79895e", build.Manifold.extrude(profile, .27).rotate([90, 0, 90]).translate([x-.135, 0, 0])
            yield "#879967", build.box(x-.238, x+.238, 20.97, 21.37, 10.71, 11.3)
        yield "#859564", build.box(-19.57, -1.24, 21.064, 21.418, 11.29, 11.708)


def entrance_edges(key):
    """Profiles seen in the street photos, with estimated depths and post widths."""
    if key == GILMORE_FRONT:
        # 10 Gilmore. The blue-gray leaf sits deep behind the post.
        # Keep the five estimated treads. Carry their concrete to the lip.
        for i in range(5):
            x, z = -22.3 - (i + 1) * .95, 3.2 - (i + 1) * .6426
            yield "#aaa69a", build.box(x - .048, x + .08, -8.21, -4.89, z - .105, z + .012)
        return
    if key == PLEASANT_GARDEN:
        # 48 Pleasant. The photograph shows white risers under the wood
        # nosings, pairs of capped posts, two short lights and a mail slot.
        for i in range(4):
            x, z = -20.6 - i * .87, 2.55 - i * .5862
            yield "#e0e4e3", build.box(x - .035, x + .04, -1.39, 4.99, z - .602, z - .065)
            yield "#847251", build.box(x - .095, x + .06, -1.42, 5.02, z - .10, z + .01)
        for y in (-1.4, 5):
            for x, z in ((-23.1, 3.6), (-20.6, 5.7), (-18.72, 5.7)):
                yield "#a58f6c", build.box(x - .15, x + .15, y - .15, y + .15, z - .59, z + .41)
                yield "#887450", build.box(x - .17, x + .17, y - .17, y + .17, z + .21, z + .29)
        for y in (-.85, 4.18):
            yield "#62676b", build.box(-18.65, -18.41, y - .18, y + .18, 8.18, 8.69)
            yield "#c7c8c4", build.Manifold.cylinder(.57, .19, .19, 12).translate([-18.68, y, 8.15])
        yield "#7f7566", build.box(-18.53, -18.43, 3.42, 4.37, 4.44, 4.72)
        yield "#343434", build.box(-18.56, -18.51, 3.47, 4.32, 4.53, 4.65)
        return
    if key == PLEASANT_CENTER:
        # The Charles Hancock House, 2023 Cambridge Historical Commission
        # awards, pp. 132 and 137. The right iron gate faces the platform
        # lift. Keep the pale casings distinct from its dark sliding panels.
        for i in range(6):
            x, z = -18.039 - i * .919, 3.75 - (i + 1) * (3.98 / 7)
            yield "#bdbdb6", build.box(x - .04, x + .055, -9.07, -5.60, z - .085, z + .006)
        yield "#e3e1da", build.box(-11.68, -11.29, -19.50, -19.16, 3.79, 7.55)
        yield "#aeaead", build.box(-15.99, -15.86, -17.48, -16.91, 6.32, 6.95)
        yield "#414447", build.box(-16.04, -15.96, -17.32, -17.06, 6.51, 6.75)
        for y in (-18.92, -17.1):
            yield "#7e8087", build.box(-15.995, -15.91, y - .042, y + .042, .2, 8.87)
        return
    if key == PLEASANT_WING_REPAIR:
        # 27 Pleasant. The red-brown wood edges interrupt the pale flight.
        for i in range(11):
            x, z = -24.9 - i * .57, 6.4 - i * .5675
            yield "#704036", build.box(x - .055, x + .09, -3.22, 1.72, z - .087, z + .008)
        return
    if key == PLEASANT_HOOD:
        # At 10–12 Pleasant the blue posts stand on the landing. One
        # lower concrete tread passes between the two short rail ends.
        yield "#a3a29d", build.box(-25.57, -24.64, -5.3, 1.9, -.55, .6)
        for y in (-5, 1.7):
            yield "#454f68", build.box(-25.52, -25.38, y-.07, y+.07, .56, 3.83)
            yield "#454f68", build.box(-25.55, -24.15, y-.075, y+.075, 3.76, 3.9)
    if key == THORNDIKE_RECESS:
        # 121 Thorndike. The white half-round head shelters the dark
        # flight. Its depth and the lower rise hidden by a car are
        # estimates. The side boards and sloping rail are on the left.
        lining, stair = "#cccac4", "#443d3c"
        for y in (-4.12, 1.32):
            yield lining, build.box(-21.45, -17.5, y, y+.19, -.12, 7.95)
        yield lining, build.box(-21.45, -17.5, -4.12, 1.51, 7.82, 8)
        yield stair, build.box(-17.62, -17.50, -3.98, 1.34, 1.75, 7.86)
        flight = []
        for i in range(3):
            x, z = -21.78 + i*.94, (i+1)*.6
            flight.append(build.box(x, -17.5, -3.98, 1.38, -.46, z))
            if i:
                yield "#c4c0b4", build.box(x-.06, x+.12, -3.93, 1.32, z-.065, z+.012)
        yield stair, build.total(flight)
        for x in (-21.32, -20.19, -19.06, -17.93):
            yield stair, build.box(x, x+.24, 1.24, 1.35, 1.9, 6.72)
        yield stair, build.hull([(x, y, z+t) for x, z in ((-21.36, 3.34), (-18.22, 5.25))
                                 for y in (1.05, 1.31) for t in (0, .13)])
    if key == KENWOOD_DECK:
        # Only the outside of the descending stair has a rail in 5859.
        # Meet the post on the landing. The opposite rail stays horizontal.
        yield "#e2e5e2", build.box(-18.88, -18.52, -20.43, -20.09, .54, 3.74)
        yield "#d2d4d1", build.box(-18.94, -18.46, -20.5, -20.02, 3.71, 3.84)
        for height, width, depth in ((3.43, .23, .21), (1.02, .15, .15)):
            yield "#e2e5e2", build.hull([[-18.7 + i*width, y, z + j*depth]
                                         for y, z in ((-20.22, height), (-16.15, height + 2.94))
                                         for i in (-.5, .5) for j in (-.5, .5)])
        for i in range(1, 8):
            t = i / 8
            y, z = -20.22 + 4.07*t, 2.94*t
            yield "#e2e5e2", build.box(-18.756, -18.644, y-.056, y+.056, z+1.01, z+3.45)
    if key == PLEASANT_PLACE:
        # 5 Pleasant Place. The shallow hood in 6308 rests on two
        # scroll brackets. Fit their returns between the sidelights
        # and the pilasters, leaving the narrow glazed strips clear.
        white = "#eceae8"
        yield white, build.box(-29.46, -26.96, 1.36, 10.74, 11.55, 11.79)
        yield "#d4d3ce", build.box(-29.38, -27.02, 1.42, 10.68, 11.36, 11.57)
        for y in (2.71, 9.15):
            yield white, build.box(-27.27, -27, y-.28, y+.28, .05, 10.94)
            yield white, build.box(-27.35, -27.17, y-.33, y+.33, 7.16, 7.46)
            bracket = build.outline([(-29.16, 10.93), (-27.16, 10.93), (-27.16, 7.49),
                                     (-27.55, 7.49), (-27.76, 7.71), (-27.73, 7.97),
                                     (-27.56, 8.11), (-27.52, 8.64), (-27.72, 9.18),
                                     (-27.99, 9.57), (-28.26, 9.76), (-28.49, 10.18),
                                     (-28.66, 10.25), (-28.87, 10.2), (-28.94, 9.93),
                                     (-29.16, 9.93)])
            yield white, build.Manifold.extrude(bracket, .34).rotate([90, 0, 0]).translate([0, y+.17, 0])
            yield white, build.Manifold.cylinder(.43, .04, .15, 10).translate([-29.04, y, 9.54])
        for a, b, sill in ((3.19, 4.19, 3.34), (7.22, 8.58, 3.07)):
            yield white, build.box(-27.24, -27.05, a-.05, b+.05, sill-.18, sill+.05)
            yield "#dad9d2", build.box(-27.16, -27.04, a+.12, b-.12, .74, sill-.39)
            for t in (1/3, 2/3):
                z = sill + t * (7.44 - sill)
                yield "#303936", build.box(-27.03, -26.84, a+.02, b-.02, z-.035, z+.035)
        # The horizontal member on the green storm door is below the
        # two sidelights' middle bars. Keep the jambs around its glass.
        yield "#1e3f3a", build.box(-26.96, -26.84, 4.46, 6.85, 3.24, 3.44)
        yield "#84704d", build.box(-27.06, -26.88, 6.87, 7.01, 3.35, 3.66)
    if key == RIVER_PORCH:
        # 133 River. The front and both returns have open arches below
        # square beams in 186041. Fit the wider bow between the front
        # posts and the shallower ones along the two short railings.
        white = "#e4e4de"
        angles = np.linspace(0, np.pi, 25)
        for front, axis in ((True, -29.42), (False, 1.1), (False, 8.0)):
            mid, radius = (4.55, 3.13) if front else (-27.4, 1.68)

            def curve(r, h):
                return [(mid + r*np.cos(a), 12.25 + h*np.sin(a)) for a in angles]

            line = build.outline(curve(radius, 1.78) + curve(radius+.24, 2.06)[::-1])
            arch = build.Manifold.extrude(line, .38).rotate([90, 0, 90 if front else 0])
            yield white, arch.translate([axis-.19, 0, 0] if front else [0, axis+.19, 0])
            x, y = (axis, mid) if front else (mid, axis)
            yield white, build.box(x-.31, x+.31, y-.27, y+.27, 13.89, 14.99)
            yield white, build.box(x-.37, x+.37, y-.32, y+.32, 14.71, 14.94)
            yield white, build.Manifold.cylinder(.48, .06, .23, 10).translate([x, y, 13.45])
        for x in (-29.4, -25.4):
            for y in (1.1, 8.0):
                yield white, build.box(x-.445, x+.445, y-.445, y+.445, 12.13, 12.32)
                yield white, build.box(x-.41, x+.41, y-.41, y+.41, 12.02, 12.16)
    if key == PLEASANT_PAIR:
        # The three pale posts sit two steps up at the double entrance.
        # Short handrails return to the paired piers and the centre post.
        for y in (6.2, -.1, -6.4):
            yield "#cebf9c", build.box(-27.94, -27.46, y-.24, y+.24, 1.62, 5.12)
            yield "#ac987a", build.box(-27.99, -27.41, y-.29, y+.29, 5.08, 5.26)
            yield "#cebf9c", build.hull([[x, y+u, z+v] for x, z in ((-27.7, 4.86), (-24.2, 7.14))
                                         for u in (-.13, .13) for v in (-.14, .14)])
        for y in (3.05, -3.25):
            yield "#b9ad93", build.box(-24.39, -23.93, y-.25, y+.25, 12.65, 14.29)
            yield "#cab998", build.box(-24.43, -23.9, y-.29, y+.29, 12.53, 12.72)
            yield "#b9ad93", build.Manifold.cylinder(.56, .07, .218, 10).translate([-24.15, y, 12.04])
    if key == WILLIAM_ENTRY:
        for y in (-4.35, 3.95):
            yield "#aca89b", build.hull([[x, y+u, h] for x, z in ((-36.5, 1.49), (-29.56, 5.08))
                                          for u in (-.35, .35) for h in (-1.92, z)])
        # Thin white moulding over the dark round head on the return.
        angle = np.linspace(0, np.pi, 25)

        def arc(r):
            return [(-25.65 + r * np.cos(t), 10.86 + r * np.sin(t)) for t in angle]

        cap = build.outline(arc(1.25) + [(-27.38, 10.86), (-27.38, 12.54), (-23.92, 12.54), (-23.92, 10.86)])
        band = build.outline(arc(1.43) + arc(1.69)[::-1])
        yield "#4b4d57", build.Manifold.extrude(cap, .38).rotate([90, 0, 0]).translate([0, 4.88, 0])
        yield "#e6e3dc", build.Manifold.extrude(band, .12).rotate([90, 0, 0]).translate([0, 4.96, 0])


def entrance_joinery(row, building_id, digest, name, v):
    """Relief estimated from photo-0 at the listed street entrances.
    Keep the measured leaf edges and the recess behind the casing.
    """
    key = row, building_id, digest
    hamilton = key == (3858, "713-22", "ba6a1449e240") and name in ("door 124", "door 126")
    tremont = key == (5346, "441-40", "213e03cb6b7f") and name in (
        "front door left", "front door middle", "front door right"
    )
    brookline = key == (3839, "716-3", "a4bc047179e6") and name in ("door left", "door right")
    norfolk = key == (6799, "381-16", "6d5e8980ac58") and name == "front door"
    paired = key == PLEASANT_PAIR and name in (
        "front porch wall door 1", "front porch wall door 2")
    red = key in (PLEASANT_WING, PLEASANT_WING_REPAIR) and name == "front door"
    gilmore = key == GILMORE_FRONT and name == "front door"
    garden = key == PLEASANT_GARDEN and name == "entry door"
    if not (hamilton or tremont or brookline or norfolk or paired or red or gilmore or garden or profiled_light(key, name)):
        return
    face, left, foot = v.min(axis=0)
    _, right, head = v.max(axis=0)
    mid, width, height = (left + right) / 2, right - left, head - foot

    def plate(color, depth, y, z, w, h):
        solid = build.box(face - depth, face + .01, y - w/2, y + w/2, z - h/2, z + h/2)
        mesh = solid.to_mesh()
        return color, mesh.vert_properties, mesh.tri_verts

    if profiled_light(key, name):
        if key == THORNDIKE_FANS:
            # The kick plates stop below a pair of tall recessed fields.
            for y in (mid - .212 * width, mid + .212 * width):
                for z, h in ((foot + 2.49, 3.01), (head - 2.59, .61)):
                    yield plate("#50646a", .033, y, z, .356 * width, h)
                    yield plate("#829ea3", .056, y, z, .31 * width, h - .108)
            yield plate("#997745", .041, mid, foot + .41, width - .18, .697)
        else:
            outer = oval_outline(key, mid, head, .104)
            inside = oval_outline(key, mid, head, .012)
            band = build.Manifold.extrude(outer - inside, .074)
            mesh = band.rotate([90, 0, 90]).translate([face - .068, 0, 0]).to_mesh()
            color = "#402923" if key == PLEASANT_OVAL else "#efeee6"
            yield color, mesh.vert_properties, mesh.tri_verts
            if key == PLEASANT_OVAL:
                for y in (mid - .22 * width, mid + .22 * width):
                    yield plate("#512019", .027, y, foot + 1.56, .96, 1.66)
                    yield plate("#783127", .052, y, foot + 1.56, .79, 1.47)
                # The lock is to the right when seen from the street.
                yield plate("#432820", .082, left + .17, foot + 3.31, .163, .62)
                for z in (foot + 3.12, foot + 3.56):
                    yield plate("#b28646", .18, left + .17, z, .128, .138)
                return
        edge = left + .15 if name.endswith("2") else right - .15
        yield plate("#403733", .082, edge, foot + 3.07, .117, .49)
        yield plate("#b39461", .19, edge, foot + 3, .147, .143)
        return
    if gilmore:
        # Recessed lower panels and a brass latch below the window.
        for y in (mid - .216 * width, mid + .216 * width):
            yield plate("#515962", .022, y, foot + .261 * height, .32 * width, .392 * height)
            yield plate("#868b8e", .044, y, foot + .261 * height, .26 * width, .342 * height)
        yield plate("#9d8354", .139, right - .21, foot + .43 * height, .16, .16)
        return
    if garden:
        yield plate("#50545b", .038, right - .27, foot + .48 * height, .09, .56)
        yield plate("#93948d", .112, right - .21, foot + .48 * height, .28, .075)
        return
    if paired:
        # At 59 and 59½ the two brass kicks and mail slots face each
        # other. Each active leaf has two lower panels and two lights.
        sign = -1 if name.endswith("1") else 1
        for offset in (-.32, 0, .32):
            y = mid + offset * width
            yield plate("#111e20", .036, y, foot + .276 * height, .82, 2.1)
            yield plate("#223938", .06, y, foot + .276 * height, .65, 1.87)
        yield plate("#9b8048", .04, mid + sign * .155 * width, foot + .47, .65 * width, .78)
        yield plate("#c2a763", .05, mid + sign * .155 * width, foot + .45 * height, .57, .145)
        yield plate("#141d1e", .03, mid - sign * .16 * width, (foot + head)/2, .052, height - .06)
        return

    if red:
        # Four narrow horizontal fields below the curtained pane.
        for level in (.16, .255, .35, .445):
            z = foot + level * height
            yield plate("#622826", .028, mid, z, width * .73, .41)
            yield plate("#9f4641", .056, mid, z, width * .65, .28)
        yield plate("#cdc5a7", .08, mid, foot + .35 * height, .53, .14)
        return

    if norfolk:
        # Crossbuck below the glass in the white storm door at 329.
        z = foot + .256 * height
        yield plate("#babbb8", .03, mid, z, 2.65, 2.74)
        for angle, depth in ((45, .08), (-45, .09)):
            rail = build.box(-depth, .01, -1.68, 1.68, -.14, .14)
            m = rail.rotate([angle, 0, 0]).translate([face, mid, z]).to_mesh()
            yield "#eeefed", m.vert_properties, m.tri_verts
        return

    if brookline:
        # On each door at 214 Brookline, two short panels above the
        # glass and four below. The long ones span nearly the full leaf.
        for level, count in ((.91, 2), (.465, 1), (.315, 2), (.17, 1)):
            for i in range(count):
                y = mid + (i - (count - 1)/2) * .39 * width
                z, w = foot + level * height, width * (.73 if count == 1 else .32)
                yield plate("#412516", .028, y, z, w, .094 * height)
                yield plate("#795039", .053, y, z, w - .14, .094 * height - .14)
        return

    if hamilton:
        # Each navy door has a long brass letter plate with a dark slot.
        z = foot + .43 * height
        yield plate("#bd9b56", .036, mid, z, .47 * width, .26)
        yield plate("#4b3823", .06, mid, z + .015, .41 * width, .065)
        return

    # Three pairs of wood doors, eight fielded panels on each leaf.
    # The centre stiles carry two brass backplates and vertical pulls.
    yield plate("#35261d", .02, mid, (foot + head) / 2, .047, height - .04)
    for sign in (-1, 1):
        for offset in (.105, .295):
            y = mid + sign * offset * width
            for level in (.18, .40, .62, .84):
                z = foot + level * height
                yield plate("#3b291c", .028, y, z, .129 * width, .174 * height)
                yield plate("#755740", .052, y, z, .098 * width, .147 * height)
        y, z = mid + sign * .039 * width, foot + .405 * height
        yield plate("#d7ac57", .078, y, z, .067 * width, .18 * height)
        yield plate("#523820", .145, y, z, .09, .087 * height)


def porch_profiles(row, building_id, digest):
    """Continuous soffits for the block samples under porches and gables.
    Keep the saved depth, piers, capitals, half walls and keystones.
    """
    key = row, building_id, digest
    if key not in ((4212, "691-2", "c49eb1a040d4"), (4349, "682-5", "5c360610692c"),
                    GILMORE_BAY, WESTERN_ARCH, AUBURN_GABLE, PLEASANT_PAIR, THORNDIKE_RECESS):
        return {}

    def arc(mid, radius, base, rise, quarter=False):
        angles = np.linspace(np.pi, np.pi/2 if quarter else 0, 17 if quarter else 33)
        return [(mid + radius * np.cos(t), base + rise * np.sin(t)) for t in angles]

    def panel(points, start, end, side=False):
        solid = build.Manifold.extrude(build.outline(points), end - start)
        if side:
            return solid.rotate([90, 0, 0]).translate([0, end, 0]).to_mesh()
        return solid.rotate([90, 0, 90]).translate([start, 0, 0]).to_mesh()

    if key == GILMORE_BAY:
        # The band above the red door is open on both sides of
        # the pendant. The 36 samples step along two concentric arcs.
        band = arc(5.5, 3.51, 8.85, 2.1) + arc(5.5, 3.51, 9.246, 2.104)[::-1]
        return {"entry arch": panel(band, -16.5, -16.15)}

    if key == WESTERN_ARCH:
        # The Western Avenue head is closed above the arch except for
        # a four-petal cut at each outer corner. Estimate the small
        # cuts from the frontal photograph, clear of the inner band.
        edge = arc(5.675, 3.335, 7, 3.45)
        head = build.outline(edge + [(9.01, 11), (2.34, 11)])
        for center in (2.849, 8.501):
            for dy in (-1, 1):
                for dz in (-1, 1):
                    head -= build.outline([(center+dy*(.181+.126*np.cos(t)+.053*np.sin(t)),
                                            10.459+dz*(.181+.126*np.cos(t)-.053*np.sin(t)))
                                           for t in np.linspace(0, 2*np.pi, 12, endpoint=False)])
        arch = build.Manifold.extrude(head, .35).rotate([90, 0, 90]).translate([-24.35, 0, 0])
        return {"entry arch": arch.to_mesh()}

    if key == AUBURN_GABLE:
        # Photo-1. The three heads are concentric in the brick arch.
        # Keep the fanlight tinted as in the twelve short glass blocks.
        return {
            "arch stones": panel(arc(-.45, 4.9, 10.395, 3.71), -34.72, -34.5),
            "fanlight frame": panel(arc(-.45, 3.35, 10.395, 2.01), -34.8, -34.5),
            "fanlight glass": panel(arc(-.45, 2.95, 10.595, 1.56), -34.86, -34.5),
        }

    if row == 5740:
        # 121 Thorndike. Carry the two curves through the 21 stepped
        # samples below the mansard cap. Retain both short straight
        # returns to the eaves, and the little light set behind them.
        band = ([(-5.2, 23), (-4.2, 23)] + arc(0, 4.2, 24.5, 4.2)
                + [(4.2, 23), (5.2, 23)] + arc(0, 5.2, 25.35, 4.42)[::-1])
        return {"arch band": panel(band, -22.6, -21.2)}

    if row == 4544:
        # At 59 Pleasant the white arches in photo-0 are open above.
        # Fit both between the posts in place of the four square samples.
        pair = build.CrossSection()
        for mid in (3.05, -3.25):
            pair += build.outline(arc(mid, 2.74, 11.1, 1.97) + arc(mid, 2.95, 11.1, 2.19)[::-1])
        arches = build.Manifold.extrude(pair, .29).rotate([90, 0, 90]).translate([-24.25, 0, 0])
        return {"arch corner": arches.to_mesh()}

    if row == 4349:
        # 30 Chalk. At the return the arch flattens just before
        # meeting the house. Heights fitted through the sample centers.
        front = arc(-4.3, 5.3, 9, 1.9) + [(1, 11.5), (-9.6, 11.5)]
        side = arc(-20.68, 5.12, 9, 1.9, True) + [(-19.8, 10.9), (-19.8, 11.5), (-25.8, 11.5)]
        return {"front arch": panel(front, -27.9, -27.4),
                "right arch": panel(side, -11.8, -11.3, True)}

    # At Pearl both half-round casings have a six-inch reveal. The
    # clapboard backing ends inside the casing, above its inner curve.
    pieces = {}
    for label, mid in (("left", 4.35), ("right", -1.5)):
        wood = arc(mid, 1.95, 9.45, 1.95) + [(mid + 1.95, 12.55), (mid - 1.95, 12.55)]
        trim = arc(mid, 1.95, 9.25, 1.95) + arc(mid, 2.45, 9.25, 2.45)[::-1]
        pieces[label + " arch spandrel"] = panel(wood, -42.3, -41.85)
        pieces[label + " arch trim"] = panel(trim, -42.48, -42)
    return pieces


def entrance_rails(row, building_id, digest):
    """Use photo-1 on William and photo-0 on Fairmont and Prince.
    Estimate iron widths, spacing and hidden anchors from the tread runs.
    """
    key = row, building_id, digest
    prince = key == (4130, "693-12", "b46a91163485")
    fairmont = key == (4322, "683-3", "a7993b202fd6")
    william = key == WILLIAM_ENTRY
    if not (prince or fairmont or william):
        return

    def bar(y, x0, z0, x1, z1, width, thick):
        return build.hull([[x, y + dy, z + dz] for x, z in ((x0, z0), (x1, z1))
                           for dy in (-width/2, width/2) for dz in (-thick/2, thick/2)]).to_mesh()

    def post(x, y, floor, top):
        return build.box(x - .049, x + .049, y - .049, y + .049, floor - .03, top).to_mesh()

    if william:
        # 39 William. Photo-1 shows the paired rails returning to the
        # entrance. The uprights stand on the sloping concrete cheeks.
        for y in (-4.35, 3.95):
            yield bar(y, -36.24, 4.32, -29.61, 7.77, .102, .11)
            yield bar(y, -29.63, 7.77, -28.66, 7.77, .102, .11)
            yield post(-36.22, y, 1.53, 4.35)
        return

    if fairmont:
        # 38 Fairmont. A thin rail to the left of the storm door. The
        # evergreen on the other side hides the edge of the flight.
        y = -4.84
        yield bar(y, -27.33, 4.16, -21.45, 8.07, .112, .124)
        yield post(-27.19, y, 1.476, 4.25)
        yield post(-21.64, y, 5.20, 7.94)
        return

    # 46 Prince. Three runs, with a row of small rings just under the
    # handrail and another against the lower bar, then a short flat return.
    circle = build.CrossSection.circle
    loop = build.Manifold.extrude(circle(.147, 8) - circle(.113, 8), .04).rotate([90, 0, 0])
    for y in (-7.04, 0, 7.04):
        yield bar(y, -35.24, 3.96, -30.95, 7.39, .13, .104)
        yield bar(y, -35.15, 1.95, -30.95, 5.31, .072, .071)
        yield post(-35.15, y, 1.294, 4.04)
        yield post(-30.95, y, 4.70, 7.39)
        for i in range(14):
            x, z = -35.15 + .30 * i, 1.95 + .24 * i
            if i:
                yield build.box(x - .023, x + .023, y - .023, y + .023, z, z + 2.08).to_mesh()
            for dz in (.31, 2.005):
                yield loop.translate([x + .15, y + .02, z + dz]).to_mesh()
        yield bar(y, -30.95, 7.39, -29.46, 7.39, .13, .104)
        yield bar(y, -30.95, 5.31, -29.53, 5.31, .072, .071)
        yield post(-29.53, y, 4.70, 7.39)
        for x in (-30.59, -30.23, -29.87):
            yield build.box(x - .023, x + .023, y - .023, y + .023, 5.31, 7.39).to_mesh()


def tremont_glazing():
    """Photo-0 at 8 Tremont shows twelve lobes in each high window.
    Trace them as one piece over the existing glass strips. Centers and
    outside radius from the model, lead widths and projection estimated.
    """
    circle = build.CrossSection.circle
    rose = circle(1.965, 60) - circle(.14, 12)
    angles = np.radians(np.linspace(-105, 105, 9))
    arc = np.array([1.44 + .335 * np.cos(angles), .335 * np.sin(angles)]).T
    petal = build.outline([[.21, -.023], *arc, [.21, .023]])
    for angle in range(15, 360, 30):
        rose -= petal.rotate(angle)
    lead = build.Manifold.extrude(rose, .065).rotate([90, 0, 90])
    for y in (2.75, -3.45):
        yield lead.translate([-37.25, y, 27.7]).to_mesh()


def windsor_course():
    """The red course on 336 Windsor in photo-0 is visible only on
    the front slope. Follow the 12:1 pitch, stopping at the dormers.
    The height above the eave and the relief are estimates.
    """
    pitch = np.degrees(np.arctan(1/12))
    for a, b in [(-10.93, -6.1), (-1.6, 4.9), (9., 9.83)]:
        band = build.box(-.055, .015, a, b, 0., .56)
        yield band.rotate([0, pitch, 0]).translate([-30.4 + 1.05/12, 0., 18.05]).to_mesh()


def otis_panels(name, v):
    """167 Otis, photo-1 (December 2018). Three light squares on each
    red shutter, including the pair on the return beside the entrance.
    Estimate the relief and width. Leave the unseen rear shutters plain.
    """
    front = ("shutter left", "shutter right", "front A window 1 shutters", "front A window 2 shutters")
    if name not in front and name != "right A window 1 shutters":
        return
    side = name not in front
    normal, along_wall = (1, 0) if side else (0, 1)
    face = v[:, normal].min()
    edges = np.unique(v[:, along_wall])
    low, high = v[:, 2].min(), v[:, 2].max()
    for a, b in edges.reshape(-1, 2):
        mid, half = (a + b) / 2, min(.34, (b - a) * .32)
        along, depth = [mid - half, mid + half], [face - .055, face + .015]
        for z in np.linspace(low, high, 5)[1:-1]:
            panel = build.box(*(along + depth if side else depth + along), z - half, z + half)
            mesh = panel.to_mesh()
            yield mesh.vert_properties, mesh.tri_verts


def amory_rake(vertices):
    """84 Amory, photo-0. Follow the white board on the two roof slopes.
    Estimate the scallop spacing where branches hide the left end.
    """
    front, back = vertices[:, 0].min(), vertices[:, 0].max()
    face = vertices[vertices[:, 0] == front, 1:]
    top = np.array([(y, face[face[:, 0] == y, 1].max()) for y in np.unique(face[:, 0])])
    # The roof already has its own .5 ft fascia. Cut the rounded openings
    # below it, leaving a narrow straight strip between each pair.
    stations = []
    for start, end in zip(top, top[1:]):
        stations.append((*start, 1.46))
        for i in range(15):
            for t in np.linspace(0, np.pi, 9):
                y, z = start + (end - start) * ((i + .5 - .42 * np.cos(t)) / 15)
                stations.append((y, z, 1.46 - .47 * np.sin(t)))
    stations.append((*top[-1], 1.46))

    # Keep each side triangle local to a section. Long thin triangles
    # joining different arcs can flip when Walk rounds to 1/200 foot.
    points, faces = [], []

    def quad(a, b, c, d):
        faces.extend(((a, b, c), (a, c, d)))

    quad(3, 2, 1, 0)
    for y, z, depth in stations:
        i = len(points)
        points.extend(((front, y, z), (back, y, z), (back, y, z - depth), (front, y, z - depth)))
        if i:
            for j in range(4):
                a, b = i + j, i + (j + 1) % 4
                quad(a - 4, b - 4, b, a)
    quad(i, i + 1, i + 2, i + 3)
    return np.array(points), np.array(faces)


def winter_hood(v):
    """98 Winter, both photos. Two sloping braces under a folded metal
    valance. Estimate their section and spacing on the laser-fitted hood.
    """
    front, left, bottom = v.min(axis=0)
    back, right, _ = v.max(axis=0)
    for y in (-7.99, -4.31):
        brace = build.slab([(back, 5.85), (back, 6.08), (front + .85, 7.55), (front + .85, 7.32)],
                           y - .07, y + .07).to_mesh()
        # Local extrusion points in y. Reverse winding after swapping y and z.
        yield brace.vert_properties[:, [0, 2, 1]], brace.tri_verts[:, ::-1]
    for i, y in enumerate(np.linspace(left, right, 13)[:-1]):
        width = (right - left) / 12
        fold = .055 if i % 2 else .015
        strip = build.box(front - fold, front + .09, y, y + width - .01, bottom - .39, bottom + .11).to_mesh()
        yield strip.vert_properties, strip.tri_verts


def grid_normals(t):
    a, b, c = t.transpose(1, 0, 2)
    return np.cross(b - a, c - a)


def fit_faces(t):
    """Snap to integer grid units without losing or turning over a face.

    Try the nearest point first. A long narrow triangle can fold even when
    its three corners stay distinct. A shared corner may instead use another
    corner of its grid cell, provided every good incident face stays good.
    Stop for review if this local search cannot resolve the whole mesh.
    """
    if not np.isfinite(t).all():
        raise ValueError("Non-finite house detail")
    if (np.abs(t) >= 32767.5).any():
        raise ValueError("House detail exceeds int16 range")
    q = np.rint(t).astype(np.int64)
    n = grid_normals(t)
    bad = (grid_normals(q) * n).sum(axis=1) <= 0
    if not bad.any():
        return q

    # One decision per source position, even across material boundaries.
    v, f = np.unique(t.reshape(-1, 3), axis=0, return_inverse=True)
    f = f.reshape(-1, 3)
    r = np.rint(v).astype(np.int64)
    occupied = set(map(tuple, r))
    corners = np.indices((2, 2, 2)).reshape(3, -1).T
    while bad.any():
        before = bad.sum()
        for i in np.flatnonzero(bad):
            if not bad[i]:
                continue
            best = None
            for a in f[i]:
                rows, pos = np.where(f == a)
                lo = np.floor(v[a]).astype(np.int64)
                candidates = lo + corners * (v[a] != lo)
                b = r[f[rows, (pos + 1) % 3]]
                c = r[f[rows, (pos + 2) % 3]]
                offset = candidates[:, None]
                dots = (np.cross(b - offset, c - offset) * n[rows]).sum(axis=2)
                good = dots > 0
                valid = good[:, (rows == i) | ~bad[rows]].all(axis=1)
                for k in np.flatnonzero(valid):
                    p = candidates[k]
                    if tuple(p) in occupied:
                        continue
                    # Prefer more repairs, then the least extra displacement.
                    cost = np.sum((p - v[a]) ** 2) - np.sum((r[a] - v[a]) ** 2)
                    score = (-good[k, bad[rows]].sum(), cost)
                    if best is None or score < best[0]:
                        best = score, a, p, rows, good[k]
            if best is not None:
                _, a, p, rows, ok = best
                r[a] = p
                occupied.add(tuple(p))
                bad[rows] = ~ok
        if bad.sum() == before:
            raise ValueError(f"Review {before} collapsed or reversed faces on the Walk grid")
    return r[f]


def fit_rail(part, vertices, faces, local):
    """Use separate members only for a matching union that folds on the grid."""
    t = local[faces] * SCALE
    if ((grid_normals(t) * grid_normals(np.rint(t))).sum(axis=1) > 0).all():
        return vertices, faces
    mesh = build.total(build.rail_members(part)).to_mesh()
    if not (np.array_equal(mesh.vert_properties[:, :3], vertices) and np.array_equal(mesh.tri_verts, faces)):
        raise ValueError(f"Review the solid rail before packing {part['name']}")
    return rail_mesh(part)


def pleasant_roofs(site):
    """Later roof fittings for Illustrated Walk. Keep the roof surfaces used to check the 2021 scan."""
    if site not in (PLEASANT_WING_REPAIR, PLEASANT_GARDEN):
        return

    # Cambridge GIS 3D comparison, 2023 and 2024. The roof lights
    # appear in both views. The dark arrays only appear in the latter.
    # Coordinates follow the individual planes in the saved drawings.
    # The dividers and frame heights are estimates, not equipment data.
    # https://experience.arcgis.com/experience/a787915721824e38bacf603ba05df035
    def plate(plane, x0, x1, y0, y1, light=False):
        a, b, c = plane
        transform = ((1, 0, 0, 0), (0, 1, 0, 0), (a, b, 1, c))
        edge, h = (.16, .35) if light else (.07, .145)
        rim = build.box(x0, x1, y0, y1, -.04, h).transform(transform)
        inset = build.box(x0 + edge, x1 - edge, y0 + edge, y1 - edge, h - .03, h + .04)
        yield ("#b6b5ac" if light else "#2b2a31"), rim
        yield ("#68838c" if light else "#32384a"), inset.transform(transform)

    def bank(plane, x, y, w, h, nx, ny):
        for i in range(nx):
            for j in range(ny):
                u, v = x + i * w, y + j * h
                yield from plate(plane, u, u + w - .035, v, v + h - .035)

    if site == PLEASANT_WING_REPAIR:
        # 27 Pleasant. Leave the four central lights clear between
        # the short middle bank and the taller room at the back.
        flat = (0, 0, 25.25)
        for x in (-3.55, 7.25):
            for y in (-4.15, 2.75):
                yield from plate(flat, x - 1.5, x + 1.5, y - 1.46, y + 1.46, light=True)
        for x, y, rows in ((-24.42, -15.17, 4), (-15.55, -15.17, 4), (-6.22, -16.14, 3),
                           (2.53, -19.46, 4), (11.19, -19.41, 3)):
            yield from bank(flat, x, y, 5.17, 3.32, 1, rows)
        yield from plate(flat, -.96, 4.17, -5.8, -2.61)
        return

    # 48 Pleasant. The two pitches turn ninety degrees at the wing.
    # Leave the ridges, dormer, vent opening and valley exposed.
    for slope, intercept, x, end in ((.6, 31.35, -15.35, -12.67), (-.6, 23.85, -5.35, -5.35)):
        plane = (slope, 0, intercept)
        yield from bank(plane, x, 12.75, 2.68, 5.91, 3, 1)
        yield from plate(plane, end, end + 5.32, 9.06, 12.7)
    north, south = (0, -.445, 26.26), (0, .445, 28.86)
    yield from bank(north, 5.96, 4.26, 3.33, 5.24, 3, 1)
    yield from bank(north, 2.63, -1.02, 3.33, 5.24, 2, 1)
    yield from plate(north, 12.62, 15.91, -1.02, 4.18)
    yield from bank(south, 2.63, -9.67, 3.33, 5.24, 4, 1)
    yield from bank(south, 5.96, -14.95, 3.33, 5.24, 3, 1)
    for first, last in ((-4.28, -2.38), (.69, 4.27)):
        yield from plate((-.273, 0, 17.88), 18.41, 20.38, first, last, light=True)


def pack(row, compact=False, fit_grid=False):
    saved, d = json.loads((HERE / "specs" / f"{row}.json").read_text()), HERE / "work" / str(row)
    digest = made.digest(json.dumps(saved["spec"], sort_keys=True).encode())
    if made.load(d / "made.json").get("spec") != digest:
        sys.exit(f"Rebuild {row} with model.py rebuild first. Its work folder does not hold the saved model.")
    with (d / "parts.pkl").open("rb") as stream:
        built = pickle.load(stream)
    look = json.loads((ROOT / "walk/house-models/index.json").read_text())["rows"].get(str(row))
    if not look:
        sys.exit(f"Walk does not draw row {row} from a saved model. Run walk.py first.")
    color = COLORS | built["colors"]
    # Use the textured wall batch for clapboards even when another
    # material has more area. Stucco keeps its smooth paint at Porter.
    # The brick return at 149 Hamilton has a separate masonry batch.
    siding = look[1] in ("stucco", "brick") and len(look) > 8 and any(
        kind == "wood" and paint == color["wood"] for kind, paint, _ in look[8]
    )
    middle = np.array(saved["frame"]["origin"]) - ORIGIN
    normals = opening_normals(saved["spec"], saved["frame"])
    rails = packed_rails(row, saved, digest)
    checked = {p["name"]: p for p in saved["spec"]["parts"] if p["type"] == "rail"} if fit_grid else {}
    # Window jambs at Prospect, fascia at Columbia and porch lattice
    # at Union. Only these checked revisions use the diagonal repair.
    trim = (row, saved.get("building_id"), digest) in {
        (6779, "403-7", "d5bcd6448398"),
        (6880, "391-5", "2b9696561477"),
        (5558, "443-40", "a71a2c84b528"),
    }
    howard = row == 368 and saved["building_id"] == "578-22" and digest == "c445f5464e26"
    side_steps = (row, saved["building_id"], digest) in {
        (4162, "693-4", "a061468ce771"),
        (4439, "660-14", "eb7948101c1b"),
    }
    norfolk = row == 6423 and saved["building_id"] == "385-1" and digest == "01e1d9c3428e"
    jay = row == 4844 and saved["building_id"] == "578-34" and digest == "08c534d7cf4e"
    montgomery = row == 18049 and saved["building_id"] == "49-17" and digest == "f4840014482f"
    putnam = row == 3658 and saved["building_id"] == "731-12" and digest == "dc09c532b834"
    laurel = row == 4499 and saved["building_id"] == "654-4" and digest == "626df828d27e"
    otis = row == 6247 and saved["building_id"] == "423-18" and digest == "e6238d149696"
    amory = row == 6273 and saved["building_id"] == "394-25" and digest == "99970dfe1b74"
    winter = row == 6973 and saved["building_id"] == "393-6" and digest == "542f99077425"
    groups, panes = {}, []
    for m in entrance_rails(row, saved["building_id"], digest):
        groups.setdefault(("paint", "#38383b"), []).append((turn(m.vert_properties, saved["frame"]), m.tri_verts))
    if row == 5346 and saved["building_id"] == "441-40" and digest == "213e03cb6b7f":
        for m in tremont_glazing():
            groups.setdefault(("paint", "#c3c2bc"), []).append((turn(m.vert_properties, saved["frame"]), m.tri_verts))
    if row == 5371 and saved["building_id"] == "503-11" and digest == "4a442be67fc3":
        for m in windsor_course():
            groups.setdefault(("paint", "#944534"), []).append((turn(m.vert_properties, saved["frame"]), m.tri_verts))
    site = (row, saved["building_id"], digest)
    garden = GARDEN_FLIGHTS.get(site)
    cambridge = site == (8012, "320-11", "647ba6403c14")
    flights = valentine_flights(site, saved["spec"]["parts"])
    for paint, edge in chain(entrance_edges(site), pleasant_roofs(site), porch_woodwork(site), paired_woodwork(site)):
        mesh = edge.to_mesh()
        groups.setdefault(("paint", paint), []).append((turn(mesh.vert_properties, saved["frame"]), mesh.tri_verts))
    profiles = porch_profiles(*site)
    parts = school_ground.fit(built["parts"], saved["frame"]) if site == BALDWIN else built["parts"]
    for name, material, _, v, f in parts:
        if omit_entry_part(site, name):
            continue
        v, f = paired_entry(site, name, v, f)
        if site in (SECKEL_CANOPY, WINDSOR_OVALS) and name.startswith("porch post"):
            pier = list(iron_pier(site, name, v))
            if pier:
                for member in pier:
                    wire = member.to_mesh()
                    groups.setdefault(("paint", color[material]), []).append((turn(wire.vert_properties, saved["frame"]), wire.tri_verts))
                continue
        if profiles:
            prefix, _, piece = name.rpartition(" ")
            if prefix in profiles and piece.isdecimal():
                if piece != "1":
                    continue
                panel = profiles[prefix]
                v, f = panel.vert_properties, panel.tri_verts
        if material == "ground":
            continue
        if site == AUBURN_GABLE:
            if name == "fanlight glass 1":
                # A fan is not a rectangular pane in the Walk format.
                paint = color["glass"]
                groups.setdefault(("paint", paint), []).append((turn(v, saved["frame"]), f))
                continue
            if name in ("fanlight bar left", "fanlight bar right"):
                # The two bars fan out from a short bottom rail.
                slope = 1 if name.endswith("left") else -1
                v = np.array(v, float)
                v[:, 1] += slope * np.interp(v[:, 2], [10.6, 11.95], [-.58, .49])
                v[v[:, 2] > 11, 2] += .11
        if site == HOWARD_PANELS:
            # The panel mouldings sit on a flat face above the porch.
            # Retain the siding around the corner and on the lower bay.
            if name in ("A", "over entry"):
                front = np.all(np.abs(v[f, 0]+31.8) < .001, axis=1)
                groups.setdefault(("paint", "#ebeae4"), []).append((turn(v, saved["frame"]), f[front]))
                f = f[~front]
            elif name.startswith("panel "):
                material = "trim"
        if site == CALLENDER_RAMP:
            if name in ("front house window 4 frame", "front house window 5 frame"):
                v, f = callender_frame(v)
            elif name == "front door 1 frame":
                material = "black"
            if name in ("lower ramp", "upper ramp", "lower ramp rail", "upper ramp rail", "ramp end rail"):
                continue
            if name.startswith("step rail "):
                material = "black"
        if site == MEDEIROS_REAR and name == "entry brackets":
            panel = medeiros_brackets()
            v, f = panel.vert_properties, panel.tri_verts
        if site == PLEASANT_HOOD and name.startswith("entry hood posts "):
            material = "iron"
        if site in (WILLIAM_ENTRY, GILMORE_FRONT) and name == "front steps":
            material = "concrete"
        if material == "door":
            v, f = rounded_lights(site, name, v, f)
            for paint, piece, faces in entrance_joinery(row, saved["building_id"], digest, name, v):
                groups.setdefault(("paint", paint), []).append((turn(piece, saved["frame"]), faces))
        if name in rails:
            v, f = rail_mesh(rails[name])
        elif howard:
            v = howard_grade(name, v)
        elif norfolk:
            v = norfolk_grade(name, v)
        elif jay:
            v = jay_grade(name, v)
        elif montgomery:
            v = montgomery_grade(name, v)
        elif putnam:
            v = putnam_grade(name, v)
        elif site == THORNDIKE_SASH:
            v, f = thorndike_sash(name, v, f)
        elif site == THORNDIKE_RECESS:
            v, f = thorndike_entry(site, name, v, f)
        elif site in (GREEN_PASSAGE, AUBURN_GABLE, HOWARD_PANELS, DANA_STEPS, PLEASANT_CENTER, SECKEL_CANOPY, WINDSOR_OVALS, THORNDIKE_FANS) or row in (4087, 4578, 4730):
            v, f = secondary_flight(site, name, v, f)
        elif laurel:
            v = laurel_grade(name, v)
        elif otis and material == "shutter":
            for panel, faces in otis_panels(name, v):
                groups.setdefault(("paint", "#e8e0ce"), []).append((turn(panel, saved["frame"]), faces))
        elif winter and name == "awning":
            for piece, faces in winter_hood(v):
                groups.setdefault(("paint", color["metal"]), []).append((turn(piece, saved["frame"]), faces))
        elif amory and name == "front rake":
            v, f = amory_rake(v)
        if name in checked and name not in rails:
            local = turn(v, saved["frame"]) - [*middle, 0]
            v, f = fit_rail(checked[name], v, np.asarray(f), local)
        if garden:
            v = garden_grade(garden, name, v)
        elif side_steps:
            v = side_grade(row, name, v)
        elif row == 4355:
            v = perry_grade(site, name, v)
        elif row == 5644:
            v = ellery_grade(site, name, v)
        elif flights:
            v = valentine_grade(flights, name, v)
        elif cambridge:
            if name in ("down step 0", "down step 1", "down step 2"):
                continue  # now under the single level apron
            v = cambridge_entry(name, v)
        elif site == SODEN:
            v = soden_landing(name, v)
        v, f = turn(v, saved["frame"]), np.asarray(f)
        if trim and (name.endswith(" frame") or name in ("fascia 2", "porch lattice", "porch lattice right")):
            f = stable_diagonals(v - [*middle, 0], f)
        if material == "glass" and (flat := pane(v, f, middle, normals.get(name))):
            panes.append(flat)
            continue
        paint = color.get(material, color["wall"])
        if site == FRANKLIN_FAN and name == "front A door 1":
            paint = "#855447"
        if site == HAMLIN_SCREEN and name == "back B door 1 hood":
            material, paint = "metal", "#d9d9d6"
        if site == HARVARD_STEPS and name == "front steps":
            material, paint = "brick", color["brick"]
        if site == KINNAIRD and name == "landing rail":
            paint = "#373638"
        if site == HOWARD_BAY and name == "side entry door":
            paint = "#696e73"
        if site == JAY_BAY and name.startswith(("step rail ", "porch rail ")):
            paint = "#51525a"
        wall = material == "wood" if siding else material in WALLS and paint == look[2]
        kind = "roof" if material in ("roof", "slate") else "brick" if material == "brick" else "wall" if wall else "paint"
        if site == BALDWIN and name.startswith("paving "):
            kind = "ground"  # drawn without casting a shadow, like Walk's own pavement
        if site == HAMLIN_SCREEN and material == "wood":
            # Teal clapboards in both 2023 and 2024 City views. The
            # earlier photograph and distant model keep their older green.
            kind, paint = "paint", "#43bfc3"
        if site == FRANKLIN_PLACE and name == "brick body":
            # Smooth salmon finish in photo-0, including the narrow
            # jamb beside the stack of small side windows.
            kind, paint = "paint", "#bf978e"
        if site == PLEASANT_CENTER and name in ("mansard main", "mansard wing", "mansard front"):
            # The 2023 restoration photographs show rounded slate courses
            # below the upper roof. Split the two steep slopes before
            # rounding can tip a short horizontal edge into their range.
            a, b, c = v[f].transpose(1, 0, 2)
            cross = np.cross(b - a, c - a)
            level = cross[:, 2] / np.linalg.norm(cross, axis=1)
            skirt = (level > .08) & (level < .19)
            groups.setdefault(("paint", "#62697c"), []).append((v, f[skirt]))
            f = f[~skirt]
        groups.setdefault((kind, paint), []).append((v, f))
    if site == HOWARD_BAY:
        for paint, piece in howard_porch():
            mesh = piece.to_mesh()
            v, f = turn(mesh.vert_properties, saved["frame"]), mesh.tri_verts
            if paint == "glass":
                panes.append(pane(v, f, middle))
            else:
                groups.setdefault(("paint", paint), []).append((v, f))
    vertices, corners, listed, n = [], [], [], 0
    ordered = sorted(groups.items())
    grids = [(np.concatenate([v[f] for v, f in parts]) - [*middle, 0]) * SCALE for _, parts in ordered]
    if fit_grid:
        stops = np.cumsum([len(t) for t in grids])[:-1]
        grids = np.split(fit_faces(np.concatenate(grids)), stops)
    for ((kind, paint), _), t in zip(ordered, grids):
        q = t if fit_grid else np.round(t).astype(int)
        if abs(q).max() > 32767:
            sys.exit(f"Row {row} is too large for this format.")
        area = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1)
        q = q[area > 0]
        v, f = np.unique(q.reshape(-1, 3), axis=0, return_inverse=True)
        listed.append([kind, paint, len(f) // 3])
        vertices.append(v)
        corners.append(f.reshape(-1) + n)
        n += len(v)
    v, f = np.concatenate(vertices), np.concatenate(corners)
    g = np.array(panes, float).reshape(-1, 7)  # a photo can show only blank walls
    # Keep the panes in the local frame too. City coordinates lose precision as float32.
    g[:, :2] -= middle
    if compact:
        if len(v) > 65536:
            sys.exit(f"Row {row} has too many vertices for delta16.")
        shape, indices = deltas(v.T), deltas(f)
    else:
        shape, indices = v.astype("<i2").tobytes(), f.astype("<u4").tobytes()
    data = align(shape) + align(indices) + g.astype("<f4").tobytes()
    box = v / SCALE + [*middle, 0]
    entry = dict(id=saved["building_id"], spec=fingerprint(row), file=f"{row}.bin?v={made.digest(data)}", bytes=len(data),
                 origin=[round(float(c), 3) for c in middle], bbox=[round(float(c), 1) for c in (*box[:, :2].min(0), *box[:, :2].max(0))],
                 vertices=len(v), panes=len(g), footing=color["stone"], groups=listed)
    if siding:
        entry["siding"] = color["wood"]
    if compact:
        entry["layout"] = "delta16"
    if fit_grid:
        entry["fitGrid"] = True
    return data, entry


def load():
    f = OUT / "index.json"
    return json.loads(f.read_text())["rows"] if f.exists() else {}


def check():
    source, rows = identity.source_rows(), load()
    files = {f.name for f in OUT.iterdir()} - {"index.json"}
    if files != {f"{r}.bin" for r in rows}:
        sys.exit("walk/house-details and its index list different files.")
    for row, e in rows.items():
        saved, data = json.loads((HERE / "specs" / f"{row}.json").read_text()), (OUT / f"{row}.bin").read_bytes()
        identity.require_row(saved, source)
        if e["id"] != saved["building_id"] or e["spec"] != fingerprint(row):
            sys.exit(f"The saved model of row {row} changed. Run python building-models/walk_details.py {row}.")
        if len(data) != e["bytes"] or made.digest(data) != e["file"].split("=")[1]:
            sys.exit(f"{row}.bin does not match its index entry.")
        try:
            v, f = geometry(data, e)
            if e.get("fitGrid") and not grid_normals(v[f].astype(np.int64)).any(axis=1).all():
                raise ValueError("Collapsed house detail face")
        except ValueError as exc:
            sys.exit(f"{row}.bin: {exc}")
    print(f"{len(rows)} houses with measured openings")


def main(args):
    if args == ["--check"]:
        return check()
    compact, fit_grid = "--compact" in args, "--fit-grid" in args
    args = [arg for arg in args if arg not in ("--compact", "--fit-grid")]
    if not args or not all(a.isdigit() for a in args):
        sys.exit(__doc__)
    rows = load()
    # Reject a bad fit before replacing any file in a multi-house batch.
    pending = {}
    for row in args:
        # An ordinary refresh preserves each existing file's layout.
        layout = rows.get(row, {}).get("layout")
        if layout not in (None, "delta16"):
            sys.exit(f"Unknown house detail layout for row {row}.")
        fitted = rows.get(row, {}).get("fitGrid", False)
        try:
            pending[row], rows[row] = pack(int(row), compact=compact or layout == "delta16", fit_grid=fit_grid or fitted)
        except ValueError as exc:
            sys.exit(f"Row {row}: {exc}")
    OUT.mkdir(exist_ok=True)
    for row, data in pending.items():
        (OUT / f"{row}.bin").write_bytes(data)
        print(row, f"{len(data) / 1024:.0f} KB, {sum(g[2] for g in rows[row]['groups'])} triangles, {rows[row]['panes']} panes")
    text = "{\n" + f'"scale": {SCALE},\n"rows": {{\n' + ",\n".join(f'"{r}": {json.dumps(rows[r])}' for r in sorted(rows, key=int)) + "\n}\n}\n"
    (OUT / "index.json").write_text(text)


if __name__ == "__main__":
    main(sys.argv[1:])
