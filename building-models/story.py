#!/usr/bin/env python3
"""Optional. One picture that explains how a model was made, for a pull request. No AI.

  python story.py building-models/work/9544        writes story.png

Contains the assessor photo. Check it for people and plates before posting.
"""

import json, pickle, sys
from pathlib import Path
import cv2, matplotlib, numpy as np, shapely
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import Polygon
from build import Building, as_mesh
from look import city_mesh, edges, raster, views
from solve import project
from survey import planes

W, H, TEXT, GAP = 800, 600, 118, 24
PALETTE = [
    (39, 110, 180),
    (225, 120, 40),
    (60, 150, 80),
    (190, 60, 70),
    (130, 90, 180),
    (150, 100, 70),
    (215, 110, 180),
    (110, 150, 40),
    (30, 160, 175),
]
FONTS = Path(matplotlib.get_data_path()) / "fonts/ttf"
font = lambda size, bold=False: ImageFont.truetype(
    str(FONTS / ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf")), size
)


def dots(X, color, view, size=2.4):
    """Points seen from the same place as the drawn views, near ones on top."""
    eye, target, f = np.array(view[0], float), np.array(view[1], float), view[2] * W / 1400
    z = (target - eye) / np.linalg.norm(target - eye)
    x = np.cross(z, [0, 0, 1])
    x /= np.linalg.norm(x)
    q = (X - eye) @ np.array([x, np.cross(z, x), z]).T
    im = Image.new("RGB", (W, H), (236, 240, 244))
    d = ImageDraw.Draw(im)
    for i in np.argsort(-q[:, 2]):
        u, v = W / 2 + f * q[i, 0] / q[i, 2], H / 2 + f * q[i, 1] / q[i, 2]
        d.ellipse([u - size, v - size, u + size, v + size], fill=tuple(int(c) for c in color[i]))
    return im


def wrap(d, text, f, width):
    lines = [""]
    for w in text.split():
        t = (lines[-1] + " " + w).strip()
        if d.textlength(t, font=f) <= width:
            lines[-1] = t
        else:
            lines.append(w)
    return lines


def main(d):
    d = Path(d)
    facts, spec, solved, chk = (
        json.load(open(d / f)) for f in ("facts.json", "spec.json", "solved.json", "check.json")
    )
    if not solved["cameras"]:
        sys.exit("story.py needs a photo with a solved camera")
    K = pickle.load(open(d / "parts.pkl", "rb"))
    P, col = K["parts"], K["colors"]
    name, cam = next(iter(solved["cameras"].items()))
    photo = cv2.imread(str(d / f"{name}.png"))
    size = cam["size"]
    info = next(p for p in facts["photos"] if p["file"] == f"{name}.png")
    view = views(P)["front_left"]
    view = (view[0], view[1], view[2] * 1.2)

    # crop every photo panel to the building
    V = np.vstack([p[3] for p in P if p[1] != "ground"])
    V = V[V[:, 2] > V[:, 2].max() * 0.08]  # skip what is below ground
    uv = project(cam["cam"], V, size)[0]
    (u0, v0), (u1, v1) = np.maximum(uv.min(0) - 40, 0), np.minimum(uv.max(0) + 40, size)
    w = min(max(u1 - u0, (v1 - v0) * W / H), size[0], size[1] * W / H)
    h = w * H / W
    x0 = int(np.clip((u0 + u1 - w) / 2, 0, size[0] - w))
    y0 = int(np.clip((v0 + v1 - h) / 2, 0, size[1] - h))
    s = W / w
    crop = lambda im: Image.fromarray(
        cv2.cvtColor(
            cv2.resize(im[y0 : int(y0 + h), x0 : int(x0 + w)], (W, H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB
        )
    )
    at = lambda q: ((q[0] - x0) * s, (q[1] - y0) * s)
    pale = cv2.addWeighted(photo, 0.6, np.full_like(photo, 255), 0.4, 0)

    # laser
    pts = np.load(d / "points.npy")
    g = shapely.union_all([Polygon(r).buffer(0) for r in facts["footprint"]])
    near = pts[shapely.contains_xy(g.buffer(9), pts[:, 0], pts[:, 1])]
    ours = (near[:, 3] == 6) & shapely.contains_xy(g.buffer(1.5), near[:, 0], near[:, 1])
    ground = near[:, 3] == 2
    t = np.clip(near[:, 2] / near[ours][:, 2].max(), 0, 1)
    c = np.where(
        ours[:, None],
        matplotlib.colormaps["viridis"](t)[:, :3] * 255,
        np.where(ground[:, None], [168, 180, 160], [205, 210, 214]),
    )
    keep = ours | ground
    close = (view[0], view[1], view[2] * 1.4)
    laser = dots(near[keep][:, :3], c[keep], close, 3.2)
    roof = pts[
        shapely.contains_xy(g.buffer(1), pts[:, 0], pts[:, 1]) & (pts[:, 3] == 6) & (pts[:, 4] == 1) & (pts[:, 2] > 7)
    ][:, :3]
    pl, _ = planes(roof)
    c = np.full((len(roof), 3), 190.0)
    for i, (_, j) in enumerate(pl):
        c[j] = PALETTE[i % len(PALETTE)]
    patches = dots(roof, c, close, 4.4)

    # corners
    ph = spec["photos"][name]
    corners = crop(pale)
    q = ImageDraw.Draw(corners)
    for u, v, u2, v2, *_ in ph.get("edges", []):
        q.line([*at((u, v)), *at((u2, v2))], fill=(0, 110, 200), width=4)
    marks = np.array(ph["marks"], float)
    fit = project(cam["cam"], marks[:, 2:5], size)[0]
    for i, (m, r) in enumerate(zip(marks, fit)):
        (a, b), (e, f) = at(m[:2]), at(r)
        q.ellipse([a - 11, b - 11, a + 11, b + 11], outline=(215, 40, 40), width=4)
        q.line([e - 9, f, e + 9, f], fill=(0, 110, 200), width=4)
        q.line([e, f - 9, e, f + 9], fill=(0, 110, 200), width=4)

    # the measured shell alone, then openings
    shell = Building(d)
    shell.spec["parts"] = [p for p in shell.spec["parts"] if p.get("from") == "laser"]
    plain = [(n, m, e, *(lambda t: (t.vertices, t.faces))(as_mesh(x))) for n, m, e, x in shell.make() if n != "ground"]
    solid = raster(plain, {k: "#7fa6cf" for k in col}, cam, size=tuple(size))
    away = np.all(solid > 230, axis=2)
    low = raster([p for p in P if p[1] == "ground"], col, cam, size=tuple(size))
    away |= ~np.all(low > 230, axis=2)
    shell = crop(np.where(away[..., None], pale, cv2.addWeighted(photo, 0.25, solid, 0.75, 0)))
    windows = crop(pale)
    q = ImageDraw.Draw(windows)
    count = 0
    for p in spec["parts"]:
        if p.get("px", [""])[0] != name:
            continue
        a, b = at(p["px"][1:3]), at(p["px"][3:5])
        q.rectangle([*a, *b], outline=(0, 130, 70), width=4)
        count += 1
        x = solved["boxes"][p["name"]]
        if b[0] - a[0] > 45:
            label = f"{x[1] - x[0]:.1f} x {x[3] - x[2]:.1f} ft"
            wide = q.textlength(label, font=font(15, True))
            q.rectangle([a[0], b[1] + 4, a[0] + wide + 8, b[1] + 25], fill=(0, 130, 70))
            q.text((a[0] + 4, b[1] + 5), label, font=font(15, True), fill="white")
    render = raster(P, col, cam, size=tuple(size))
    pic = lambda parts, colors=col: Image.fromarray(
        cv2.cvtColor(raster(parts, colors, None, (view[0], view[1], view[2] * W / 1400), (W, H)), cv2.COLOR_BGR2RGB)
    )
    old = city_mesh(d)
    m, k = chk["model"], chk.get("walk_today")
    guess = [p[0] for p in P if p[2] == "guess"]
    panels = [
        (
            crop(photo),
            "Start with the assessor's photo",
            f"Taken {info['taken'] or 'on an unknown date'}. It shows windows, trim and materials, but no measurements.",
        ),
        (
            laser,
            "Add the laser scan",
            f"{facts['laser'].split(',')[0]}. {int(ours.sum()):,} returns on this building, colored by height.",
        ),
        (
            patches,
            "Find the flat surfaces",
            f"A script groups the roof returns into {len(pl)} patches and measures each slope and height.",
        ),
        (
            corners,
            "Match corners to find the camera",
            f"Red: {len(marks)} corners marked in the photo. Blue: the same corners from the laser, plus one wall edge. Typical miss {cam['median_px']:.0f} px of {size[0]}.",
        ),
        (
            shell,
            "Build the measured shapes",
            "Walls, roofs and chimneys sized from the laser, placed over the photo with the solved camera.",
        ),
        (
            windows,
            "Measure the openings",
            f"{count} boxes drawn on the photo. With the camera known, pixels become feet.",
        ),
        (
            crop(edges(photo, render)),
            "Add the details and check",
            "Dormers, trim and porches read from the photo. Red model edges should land on real edges.",
        ),
        (
            pic(old + [p for p in P if p[1] == "ground"]),
            "Before: Walk's Geometry view",
            f"Typical roof error {k['median_ft']:.2f} ft against the laser.",
        )
        if old
        else None,
        (
            pic(P),
            "After: the finished model",
            f"Typical roof error {m['median_ft']:.2f} ft. {len(P) - 1} parts, {len(guess)} of them guesses on walls no photo shows.",
        ),
    ]
    panels = [p for p in panels if p]
    rows = -(-len(panels) // 3)
    sheet = Image.new("RGB", (3 * W + 4 * GAP, 96 + rows * (H + TEXT + GAP)), "white")
    q = ImageDraw.Draw(sheet)
    q.text((GAP, 24), f"{facts['address']}: from public records to a 3D model", font=font(40, True), fill=(25, 30, 35))
    for i, (im, title, text) in enumerate(panels):
        x, y = GAP + i % 3 * (W + GAP), 96 + i // 3 * (H + TEXT + GAP)
        sheet.paste(im, (x, y))
        q.text((x, y + H + 10), f"{i + 1}. {title}", font=font(27, True), fill=(25, 30, 35))
        for j, line in enumerate(wrap(q, text, font(20), W)):
            q.text((x, y + H + 48 + j * 27), line, font=font(20), fill=(70, 78, 86))
    sheet.save(d / "story.png", optimize=True)
    print(d / "story.png", sheet.size)


if __name__ == "__main__":
    main(sys.argv[1])
