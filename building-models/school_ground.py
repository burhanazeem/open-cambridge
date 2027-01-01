"""Seat the paving, garden and street furniture of the Baldwin School (row 10380) on Walk's own ground.

The saved model follows the 2021 laser scan, which differs from Walk's 25 ft terrain lattice by up to half a foot, and it draws
the City sidewalk that Walk already draws. For Walk only:

- Leave out what lies on the mapped public sidewalk, including its curb and tree pits.
- Lay the school's paving as one flat mosaic just above Walk's surface. No two pieces overlap. The joints are gaps that show a
  bed of mortar underneath.
- Move everything that stands on that paving by the same amount as the paving below it.

The building, its raised walk, landing, ramp and steps keep their measured heights. The saved model is not changed.
"""

import gzip, json, re
from pathlib import Path
import numpy as np
import shapely as g

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = np.array([761000.0, 2963000.0])
LATTICE = 25  # ft between Walk's terrain vertices, viewer/terrain.js
TOP = 0.46  # over the bare terrain. Walk's sidewalks are at .39 and its lawn at .31
BED = 0.05  # the mortar lies this far below the paving
ANCHOR = (-1189.0, 1587.0)  # in front of the Oxford Street doors, in Walk feet
LEVEL = 0.855  # height of the bare terrain there in the model, also in stairGrades in viewer/house-details.mjs

# Later layers cover earlier ones.
LAYERS = [
    ("painted ground", "garden slab", "garden brick", "walk slab", "plaza slabs", "entrance brick", "plaza brick band",
     "walk brick band", "sidewalk brick", "sidewalk slab", "west walk brick"),
    ("garden band", "plaza band", "entrance band", "walk band", "sidewalk band", "sidewalk cross band", "wall foot band",
     "west walk band", "rail foot slab", "ground paint"),
    ("dark paver", "entrance slab", "grate", "painted line"),
]
JOINTS = ("paver joint", "slab joint", "walk joint")
STREET = ("Oxford St sidewalk brick", "curb", "curb band", "tree pit", "tree pit edge")
RISERS = ("west walk edge",)  # they take up a slope that the flat mosaic does not have
MASSES = ("main", "pavilion", "back pavilion", "west pavilion", "rear wing", "tower", "pier", "bay", "bay base")
GAP = 1.2  # ft. A narrower strip between the paving and a wall is paved too
# Measured with the building, or resting on it.
FIXED = ("main", "pavilion", "back pavilion", "west pavilion", "rear wing", "tower", "pier", "bay", "tile", "dark brick strip",
         "downspout", "sill", "belt", "door", "date stone", "service door", "raised walk", "landing", "ramp", "middle step",
         "west step", "low wall", "stainless rail", "window", "wall under", "bait box", "fence", "shed")
RAISED = g.box(-63.2, -56.2, -50, 20.6)  # raised walk, landing, steps and ramp
# Concrete under the raised walk and up to the garden wall. The foot of the ramp runs down into it.
UNDER = g.box(-69.1, -64, -50.3, 21)


def kind(name):
    return re.sub(r"[ \d]+$", "", name)


class Ground:
    def __init__(self, frame):
        data = json.loads((ROOT / "data/terrain.json").read_text())
        self.grid, self.values = data["grid"], np.array(data["values"], float) / 10
        a = np.radians(frame["x_axis_deg"])
        self.turn = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
        self.origin = np.array(frame["origin"]) - ORIGIN
        self.base = self.terrain(np.array([ANCHOR]))[0] - LEVEL

    def walk(self, p):
        return np.asarray(p, float) @ self.turn + self.origin

    def local(self, p):
        return (np.asarray(p, float) - self.origin) @ self.turn.T

    def sample(self, x, y):
        q, s = self.values, self.grid["step"]
        u, v = (x - self.grid["west"]) / s, (self.grid["north"] - y) / s
        i, j = np.floor(u).astype(int), np.floor(v).astype(int)
        s, t = u - i, v - j
        return (q[j, i] * (1 - s) + q[j, i + 1] * s) * (1 - t) + (q[j + 1, i] * (1 - s) + q[j + 1, i + 1] * s) * t

    def terrain(self, p):
        """Two flat triangles in every lattice cell, as in surface() in viewer/terrain.js."""
        west, north = self.grid["west"], self.grid["north"]
        u, v = (p[:, 0] - west) / LATTICE, (north - p[:, 1]) / LATTICE
        i, j = np.floor(u), np.floor(v)
        s, t = u - i, v - j
        at = lambda a, b: self.sample(west + (i + a) * LATTICE, north - (j + b) * LATTICE)
        a, d = at(0, 0), at(1, 1)
        b, c = at(1, 0), at(0, 1)
        return np.where(s >= t, a + s * (b - a) + t * (d - b), a + t * (c - a) + s * (d - c))

    def top(self, p):
        """Height of the new paving in the model, for points in the model."""
        return self.terrain(self.walk(p)) - self.base + TOP

    def cells(self, bounds):
        """The terrain triangles over a box in the model, in model feet."""
        x0, y0, x1, y1 = bounds
        w = self.walk([[x0, y0], [x0, y1], [x1, y0], [x1, y1]])
        west, north = self.grid["west"], self.grid["north"]
        for i in range(int((w[:, 0].min() - west) // LATTICE), int((w[:, 0].max() - west) // LATTICE) + 1):
            for j in range(int((north - w[:, 1].max()) // LATTICE), int((north - w[:, 1].min()) // LATTICE) + 1):
                q = [(west + (i + a) * LATTICE, north - (j + b) * LATTICE) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
                q = self.local(q)
                yield g.Polygon(q[[0, 1, 2]])
                yield g.Polygon(q[[0, 2, 3]])


def street():
    """The mapped public sidewalk around the school, in Walk feet."""
    with gzip.open(ROOT / "walk/streets.json.gz") as f:
        walks = json.load(f)["walks"]
    near = g.Point(-1172, 1590)
    found = [p for rings in walks for p in [g.Polygon(np.array(rings[0]).reshape(-1, 2) / 10)] if p.is_valid and p.covers(near)]
    if len(found) != 1:
        raise ValueError("Check the mapped sidewalk beside the Baldwin School")
    return found[0]


def outline(v, f):
    """Plan of the faces that look up, and the height of the highest one."""
    t = v[f]
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    t = t[n[:, 2] > 0.5 * np.linalg.norm(n, axis=1)]
    return g.make_valid(g.union_all([g.Polygon(q[:, :2]) for q in t])), t


def flat(shape):
    return [p for p in g.get_parts(shape) if p.geom_type == "Polygon" and p.area > 0.002] if not shape.is_empty else []


def drape(shape, ground, drop=0.0):
    """Triangles over a plan, split along the terrain lattice, facing up."""
    out = []
    for cell in ground.cells(shape.bounds):
        for p in flat(shape.intersection(cell)):
            for t in g.get_parts(g.constrained_delaunay_triangles(p)):
                q = np.array(t.exterior.coords)[:3]
                if t.area < 1e-4:
                    continue
                if g.is_ccw(t.exterior) is False:
                    q = q[::-1]
                out.append(np.c_[q, ground.top(q) - drop])
    v = np.array(out).reshape(-1, 3)
    return v, np.arange(len(v)).reshape(-1, 3)


def edge(shape, ground, depth=0.45):
    """A short face down from the outer edge, so that the paving never floats over the lawn."""
    out = []
    for p in flat(shape):
        for ring in (p.exterior, *p.interiors):
            c = np.array(g.segmentize(ring, 6).coords)[:, :2]
            if ring.is_ccw != (ring is p.exterior):
                c = c[::-1]
            z = ground.top(c)
            for a, b, h, k in zip(c, c[1:], z, z[1:]):
                q = [[*a, h - depth], [*b, k - depth], [*b, k], [*a, h]]
                out += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
    v = np.array(out).reshape(-1, 3)
    return v, np.arange(len(v)).reshape(-1, 3)


def fit(parts, frame):
    """The parts of the built model, with the ground pieces replaced or moved."""
    ground = Ground(frame)
    public = g.Polygon(ground.local(np.array(street().exterior.coords)))
    keep, layers, joints, loose, tops, masses = [], [[], [], []], [], [], [], []
    for part in parts:
        name, material, extra, v, f = part
        v, f, k = np.array(v, float), np.asarray(f), kind(name)
        middle = g.Point((v[:, :2].min(0) + v[:, :2].max(0)) / 2)
        layer = next((n for n, names in enumerate(LAYERS) if k in names), None)
        if material == "ground" or k in STREET or k in RISERS:
            continue
        if v[:, 2].min() < 0 and any(k == q or k.startswith(q + " ") for q in MASSES):
            masses.append(g.box(*v[:, :2].min(0), *v[:, :2].max(0)))
        if layer is not None or k in JOINTS:
            if v[:, 2].max() > 1 and RAISED.covers(middle):
                keep.append(part)
                continue
            plan, faces = outline(v, f)
            if layer is None:
                joints.append(plan)
            else:
                layers[layer].append((material, plan))
                tops.append((plan, faces))
            continue
        fixed = any(k == q or k.startswith(q + " ") for q in FIXED) or v[:, 2].min() > 2.7
        (keep if fixed else loose).append(part)

    # The highest layer first. Each piece takes what is still free.
    joint, taken, mosaic = g.union_all(joints), g.MultiPolygon(), {}
    for n in (2, 1, 0):
        for material, plan in layers[n]:
            piece = g.make_valid(plan.difference(taken).difference(public))
            taken = taken.union(plan)
            mosaic.setdefault(material, []).append(piece.difference(joint) if n == 0 else piece)
    walls, square = g.union_all(masses), dict(join_style="mitre")
    closed = taken.union(UNDER).union(walls)
    closed = closed.buffer(GAP / 2, **square).buffer(-GAP / 2, **square).intersection(walls.buffer(GAP, **square))
    under = closed.difference(walls).union(UNDER).difference(taken).difference(public)
    mosaic.setdefault("slab", []).append(under)
    taken = taken.union(under)
    whole = g.make_valid(taken.difference(public)).buffer(0.01).buffer(-0.01)
    for material, pieces in sorted(mosaic.items()):
        keep.append((f"paving {material}", material, None, *drape(g.union_all(pieces), ground)))
    keep.append(("paving bed", "joint", None, *drape(whole, ground, BED)))
    keep.append(("paving edge", "slab", None, *edge(whole, ground)))

    # Height of the model's own paving below a point, for the things that stand on it.
    tree = g.STRtree([p for p, _ in tops])

    def was(x, y):
        best = None
        for i in tree.query(g.Point(x, y), "intersects"):
            for t in tops[i][1]:
                m = np.c_[t[:, :2], np.ones(3)]
                if abs(np.linalg.det(m)) < 1e-6 or not g.Polygon(t[:, :2]).buffer(0.01).covers(g.Point(x, y)):
                    continue
                z = np.linalg.solve(m, t[:, 2]) @ [x, y, 1]
                best = z if best is None else max(best, z)
        return best

    # Pieces that touch in plan move together.
    boxes = [g.box(*np.array(p[3])[:, :2].min(0), *np.array(p[3])[:, :2].max(0)).buffer(0.1) for p in loose]
    for cluster in g.get_parts(g.union_all(boxes)):
        members = [p for p, b in zip(loose, boxes) if cluster.intersects(b)]
        c = np.array(cluster.centroid.coords[0])
        seen = [(z, q) for q in [c, *np.array([b.centroid.coords[0] for p, b in zip(loose, boxes) if cluster.intersects(b)])]
                for z in [was(*q)] if z is not None]
        lift = float(np.median([ground.top(np.array([q]))[0] - z for z, q in seen])) if seen else 0.0
        for name, material, extra, v, f in members:
            v = np.array(v, float)
            v[:, 2] += lift
            if name.startswith("welcome sign"):
                v[:, 2] += 0.4  # its foot stands on the path, clear of the last line of lettering
            keep.append((name, material, extra, v, f))
    return keep
