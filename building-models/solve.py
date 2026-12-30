#!/usr/bin/env python3
"""Step 4. Find each photo's camera from marked corners, then turn window and door pixels into feet. No AI.

  python building-models/solve.py building-models/work/9544    reads spec.json, writes solved.json

spec.json "photos": {"photo-0": {"marks": [[u, v, x, y, z], ...],            corners seen in the photo and known from laser
                                 "edges": [[u1, v1, u2, v2, x, y], ...]}}    vertical wall corners at x, y
Any part with "px": ["photo-0", u0, v0, u1, v1] gets its "box" [from, to, bottom, top] on its wall.

By default, solving also applies:
  1. Street-corridor ground prior sampled from class-2 lidar points in front of the house.
  2. Regularized 1-parameter radial lens distortion k1 (optional 8th entry cam[7], bounded to [-0.12, 0.02]).
  3. Full-resolution coarse-to-fine 3D wireframe edge alignment against oriented photo gradients, with a
     strict non-regression acceptance gate and d/cameras_align.json caching.
  4. Vectorized local 3D wall-coordinate opening-box snapping with occlusion, shutter, railing, and overlap guards.

Set ALIGN_MODE=baseline to disable all four stages and run the plain pinhole solver. Other modes:
all (default), k1_ground, ground_only, edge_only, cam_only, snap_only.
"""

from dataclasses import dataclass
import hashlib
import itertools
import json
import os
from pathlib import Path
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares
import shapely
from shapely.geometry import Polygon

from shorthand import SIDE, expand, face, shape, spot, surface, top_at

HERE = Path(__file__).resolve().parent
WALL = {"front": (0, 1), "back": (0, 1), "left": (1, 0), "right": (1, 0)}  # fixed axis, running axis
ALIGN_VERSION = "v3.0"
# Wide-angle street cameras show barrel distortion (k1 <= 0) and at most tiny pincushion;
# [-0.12, 0.02] keeps g(r) = r * (1 + k1 * r^2) strictly monotonic across 1600x1200 frames (f >= 900).
K1_BOUNDS = (-0.12, 0.02)


@dataclass
class AlignConfig:
    street_ground: bool = True
    radial_k1: bool = True
    edge_refine: bool = True
    box_snap: bool = True
    use_cache: bool = True

    @classmethod
    def from_mode(cls, mode=None):
        mode = (mode if mode is not None else os.environ.get("ALIGN_MODE", "all")).strip().lower()
        if mode in ("all", "full", "1", "true", ""):
            return cls(True, True, True, True)
        if mode in ("baseline", "off", "none", "0", "false"):
            return cls(False, False, False, False)
        if mode == "k1_ground":
            return cls(True, True, False, False)
        if mode == "ground_only":
            return cls(True, False, False, False)
        if mode == "edge_only":
            return cls(False, False, True, False)
        if mode == "cam_only":
            return cls(True, True, True, False)
        if mode == "snap_only":
            return cls(False, False, False, True)
        raise ValueError(f"Unknown ALIGN_MODE: {mode!r}")

    @property
    def enabled(self):
        return self.street_ground or self.radial_k1 or self.edge_refine or self.box_snap


_ACTIVE_CONFIG = AlignConfig.from_mode()


def set_config(cfg):
    global _ACTIVE_CONFIG
    _ACTIVE_CONFIG = cfg


def get_config():
    return _ACTIVE_CONFIG


# ---------------------------------------------------------------------------
# 1. Projection and back-projection (with optional radial distortion cam[7])
# ---------------------------------------------------------------------------


def cam_k1(cam):
    arr = cam["cam"] if isinstance(cam, dict) else cam
    return float(arr[7]) if len(arr) > 7 else 0.0


def undistort_xy(cam, u, v, size):
    """Invert 1-parameter radial distortion: distorted pixel (u, v) -> normalized pinhole (xn, yn)."""
    f = float(cam[6])
    k1 = float(cam[7]) if len(cam) > 7 else 0.0
    xd = (u - size[0] / 2) / f
    yd = (v - size[1] / 2) / f
    if k1 == 0.0:
        return xd, yd
    rd = np.hypot(xd, yd)
    # For barrel distortion (k1 < 0), g(r) peaks at r_peak = sqrt(-1 / (3 * k1)) with g_max = 2/3 * r_peak.
    if k1 < 0.0:
        r_peak = float(np.sqrt(-1.0 / (3.0 * k1)))
        ru_cap = 0.96 * r_peak
        rd_cap = 0.96 * (2.0 / 3.0) * r_peak
    else:
        ru_cap = 1e6
        rd_cap = 1e6
    if np.ndim(rd) == 0:
        if rd < 1e-12:
            return float(xd), float(yd)
        rd_e = min(float(rd), rd_cap)
        ru = min(rd_e, ru_cap)
        for _ in range(8):
            ru2 = ru * ru
            denom = max(1e-4, 1.0 + 3.0 * k1 * ru2)
            ru = float(np.clip(ru - (ru * (1.0 + k1 * ru2) - rd_e) / denom, 0.0, ru_cap))
        scale = ru / rd
        return float(xd * scale), float(yd * scale)
    rd_e = np.minimum(rd.astype(np.float64), rd_cap)
    ru = np.minimum(rd_e, ru_cap)
    for _ in range(8):
        ru2 = ru * ru
        denom = np.maximum(1e-4, 1.0 + 3.0 * k1 * ru2)
        ru = np.clip(ru - (ru * (1.0 + k1 * ru2) - rd_e) / denom, 0.0, ru_cap)
    safe_rd = np.where(rd > 1e-12, rd, 1.0)
    scale = np.where(rd > 1e-12, ru / safe_rd, 1.0)
    return xd * scale, yd * scale


def project(cam, X, size):
    p, f = np.asarray(cam[:6], float), float(cam[6])
    k1 = float(cam[7]) if len(cam) > 7 else 0.0
    X = np.asarray(X, float)
    q = ((X if X.ndim > 1 else X[None]) - p[3:]) @ cv2.Rodrigues(p[:3])[0].T
    z = q[:, 2]
    xn = q[:, 0] / z
    yn = q[:, 1] / z
    if k1 != 0.0:
        s = 1.0 + k1 * np.minimum(xn * xn + yn * yn, 2.2)
        xn = xn * s
        yn = yn * s
    out = np.empty((len(q), 2))
    out[:, 0] = size[0] / 2 + f * xn
    out[:, 1] = size[1] / 2 + f * yn
    return out, z


def back(cam, uv, axis, at, size):
    p = np.asarray(cam[:6], float)
    R = cv2.Rodrigues(p[:3])[0]
    xn, yn = undistort_xy(cam, float(uv[0]), float(uv[1]), size)
    d = np.array([xn, yn, 1.0]) @ R
    return p[3:] + d * (at - p[3 + axis]) / d[axis]


def wall_camera(cam, part):
    """Use the window's axes for both reading and reprojecting a slanted wall.

    A plain turn can also be a correction *after* measurement (e.g. 6876).
    Only an explicitly surveyed wall uses its transform to read the photo.
    """
    if not part.get("measure_turn"):
        return cam
    if part["type"] != "window" or part.get("auto") or "turn" not in part:
        raise ValueError("measure_turn needs a window with an explicit turn")
    x, y, angle = part["turn"]
    turn = cv2.Rodrigues(np.array([0., 0., np.radians(angle)]))[0]
    local = np.array(cam, float)
    local[:3] = cv2.Rodrigues(cv2.Rodrigues(local[:3])[0] @ turn)[0].ravel()
    local[3:6] = (local[3:6] - [x, y, 0]) @ turn
    return local


# ---------------------------------------------------------------------------
# 2. Street-corridor ground prior and marks+edges camera solver
# ---------------------------------------------------------------------------


def street_ground_z(d, facts, survey):
    """Estimate ground elevation in the street corridor (x < front wall) from class-2 lidar."""
    g_survey = float(np.median([v for v in survey["ground"].values() if v is not None]))
    pts_path = Path(d) / "points.npy"
    if not pts_path.exists():
        return g_survey
    P = np.load(pts_path)
    G = P[P[:, 3] == 2]
    if len(G) < 20:
        return g_survey
    fp = np.vstack([np.array(r, float) for r in facts["footprint"]])
    x_front = float(fp[:, 0].min())
    y_lo, y_hi = float(fp[:, 1].min()) - 25.0, float(fp[:, 1].max()) + 25.0
    corridor = G[(G[:, 0] >= x_front - 50.0) & (G[:, 0] <= x_front - 10.0) & (G[:, 1] >= y_lo) & (G[:, 1] <= y_hi)]
    if len(corridor) >= 25:
        return float(np.median(corridor[:, 2]))
    corridor2 = G[(G[:, 0] >= -60.0) & (G[:, 0] <= -20.0)]
    if len(corridor2) >= 20:
        return float(np.median(corridor2[:, 2]))
    return g_survey


def camera(marks, edges, focal, size, ground, turns=range(0, 360, 30), far=(50, 110), effort=200, use_k1=None):
    """Fit camera pose (and optional regularized k1) from 2D-3D marks and vertical wall edges."""
    if use_k1 is None:
        use_k1 = _ACTIVE_CONFIG.radial_k1
    M = np.array(marks, float)
    uv, X = M[:, :2], M[:, 2:5]
    mid = X.mean(0)
    f0 = focal or size[0] * 0.75
    solve_k1 = bool(use_k1 and (2 * len(marks) + len(edges)) >= 10)

    def to_cam(p):
        if solve_k1:
            return np.r_[p[:6], f0 * np.exp(p[6]), p[7]]
        return np.r_[p[:6], f0 * np.exp(p[6])]

    def res(p, clean=False):
        c = to_cam(p)
        q, z = project(c, X, size)
        r = q - uv
        if clean:
            return np.hypot(*r.T)
        r = list(r.ravel() / 3)
        for u1, v1, u2, v2, x, y in edges:
            a, b = np.array([u1, v1], float), np.array([u2, v2], float)
            n = np.array([b[1] - a[1], a[0] - b[0]]) / (np.hypot(*(b - a)) + 1e-12)
            qe, _ = project(c, [(x, y, mid[2]), (x, y, mid[2] / 2 + ground / 2)], size)
            r += list((qe - a) @ n / 3)
        penalties = [
            100 * np.minimum(z - 3, 0),
            p[6] / (0.02 if focal else 0.25),
            max(0.0, ground - 1.5 - p[5]) * 5.0,
            max(0.0, p[5] - ground - 25.0),
        ]
        if solve_k1:
            penalties.append(p[7] / 0.09)
            penalties.append(max(0.0, K1_BOUNDS[0] - p[7]) * 50.0)
            penalties.append(max(0.0, p[7] - K1_BOUNDS[1]) * 50.0)
        return np.r_[r, *penalties]

    starts = []
    for az in np.radians(np.array(turns, float)):
        for dist in far:
            C = mid + [dist * np.cos(az), dist * np.sin(az), 0]
            C[2] = ground + 5.5
            z_dir = mid - C
            z_dir /= np.linalg.norm(z_dir)
            x_dir = np.cross(z_dir, [0, 0, 1])
            x_dir /= np.linalg.norm(x_dir)
            starts.append(np.r_[cv2.Rodrigues(np.array([x_dir, np.cross(z_dir, x_dir), z_dir]))[0][:, 0], C, 0.0])

    # Run pinhole multi-start first (coarse screen + top-3 distinct basins when multi-starting).
    want_k1 = solve_k1
    solve_k1 = False
    best_pin = None
    if effort > 40 and len(starts) > 4:
        coarse = [least_squares(res, x0, loss="soft_l1", f_scale=2, x_scale="jac", max_nfev=30) for x0 in starts]
        coarse.sort(key=lambda s: s.cost)
        picked = []
        for sc in coarse:
            if not picked or all(np.linalg.norm(sc.x[3:6] - pk.x[3:6]) > 3.0 for pk in picked):
                picked.append(sc)
                if len(picked) == 3:
                    break
        for pk in picked:
            s = least_squares(res, pk.x, loss="soft_l1", f_scale=2, x_scale="jac", max_nfev=effort)
            if best_pin is None or s.cost < best_pin.cost:
                best_pin = s
    else:
        for x0 in starts:
            s = least_squares(res, x0, loss="soft_l1", f_scale=2, x_scale="jac", max_nfev=effort)
            if best_pin is None or s.cost < best_pin.cost:
                best_pin = s

    solve_k1 = want_k1
    if solve_k1:
        s_k1 = least_squares(res, np.r_[best_pin.x, 0.0], loss="soft_l1", f_scale=2, x_scale="jac", max_nfev=effort)
        if s_k1.cost < best_pin.cost * 0.96:
            best = s_k1
        else:
            solve_k1 = False
            best = best_pin
    else:
        best = best_pin

    cam = to_cam(best.x)
    if solve_k1:
        cam[7] = float(np.clip(cam[7], K1_BOUNDS[0], K1_BOUNDS[1]))
    return cam, res(best.x, True), float(best.cost)


def rename(spec, ph, focal, size, ground):
    """A corner given the wrong wing's name is the usual mistake. Try the others of its kind; keep a much better fit only."""
    C = spec["corners"]

    def like(n):
        k = n.split(".")[-1]
        same = [
            c
            for c in C
            if (c.split(".")[1][0] == "r") == (k[0] == "r")
            and (k[0] == "r" or c.split(".")[1][1] == k[1])
            and c[0] != "c"
        ]
        if n in C:
            same.sort(key=lambda c: np.hypot(C[c][0] - C[n][0], C[c][1] - C[n][1]))
        else:
            same.sort(key=lambda c: C[c][0])
        return same[:5]

    given = sorted({m[2] for m in ph["marks"] if len(m) == 3} | {e[4] for e in ph.get("edges", []) if len(e) == 5})
    wing = lambda n: n[0].isupper()  # noqa: E731

    def place(names):
        try:
            M = [m if len(m) == 5 else [*m[:2], *spot(spec, names[m[2]])] for m in ph["marks"]]
            return M, [e if len(e) == 6 else [*e[:4], *spot(spec, names[e[4]], True)[:2]] for e in ph.get("edges", [])]
        except SystemExit:
            return None

    tries = []
    sets = [like(n) for n in given]
    while np.prod([len(s) for s in sets]) > 130:
        max(sets, key=len).pop()
    for combo in itertools.product(*sets):
        names = dict(zip(given, combo))
        if len(set(combo)) < len(combo) or any(wing(n) and not wing(c) for n, c in names.items()):
            continue
        if (at := place(names)) is None:
            continue
        _, _, cost = camera(*at, focal, size, ground, (150, 180, 210), (60,), 40, use_k1=False)
        tries.append((cost + 1.5 * sum(a != b for a, b in names.items()), names))
    tries.sort(key=lambda t: t[0])
    return tries[0][1] if tries else {n: n for n in given}


# ---------------------------------------------------------------------------
# 3. Coarse 3D building shell and edge-aligned camera refinement
# ---------------------------------------------------------------------------


def _build_coarse_shell(d, spec, facts):
    """Build a coarse 3D shell (masses, structural blocks, copings) and extract sharp edges (> 22 deg)."""
    import build as build_mod

    parts = expand(spec, facts, boxes=None)
    P_pts = np.load(Path(d) / "points.npy")
    G = P_pts[P_pts[:, 3] == 2]
    floor = float(np.percentile(G[:, 2], 5)) - 2.0 if len(G) else -4.0
    g_med = float(np.median(G[:, 2])) if len(G) else 0.0

    shell_parts, sharp_segs = [], []

    def add_manifold(name, mat, src, m, weight):
        if m is None or m.is_empty():
            return
        mesh = m.to_mesh()
        V = np.asarray(mesh.vert_properties[:, :3], dtype=np.float64)
        F = np.asarray(mesh.tri_verts, dtype=np.int32)
        if not len(F):
            return
        shell_parts.append((name, mat, src, V, F))
        T = V[F]
        N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
        norms = np.linalg.norm(N, axis=1, keepdims=True)
        N = np.where(norms > 1e-9, N / np.maximum(norms, 1e-12), 0.0)
        E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
        tri_id = np.tile(np.arange(len(F)), 3)
        E_sorted = np.sort(E, axis=1)
        order = np.lexsort((E_sorted[:, 1], E_sorted[:, 0]))
        E_ord, tri_ord = E_sorted[order], tri_id[order]
        same_next = np.zeros(len(E_ord), dtype=bool)
        if len(E_ord) > 1:
            same_next[:-1] = (E_ord[:-1, 0] == E_ord[1:, 0]) & (E_ord[:-1, 1] == E_ord[1:, 1])
        i, n_e = 0, len(E_ord)
        while i < n_e:
            if same_next[i]:
                t1, t2 = tri_ord[i], tri_ord[i + 1]
                j = i + 2
                while j < n_e and E_ord[j, 0] == E_ord[i, 0] and E_ord[j, 1] == E_ord[i, 1]:
                    j += 1
                keep = float(np.dot(N[t1], N[t2])) < 0.927
                i = j
            else:
                keep = True
                i += 1
            if keep:
                va, vb = V[E_ord[i - 1, 0]], V[E_ord[i - 1, 1]]
                if float(np.linalg.norm(vb - va)) >= 1.8 and max(va[2], vb[2]) > g_med + 2.0:
                    sharp_segs.append((va, vb, weight, name))

    for p in parts:
        ptype = p.get("type")
        src = p.get("from", "guess")
        base_w = 1.0 if src == "laser" else (0.7 if src == "photo" else 0.4)
        try:
            if ptype == "mass":
                P_pl = build_mod.planes(p["top"])
                hi = max(80.0, 2.0 * max(c for *_, c in P_pl))
                base, a, roof = p.get("base"), p["area"], p.get("roof")
                t = p.get("thick", 0.5) if roof else 0.0
                wall_m = build_mod.under(build_mod.slab(a, floor + 0.5 if base is None else base, hi), P_pl, t - 0.02 if t else 0.0)
                add_manifold(p["name"], p.get("material", "wall"), src, wall_m, base_w)
                if roof:
                    body = build_mod.slab(build_mod.grow(a, p.get("overhang", 0)), -20, hi)
                    add_manifold(p["name"] + " roof", roof, src, build_mod.under(body, P_pl) - build_mod.under(body, P_pl, t), base_w * 1.15)
            elif ptype == "block":
                z0, z1 = p["z"]
                z_lo = floor + 0.5 if z0 == "ground" else float(z0)
                z_hi = float(z1)
                if z_hi - z_lo < 0.3:
                    continue
                area = p["area"]
                g = Polygon([(area[0], area[2]), (area[1], area[2]), (area[1], area[3]), (area[0], area[3])]) if np.ndim(area[0]) == 0 else Polygon(area)
                if g.area < 1.5 and z_hi < g_med + 10.0:
                    continue
                m = build_mod.slab(area, z_lo, z_hi)
                if "top" in p:
                    m = build_mod.under(m, build_mod.planes(p["top"]))
                add_manifold(p["name"], p.get("material", "wall"), src, m, base_w * 0.7)
            elif ptype == "coping":
                P_pl = build_mod.planes(p["top"])
                m = build_mod.slab(p["area"], -20, 90)
                add_manifold(p["name"], p.get("material", "trim"), src, build_mod.under(m, P_pl) - build_mod.under(m, P_pl, p.get("thick", 0.6)), base_w * 0.8)
        except Exception:
            continue
    return shell_parts, sharp_segs


def _photo_edge_pyramids(im):
    gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    scales = {}
    for sig in (1.6, 2.5, 3.8):
        bl = cv2.GaussianBlur(gray, (0, 0), sig)
        gx = cv2.Sobel(bl, cv2.CV_32F, 1, 0)
        gy = cv2.Sobel(bl, cv2.CV_32F, 0, 1)
        scales[sig] = (gx, gy, np.hypot(gx, gy), bl)
    return gray, scales


def _sample_visible_edges(shell_parts, sharp_segs, cam, size, ground_z):
    import render

    W, H = size
    cam_dict = {"cam": cam.tolist() if hasattr(cam, "tolist") else list(cam), "size": list(size)}
    Z_buf, owner, _, _ = render._distorted_draw(shell_parts, cam_dict, size)
    fg = owner >= 0
    ys, _ = np.nonzero(fg)
    if len(ys) < 50:
        return None, None
    y_top, y_bot = float(ys.min()), float(ys.max())
    y_span = max(1.0, y_bot - y_top)

    pts_3d, tang_3d, weights, is_sil = [], [], [], []
    for A, B, seg_w, _ in sharp_segs:
        uv_ab, z_ab = project(cam, np.vstack([A, B]), size)
        if z_ab.min() < 2.0:
            continue
        pix_len = float(np.hypot(*(uv_ab[1] - uv_ab[0])))
        if pix_len < 22.0:
            continue
        ts = np.linspace(0.08, 0.92, int(np.clip(pix_len / 16.0, 3, 18)))
        P_s = A[None] * (1.0 - ts[:, None]) + B[None] * ts[:, None]
        uv_s, z_s = project(cam, P_s, size)
        T = (B - A) / (np.linalg.norm(B - A) + 1e-12)
        d_uv = uv_ab[1] - uv_ab[0]
        d_len = np.hypot(*d_uv) + 1e-12
        n_2d = np.array([d_uv[1] / d_len, -d_uv[0] / d_len])
        for p3, uv_i, zi in zip(P_s, uv_s, z_s):
            u_i, v_i = float(uv_i[0]), float(uv_i[1])
            if not (22.0 < u_i < W - 22.0 and 22.0 < v_i < H - 22.0):
                continue
            ix, iy = int(round(u_i)), int(round(v_i))
            patch = Z_buf[max(0, iy - 2) : min(H, iy + 3), max(0, ix - 2) : min(W, ix + 3)]
            fin = patch[np.isfinite(patch)]
            if not len(fin) or zi > float(fin.min()) + 1.2:
                continue
            qp = np.clip(np.round([u_i + 7.0 * n_2d[0], v_i + 7.0 * n_2d[1]]).astype(int), [0, 0], [W - 1, H - 1])
            qm = np.clip(np.round([u_i - 7.0 * n_2d[0], v_i - 7.0 * n_2d[1]]).astype(int), [0, 0], [W - 1, H - 1])
            sil = bool(fg[qp[1], qp[0]]) != bool(fg[qm[1], qm[0]])
            v_frac = (v_i - y_top) / y_span
            if v_frac > 0.72 and p3[2] < ground_z + 6.0:
                continue
            w = seg_w * (2.0 if sil and v_frac < 0.65 else 1.3 if sil else 0.5 if v_frac > 0.65 else 1.0)
            pts_3d.append(p3)
            tang_3d.append(T)
            weights.append(w)
            is_sil.append(sil)
    if not pts_3d:
        return None, (Z_buf, fg)
    return (np.array(pts_3d, float), np.array(tang_3d, float), np.array(weights, float), np.array(is_sil, bool)), (Z_buf, fg)


def _shell_outline_score(shell_parts, G_fine, size, cam):
    import gate as gate_mod
    import render

    cam_dict = {"cam": cam.tolist() if hasattr(cam, "tolist") else list(cam), "size": list(size)}
    _, owner, _, _ = render._distorted_draw(shell_parts, cam_dict, size)
    m = cv2.morphologyEx((owner >= 0).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9)))
    C, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not C:
        return 0.0
    c = max(C, key=len)[:, 0].astype(float)
    if len(c) < 40:
        return 0.0
    t = np.roll(c, -9, 0) - np.roll(c, 9, 0)
    n = np.c_[t[:, 1], -t[:, 0]] / (np.hypot(*t.T)[:, None] + 1e-9)
    y0, y1 = c[:, 1].min(), c[:, 1].max()
    inside = (c[:, 0] > 20) & (c[:, 0] < size[0] - 20) & (c[:, 1] > 20) & (c[:, 1] < y0 + 0.6 * (y1 - y0))
    c, n = c[inside][::5], n[inside][::5]
    if len(c) <= 20:
        return 0.0
    k = max(size) / 1600.0
    return float(gate_mod.rank(G_fine, c, n, round(10 * k), [o * k for o in (-100, -75, -50, -28, 28, 50, 75, 100)]).mean())


def _wireframe_edge_rank(pts_3d, tang_3d, weights, G_fine, size, cam):
    import gate as gate_mod

    uv0, z0 = project(cam, pts_3d, size)
    uv1, _ = project(cam, pts_3d + 0.5 * tang_3d, size)
    d = uv1 - uv0
    dl = np.hypot(d[:, 0], d[:, 1]) + 1e-9
    n = np.c_[d[:, 1] / dl, -d[:, 0] / dl]
    W, H = size
    ok = (z0 > 2.0) & (uv0[:, 0] > 18) & (uv0[:, 0] < W - 18) & (uv0[:, 1] > 18) & (uv0[:, 1] < H - 18)
    if ok.sum() < 15:
        return 0.0
    k = max(size) / 1600.0
    r = gate_mod.rank(G_fine, uv0[ok], n[ok], round(5 * k), [o * k for o in (-48, -32, -20, -12, 12, 20, 32, 48)])
    return float(np.average(r, weights=weights[ok]))


def refine_camera_edges(cam0, marks, edges, focal, size, ground, im, shell_parts, sharp_segs, use_k1=True):
    """Coarse-to-fine 3D wireframe edge alignment at full photo resolution with non-regression gate."""
    if not shell_parts or not sharp_segs:
        return cam0, {"refined": False, "reason": "no_shell"}

    W, H = size
    k_scale = max(size) / 1600.0
    _, scales = _photo_edge_pyramids(im)
    G_fine = (scales[1.6][0], scales[1.6][1])
    M = np.array(marks, float)
    uv_m, X_m = M[:, :2], M[:, 2:5]
    mid = X_m.mean(0)

    def mark_med(c):
        q, _ = project(c, X_m, size)
        return float(np.median(np.hypot(*(q - uv_m).T)))

    outline0 = _shell_outline_score(shell_parts, G_fine, size, cam0)
    sampled, _ = _sample_visible_edges(shell_parts, sharp_segs, cam0, size, ground)
    if sampled is None or len(sampled[0]) < 25:
        return cam0, {"refined": False, "reason": "too_few_visible_edges", "outline_before": round(outline0, 3)}

    pts_init, tang_init, weights_init, _ = sampled
    pts_3d, tang_3d, weights = pts_init, tang_init, weights_init
    wire0 = _wireframe_edge_rank(pts_init, tang_init, weights_init, G_fine, size, cam0)
    med0 = mark_med(cam0)
    f_init = float(cam0[6])
    k1_init = float(cam0[7]) if len(cam0) > 7 else 0.0
    cam_cur = np.r_[cam0[:7], k1_init] if use_k1 else np.array(cam0[:7], float)
    R0, C0 = cv2.Rodrigues(cam0[:3])[0], np.array(cam0[3:6], float)

    tight_init = (med0 <= 9.0 * k_scale) and (outline0 >= 0.62)
    if tight_init:
        schedule = [
            (2.5, round(12 * k_scale), 10.0 * k_scale, 1.0, 5.5 * k_scale),
            (1.6, round(7 * k_scale), 6.0 * k_scale, 0.5, 5.5 * k_scale),
        ]
        max_med_cand = min(13.0 * k_scale, med0 + 4.5 * k_scale)
        max_rot_deg = 2.5
    else:
        schedule = [
            (3.8, round(34 * k_scale), 28.0 * k_scale, 2.0, 14.0 * k_scale),
            (2.5, round(22 * k_scale), 18.0 * k_scale, 1.5, 13.0 * k_scale),
            (1.6, round(12 * k_scale), 10.0 * k_scale, 1.0, 11.0 * k_scale),
            (1.6, round(6 * k_scale), 6.0 * k_scale, 0.5, 11.0 * k_scale),
        ]
        max_med_cand = max(25.0 * k_scale, min(30.0 * k_scale, med0 + 10.0 * k_scale))
        if med0 <= 14.5 * k_scale and outline0 >= 0.64:
            max_med_cand = 19.2 * k_scale
        max_rot_deg = 6.5

    def combined_obj(out_s, wire_s, med_s):
        return 0.70 * out_s + 0.30 * wire_s - 0.004 * max(0.0, (med_s - med0) / k_scale)

    best_cam = cam0.copy()
    init_obj = combined_obj(outline0, wire0, med0)
    best_obj, best_outline, best_wire = init_obj, outline0, wire0
    matched_count, edge_med_px = 0, None

    for it, (sig, rad, sig_p, step, mark_sig) in enumerate(schedule):
        if (not tight_init) and it == 1:
            refreshed, _ = _sample_visible_edges(shell_parts, sharp_segs, cam_cur, size, ground)
            if refreshed is not None and len(refreshed[0]) >= 25:
                pts_3d, tang_3d, weights, _ = refreshed

        gx, gy, mag, bl = scales[sig]
        uv0, z0 = project(cam_cur, pts_3d, size)
        uv1, _ = project(cam_cur, pts_3d + 0.5 * tang_3d, size)
        d = uv1 - uv0
        t_vec = d / (np.hypot(d[:, 0], d[:, 1]) + 1e-9)[:, None]
        n_vec = np.c_[t_vec[:, 1], -t_vec[:, 0]]
        offsets = np.arange(-rad, rad + 1e-6, step, dtype=np.float32)
        prior_w = np.exp(-0.5 * (offsets / sig_p) ** 2)
        tang_offs = (-5.0 * k_scale, 0.0, 5.0 * k_scale)
        step_d = 4.5 * k_scale
        n_pts, n_off = len(pts_3d), len(offsets)

        base_q = uv0[:, None, :] + offsets[None, :, None] * n_vec[:, None, :]
        signed_acc = np.zeros((n_pts, n_off), dtype=np.float32)
        align_acc = np.zeros((n_pts, n_off), dtype=np.float32)
        for to in tang_offs:
            qt = base_q + to * t_vec[:, None, :]
            qx, qy = qt[:, :, 0].astype(np.float32), qt[:, :, 1].astype(np.float32)
            gxs = cv2.remap(gx, qx, qy, cv2.INTER_LINEAR, borderValue=0)
            gys = cv2.remap(gy, qx, qy, cv2.INTER_LINEAR, borderValue=0)
            ms = cv2.remap(mag, qx, qy, cv2.INTER_LINEAR, borderValue=0)
            proj_g = gxs * n_vec[:, None, 0] + gys * n_vec[:, None, 1]
            signed_acc += proj_g
            align_acc += np.abs(proj_g) / (ms + 1e-4)
        mean_align = align_acc / len(tang_offs)
        abs_g = np.abs(signed_acc / len(tang_offs))

        qp = base_q + step_d * n_vec[:, None, :]
        qm = base_q - step_d * n_vec[:, None, :]
        val_p = cv2.remap(bl, qp[:, :, 0].astype(np.float32), qp[:, :, 1].astype(np.float32), cv2.INTER_LINEAR, borderValue=0)
        val_m = cv2.remap(bl, qm[:, :, 0].astype(np.float32), qm[:, :, 1].astype(np.float32), cv2.INTER_LINEAR, borderValue=0)
        step_contrast = np.abs(val_p - val_m)

        raw_score = abs_g * np.clip((mean_align - 0.50) / 0.35, 0.0, 1.0) * np.clip(step_contrast / 12.0, 0.25, 1.5)
        best_idx = np.argmax(raw_score * prior_w[None, :], axis=1)
        rows = np.arange(n_pts)
        best_val = raw_score[rows, best_idx]
        med_val = np.median(raw_score, axis=1)
        best_align = mean_align[rows, best_idx]
        best_step = step_contrast[rows, best_idx]

        sub_off = offsets[best_idx].astype(np.float64).copy()
        idx_int = np.flatnonzero((best_idx > 0) & (best_idx < n_off - 1))
        if len(idx_int):
            ym = raw_score[idx_int, best_idx[idx_int] - 1]
            y0 = raw_score[idx_int, best_idx[idx_int]]
            yp = raw_score[idx_int, best_idx[idx_int] + 1]
            denom = ym - 2.0 * y0 + yp
            delta = np.where(denom < -1e-6, 0.5 * (ym - yp) / np.where(denom < -1e-6, denom, -1.0), 0.0)
            sub_off[idx_int] += np.clip(delta, -0.5, 0.5) * step

        keep = (
            (z0 > 2.0)
            & (uv0[:, 0] > rad + 8)
            & (uv0[:, 0] < W - rad - 8)
            & (uv0[:, 1] > rad + 8)
            & (uv0[:, 1] < H - rad - 8)
            & (best_val > 18.0)
            & (best_val > 1.6 * med_val + 8.0)
            & (best_align > 0.65)
            & (best_step > 7.0)
        )
        if keep.sum() < 20:
            continue

        P_k = pts_3d[keep]
        target_k = uv0[keep] + sub_off[keep, None] * n_vec[keep]
        n_k = n_vec[keep]
        w_eff = weights[keep] * np.clip(best_val[keep] / (np.median(best_val[keep]) + 1e-6), 0.5, 1.8)
        w_eff /= np.sqrt(max(1.0, float(keep.sum()) / 12.0))
        f_base = float(cam_cur[6])
        k1_base = float(cam_cur[7]) if use_k1 else 0.0
        edge_px_scale = 2.5 * k_scale

        def unpack(p):
            return np.r_[p[:6], f_base * np.exp(p[6]), p[7]] if use_k1 else np.r_[p[:6], f_base * np.exp(p[6])]

        def res_ref(p):
            c = unpack(p)
            q_e, z_e = project(c, P_k, size)
            r_edge = (np.einsum("ij,ij->i", q_e - target_k, n_k) / edge_px_scale) * w_eff
            q_m, z_m = project(c, X_m, size)
            r_marks = ((q_m - uv_m) / mark_sig).ravel()
            r_ve = []
            for u1, v1, u2, v2, x, y in edges:
                a, b = np.array([u1, v1], float), np.array([u2, v2], float)
                nv = np.array([b[1] - a[1], a[0] - b[0]]) / (np.hypot(*(b - a)) + 1e-12)
                qe, _ = project(c, [(x, y, mid[2]), (x, y, mid[2] / 2 + ground / 2)], size)
                r_ve += list((qe - a) @ nv / mark_sig)
            R_c = cv2.Rodrigues(c[:3])[0]
            rot_deg = np.degrees(np.arccos(np.clip((np.trace(R_c.T @ R0) - 1.0) / 2.0, -1.0, 1.0)))
            dc = c[3:6] - C0
            view_dir = (mid - C0) / (np.linalg.norm(mid - C0) + 1e-9)
            d_along = float(np.dot(dc, view_dir))
            d_lat = float(np.linalg.norm(dc - d_along * view_dir))
            penalties = [
                100.0 * np.minimum(z_e - 3.0, 0.0),
                100.0 * np.minimum(z_m - 3.0, 0.0),
                np.log(c[6] / f_init) / (0.04 if focal else 0.25),
                max(0.0, ground - 1.5 - c[5]) * 5.0,
                max(0.0, c[5] - ground - 25.0),
                max(0.0, rot_deg - 4.5) * 3.0,
                max(0.0, d_lat - 5.0) * 2.0,
                max(0.0, abs(d_along) - 14.0) * 1.5,
                max(0.0, abs(dc[2]) - 4.5) * 2.5,
            ]
            if use_k1:
                penalties.append(c[7] / 0.09)
                penalties.append(max(0.0, K1_BOUNDS[0] - c[7]) * 50.0)
                penalties.append(max(0.0, c[7] - K1_BOUNDS[1]) * 50.0)
            return np.r_[r_edge, r_marks, r_ve, *penalties]

        x0 = np.r_[cam_cur[:6], 0.0, k1_base] if use_k1 else np.r_[cam_cur[:6], 0.0]
        try:
            sol = least_squares(res_ref, x0, loss="soft_l1", f_scale=2.0, x_scale="jac", max_nfev=60)
            cam_cand = unpack(sol.x)
            if use_k1:
                cam_cand[7] = float(np.clip(cam_cand[7], K1_BOUNDS[0], K1_BOUNDS[1]))
        except Exception:
            continue

        if not np.isfinite(cam_cand).all() or not (0.45 * W <= cam_cand[6] <= 3.0 * W):
            continue
        R_c = cv2.Rodrigues(cam_cand[:3])[0]
        rot_deg = float(np.degrees(np.arccos(np.clip((np.trace(R_c.T @ R0) - 1.0) / 2.0, -1.0, 1.0))))
        med_cand = mark_med(cam_cand)
        if rot_deg > max_rot_deg or med_cand > max_med_cand:
            continue

        cam_cur = cam_cand
        out_c = _shell_outline_score(shell_parts, G_fine, size, cam_cur)
        wire_c = _wireframe_edge_rank(pts_init, tang_init, weights_init, G_fine, size, cam_cur)
        obj_c = combined_obj(out_c, wire_c, med_cand)
        if obj_c > best_obj:
            best_obj, best_cam, best_outline, best_wire = obj_c, cam_cur.copy(), out_c, wire_c
            matched_count = int(keep.sum())
            q_chk, _ = project(cam_cur, P_k, size)
            edge_med_px = float(np.median(np.abs(np.einsum("ij,ij->i", q_chk - target_k, n_k))))

    margin = 0.015 if tight_init else 0.010
    if not ((best_obj > init_obj + margin) and (best_outline >= outline0 + (0.01 if tight_init else 0.0))):
        return cam0, {
            "refined": False,
            "reason": "no_strict_improvement",
            "outline_before": round(outline0, 3),
            "outline_after": round(best_outline, 3),
            "wire_before": round(wire0, 3),
            "wire_after": round(best_wire, 3),
        }
    return best_cam, {
        "refined": True,
        "outline_before": round(outline0, 3),
        "outline_after": round(best_outline, 3),
        "wire_before": round(wire0, 3),
        "wire_after": round(best_wire, 3),
        "matched_edges": matched_count,
        "edge_median_px": round(edge_med_px, 2) if edge_med_px is not None else None,
        "mark_median_before": round(med0, 2),
        "mark_median_after": round(mark_med(best_cam), 2),
    }


# ---------------------------------------------------------------------------
# 4. Vectorized local 3D wall-coordinate opening-box snapping
# ---------------------------------------------------------------------------


def _wall_corners_uv(p, b, cam, size):
    fx, run = WALL[p["wall"]]
    X = np.zeros((4, 3), float)
    X[:, fx] = p["at"]
    X[:, run] = [b[0], b[1], b[1], b[0]]
    X[:, 2] = [b[3], b[3], b[2], b[2]]
    return project(cam, X, size)


def _eval_side_profile(G_fine, mag_fine, a0, b0, a1, b1, deltas, size):
    """Vectorized oriented edge-quality profile across all candidate side offsets."""
    import gate as gate_mod

    W, H = size
    k_scale = max(size) / 1600.0
    gx, gy = G_fine
    deltas = np.asarray(deltas, float)
    n_d = len(deltas)
    t_in = np.linspace(0.10, 0.90, 15, dtype=np.float64)
    t_out = np.concatenate([np.linspace(-0.35, -0.12, 5), np.linspace(1.12, 1.35, 5)]).astype(np.float64)
    n_in, n_out = len(t_in), len(t_out)

    ranks = np.zeros(n_d, float)
    grads = np.zeros(n_d, float)
    aligns = np.zeros(n_d, float)
    polarities = np.zeros(n_d, float)
    out_ratios = np.zeros(n_d, float)
    valid = np.zeros(n_d, bool)

    pa = a0[None, :] + deltas[:, None] * (a1 - a0)[None, :]
    pb = b0[None, :] + deltas[:, None] * (b1 - b0)[None, :]
    seg = pb - pa
    L = np.hypot(seg[:, 0], seg[:, 1])
    pts_in_all = pa[:, None, :] * (1.0 - t_in[None, :, None]) + pb[:, None, :] * t_in[None, :, None]
    v_idx = np.flatnonzero(
        (L >= 8.0)
        & (pts_in_all[:, :, 0] >= 6.0).all(axis=1)
        & (pts_in_all[:, :, 0] <= W - 6.0).all(axis=1)
        & (pts_in_all[:, :, 1] >= 6.0).all(axis=1)
        & (pts_in_all[:, :, 1] <= H - 6.0).all(axis=1)
    )
    if not len(v_idx):
        return dict(rank=ranks, grad=grads, align=aligns, polarity=polarities, out_ratio=out_ratios, valid=valid)

    nv = np.stack([seg[v_idx, 1] / L[v_idx], -seg[v_idx, 0] / L[v_idx]], axis=1)
    nv_in = np.repeat(nv, n_in, axis=0)
    pts_in = pts_in_all[v_idx].reshape(-1, 2)
    qx, qy = pts_in[:, 0].astype(np.float32), pts_in[:, 1].astype(np.float32)
    gxs = cv2.remap(gx, qx, qy, cv2.INTER_LINEAR, borderValue=0).ravel().reshape(-1, n_in)
    gys = cv2.remap(gy, qx, qy, cv2.INTER_LINEAR, borderValue=0).ravel().reshape(-1, n_in)
    ms = cv2.remap(mag_fine, qx, qy, cv2.INTER_LINEAR, borderValue=0).ravel().reshape(-1, n_in)
    proj = gxs * nv[:, None, 0] + gys * nv[:, None, 1]
    abs_p = np.abs(proj)
    mean_g = np.mean(abs_p, axis=1)
    coh = np.mean((abs_p / (ms + 1e-4) > 0.62) & (abs_p > 10.0), axis=1)
    strong = abs_p > 10.0
    strong_cnt = strong.sum(axis=1)
    pol = np.where(strong_cnt >= 5, np.abs(np.sum(np.where(strong, np.sign(proj), 0.0), axis=1)) / np.maximum(strong_cnt, 1), 0.0)

    pts_out = pa[v_idx, None, :] * (1.0 - t_out[None, :, None]) + pb[v_idx, None, :] * t_out[None, :, None]
    in_b = (pts_out[:, :, 0] > 4.0) & (pts_out[:, :, 0] < W - 4.0) & (pts_out[:, :, 1] > 4.0) & (pts_out[:, :, 1] < H - 4.0)
    ox, oy = pts_out[:, :, 0].ravel().astype(np.float32), pts_out[:, :, 1].ravel().astype(np.float32)
    oproj = (
        cv2.remap(gx, ox, oy, cv2.INTER_LINEAR, borderValue=0).ravel().reshape(-1, n_out) * nv[:, None, 0]
        + cv2.remap(gy, ox, oy, cv2.INTER_LINEAR, borderValue=0).ravel().reshape(-1, n_out) * nv[:, None, 1]
    )
    dom_sign = np.where(np.sum(proj, axis=1) < 0.0, -1.0, 1.0)
    in_b_cnt = in_b.sum(axis=1)
    out_r = np.where(
        in_b_cnt >= 4,
        np.sum(np.where(in_b, np.maximum(0.0, oproj * dom_sign[:, None]), 0.0), axis=1) / (np.maximum(in_b_cnt, 1) * (mean_g + 1e-4)),
        0.0,
    )

    off_list = [o * k_scale for o in range(-54, 55, 6) if abs(o) > 10]
    rk = gate_mod.rank(G_fine, pts_in, nv_in, reach=max(1, round(2 * k_scale)), off=off_list).reshape(-1, n_in).mean(axis=1)
    ranks[v_idx], grads[v_idx], aligns[v_idx], polarities[v_idx], out_ratios[v_idx], valid[v_idx] = rk, mean_g, coh, pol, out_r, True
    return dict(rank=ranks, grad=grads, align=aligns, polarity=polarities, out_ratio=out_ratios, valid=valid)


def snap_opening_boxes(parts, boxes, cameras, photos_bgr, spec):
    """Snap window/door 3D wall boxes onto photo gradients with occlusion and geometry guards."""
    import gate as gate_mod

    slopes = {k: gate_mod.slope(im) for k, im in photos_bgr.items()}
    mags = {k: np.hypot(G[0], G[1]) for k, G in slopes.items()}
    snapped = {k: list(v) for k, v in boxes.items()}
    snapped_px = {}
    stats = dict(total=0, snapped_boxes=0, snapped_sides=0, skipped_occluded=0, skipped_edge_on=0)
    masses = [(q, shape(q["area"])) for q in parts if q["type"] in ("mass", "dormer") and "area" in q]

    def on_wall_ok(p, b):
        u0, u1, z0, z1 = b
        ax, sg = SIDE[p["wall"]]
        for u in (u0 * 0.8 + u1 * 0.2, u0 * 0.2 + u1 * 0.8):
            x, y = (p["at"] - sg * 0.35, u) if ax == 0 else (u, p["at"] - sg * 0.35)
            pt = shapely.Point(x, y)
            if not any(q.get("base", -9) < z0 + 0.5 and g.buffer(0.25).contains(pt) and top_at(q, x, y) > z1 - 0.6 for q, g in masses):
                return False
        return True

    openings = [p for p in parts if "px" in p and p["name"] in boxes and not p.get("hidden") and p.get("type") in ("window", "door")]
    for p in openings:
        # The edge search and supporting masses use straight sides in the
        # building frame. Keep the measured box on curved or turned openings.
        if "turn" in p or p.get("style") in ("round", "arched"):
            continue
        stats["total"] += 1
        ph_name = p["px"][0]
        if ph_name not in cameras or ph_name not in slopes:
            continue
        cam_info = cameras[ph_name]
        cam, size = np.asarray(cam_info["cam"], float), tuple(cam_info["size"])
        k_scale = max(size) / 1600.0
        G_fine, mag_fine = slopes[ph_name], mags[ph_name]
        b_cur = list(snapped[p["name"]])
        uv0, z_chk = _wall_corners_uv(p, b_cur, cam, size)
        if z_chk.min() < 2.0:
            continue
        w_ft0, h_ft0 = b_cur[1] - b_cur[0], b_cur[3] - b_cur[2]
        if w_ft0 < 0.8 or h_ft0 < 1.0:
            continue
        w_px0 = float(0.5 * (np.hypot(*(uv0[1] - uv0[0])) + np.hypot(*(uv0[2] - uv0[3]))))
        h_px0 = float(0.5 * (np.hypot(*(uv0[3] - uv0[0])) + np.hypot(*(uv0[2] - uv0[1]))))
        px_per_ft_u, px_per_ft_z = w_px0 / w_ft0, h_px0 / h_ft0
        facing = px_per_ft_u / max(px_per_ft_z, 1e-6)

        wall_lo, wall_hi = -999.0, 999.0
        if p.get("auto"):
            try:
                _, _, wall_lo, wall_hi = face(spec, p["name"].rsplit(" ", 2)[0])
            except (SystemExit, ValueError):
                wall_lo, wall_hi = -999.0, 999.0

        is_door = p["type"] == "door"
        panes = p.get("panes", 1)
        n_panes = int(panes) if np.ndim(panes) == 0 else len(panes)
        min_w_ft = 2.3 if is_door else max(1.35 * n_panes, 0.72 * w_ft0)
        max_w_ft = 7.5 if is_door else min(5.5 * n_panes, 1.35 * w_ft0)
        if p.get("shutters"):
            max_w_ft = min(max_w_ft, 1.12 * w_ft0, 4.0 * n_panes)
        min_h_ft = 5.9 if is_door else max(1.4, 0.70 * h_ft0)
        max_h_ft = (7.8 if h_ft0 <= 7.8 else min(8.7, h_ft0)) if is_door else min(8.3, 1.35 * h_ft0)

        same_wall = [
            (other["name"], snapped[other["name"]])
            for other in openings
            if other["name"] != p["name"] and other["wall"] == p["wall"] and abs(other["at"] - p["at"]) < 1.2
        ]

        def overlaps_neighbor(cand):
            return any(min(cand[1], ob[1]) - max(cand[0], ob[0]) > -0.15 and min(cand[3], ob[3]) - max(cand[2], ob[2]) > -0.15 for _, ob in same_wall)

        allow_horiz = (facing >= 0.30) and (w_px0 >= 16.0 * k_scale)
        if not allow_horiz:
            stats["skipped_edge_on"] += 1
        side_order = [3, 2, 0, 1] if allow_horiz else [3, 2]
        sides_moved = 0

        for _ in range(2):
            moved = False
            for s_idx in side_order:
                is_z = s_idx in (2, 3)
                px_per_ft = px_per_ft_z if is_z else px_per_ft_u
                span_px = h_px0 if is_z else w_px0
                small_box = span_px < 55.0 * k_scale
                max_px = min((16.0 if small_box else 24.0) * k_scale, (0.32 if small_box else 0.42) * span_px, 1.4 * px_per_ft)
                if max_px < 4.0:
                    continue
                step_px = max(1.0, 1.5 * k_scale)
                n_steps = int(round((max_px / px_per_ft) / (step_px / px_per_ft)))
                deltas_ft = np.linspace(-n_steps * step_px / px_per_ft, n_steps * step_px / px_per_ft, 2 * n_steps + 1)
                zero_idx = n_steps

                uv_0, _ = _wall_corners_uv(p, b_cur, cam, size)
                b_plus = list(b_cur)
                b_plus[s_idx] += 1.0
                uv_1, _ = _wall_corners_uv(p, b_plus, cam, size)
                ia, ib = {0: (0, 3), 1: (1, 2), 2: (3, 2), 3: (0, 1)}[s_idx]
                prof = _eval_side_profile(G_fine, mag_fine, uv_0[ia], uv_0[ib], uv_1[ia], uv_1[ib], deltas_ft, size)
                if not prof["valid"][zero_idx]:
                    continue

                rk0 = prof["rank"][zero_idx]
                dist_px = np.abs(deltas_ft) * px_per_ft
                pole_pen = np.where((dist_px > 4.0 * k_scale) & (prof["out_ratio"] > 0.72), 0.35 * np.clip((prof["out_ratio"] - 0.60) / 0.40, 0.0, 1.5), 0.0)
                obj = prof["rank"] + 0.12 * prof["align"] + 0.06 * prof["polarity"] - pole_pen - 0.0025 * dist_px / k_scale
                ok_mask = (
                    prof["valid"]
                    & (prof["grad"] >= 18.0)
                    & (prof["align"] >= (0.66 if small_box else 0.62))
                    & (prof["polarity"] >= (0.62 if small_box else 0.58))
                    & ~((dist_px > 5.0 * k_scale) & (prof["out_ratio"] > 0.85))
                )
                if not ok_mask.any():
                    stats["skipped_occluded"] += 1
                    continue

                for ci in np.argsort(-np.where(ok_mask, obj, -1e9)):
                    if not ok_mask[ci] or ci == zero_idx:
                        break
                    rk_c = prof["rank"][ci]
                    req_gain, min_rk = (0.10, 0.78) if rk0 >= 0.74 else (0.08, 0.72) if rk0 >= 0.62 else (0.07, 0.69)
                    if rk_c < min_rk or (rk_c - rk0) < req_gain or obj[ci] <= obj[zero_idx] + 0.03:
                        continue
                    b_try = list(b_cur)
                    b_try[s_idx] = b_cur[s_idx] + float(deltas_ft[ci])
                    w_cur, h_cur = b_cur[1] - b_cur[0], b_cur[3] - b_cur[2]
                    w_try, h_try = b_try[1] - b_try[0], b_try[3] - b_try[2]
                    w_ok = (min_w_ft <= w_try <= max_w_ft) or (w_cur < min_w_ft and w_cur < w_try <= max_w_ft) or (w_cur > max_w_ft and min_w_ft <= w_try < w_cur)
                    h_ok = (min_h_ft <= h_try <= max_h_ft) or (h_cur < min_h_ft and h_cur < h_try <= max_h_ft) or (h_cur > max_h_ft and min_h_ft <= h_try < h_cur)
                    if not (w_ok and h_ok):
                        continue
                    if p.get("shutters") and not is_z and w_try > w_cur + 0.35 and rk0 >= 0.55:
                        continue
                    if is_door and s_idx == 2 and deltas_ft[ci] < -0.45 and 6.3 <= h_cur <= 7.8:
                        continue
                    if not is_z:
                        cur_over = max(wall_lo + 0.25 - b_cur[0], 0.0) + max(b_cur[1] - (wall_hi - 0.25), 0.0)
                        try_over = max(wall_lo + 0.25 - b_try[0], 0.0) + max(b_try[1] - (wall_hi - 0.25), 0.0)
                        if try_over > max(0.0, cur_over - 1e-6):
                            continue
                    if on_wall_ok(p, b_cur) and not on_wall_ok(p, b_try):
                        continue
                    if overlaps_neighbor(b_try):
                        continue
                    b_cur = b_try
                    moved = True
                    sides_moved += 1
                    break
            if not moved:
                break

        if sides_moved > 0:
            stats["snapped_boxes"] += 1
            stats["snapped_sides"] += sides_moved
        snapped[p["name"]] = [round(float(v), 2) for v in b_cur]
        uv_f, _ = _wall_corners_uv(p, b_cur, cam, size)
        snapped_px[p["name"]] = [
            round(float(uv_f[:, 0].min()), 1),
            round(float(uv_f[:, 1].min()), 1),
            round(float(uv_f[:, 0].max()), 1),
            round(float(uv_f[:, 1].max()), 1),
        ]
    return snapped, snapped_px, stats


# ---------------------------------------------------------------------------
# 5. Cache key and main pipeline
# ---------------------------------------------------------------------------


def _code_digest():
    h = hashlib.sha256(ALIGN_VERSION.encode())
    for name in ("solve.py", "build.py", "shorthand.py", "gate.py", "render.py"):
        h.update((HERE / name).read_bytes())
    return h.hexdigest()[:16]


def _cache_key(d, name, marks, edges, focal, size, ground, spec, cfg):
    shell_sig = [
        {k: p.get(k) for k in ("name", "type", "area", "top", "base", "overhang", "thick", "z", "from")}
        for p in spec.get("parts", [])
        if p.get("type") in ("mass", "block", "coping", "dormer")
    ]
    ph_file = Path(d) / f"{name}.png"
    ph_stat = (ph_file.stat().st_size, int(ph_file.stat().st_mtime)) if ph_file.exists() else None
    payload = [
        _code_digest(),
        cfg.__dict__,
        np.array(marks, float).tolist(),
        np.array(edges, float).tolist(),
        focal and float(focal),
        [float(v) for v in size],
        round(float(ground), 3),
        shell_sig if cfg.edge_refine else None,
        spec.get("porches", {}) if cfg.edge_refine else None,
        ph_stat if cfg.edge_refine else None,
    ]
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


def main(d, cfg=None):
    d = Path(d)
    cfg = cfg or _ACTIVE_CONFIG
    spec, facts, survey = (json.loads((d / f).read_text()) for f in ("spec.json", "facts.json", "survey.json"))
    sizes = {p["file"][:-4]: p for p in facts["photos"]}
    out = dict(cameras={}, boxes={})
    g_survey = float(np.median([v for v in survey["ground"].values() if v is not None]))
    g_default = street_ground_z(d, facts, survey) if cfg.street_ground else g_survey

    cache_file = d / "cameras_align.json"
    cache = {}
    if cfg.enabled and cfg.use_cache:
        try:
            cache = json.loads(cache_file.read_text())
        except (OSError, ValueError):
            cache = {}

    shell_parts = sharp_segs = None
    photos_bgr = {}

    for name, ph in spec.get("photos", {}).items():
        if 2 * len(ph.get("marks", [])) + len(ph.get("edges", [])) < 8:
            print(f"{name}: {len(ph.get('marks', []))} marks, needs 4, or 3 and two wall edges; skipped")
            continue
        size = sizes[name]["size"]
        focal, low = sizes[name].get("focal_px"), ph.get("ground", g_default)
        known = all(n in spec["corners"] for n in [m[2] for m in ph["marks"] if len(m) == 3] + [e[4] for e in ph.get("edges", []) if len(e) == 5])

        def resolve_obs(new):
            M = [m if len(m) == 5 else [*m[:2], *spot(spec, new.get(m[2], m[2]))] for m in ph["marks"]]
            E = [e if len(e) == 6 else [*e[:4], *spot(spec, new.get(e[4], e[4]), True)[:2]] for e in ph.get("edges", [])]
            return M, E

        def fitted(new):
            M, E = resolve_obs(new)
            # Keep k1 = 0 during marks-only init when edge_refine runs, so sparse marks never overfit k1.
            return camera(M, E, focal, size, low, use_k1=(cfg.radial_k1 and not cfg.edge_refine))

        im_path = d / f"{name}.png"
        if cfg.enabled and im_path.exists():
            photos_bgr[name] = cv2.imread(str(im_path))

        ckey = None
        if cfg.enabled and cfg.use_cache and known:
            M_init, E_init = resolve_obs({})
            ckey = _cache_key(d, name, M_init, E_init, focal, size, low, spec, cfg)

        if ckey and ckey in cache:
            entry = cache[ckey]
            cam, err = np.array(entry["cam"], float), np.array(entry["err"], float)
            changed, diag = entry.get("changed", {}), entry.get("diag", {})
        else:
            cam, err, cost = fitted({}) if known else (None, None, 1e9)
            changed, new_map = {}, {}
            has_named = any(len(m) == 3 for m in ph.get("marks", [])) or any(len(e) == 5 for e in ph.get("edges", []))
            if has_named and (not known or np.median(err) > 14 * max(size) / 1600):
                new_map = rename(spec, ph, focal, size, low)
                again = fitted(new_map)
                if again[2] < 0.5 * cost:
                    (cam, err, cost), changed = again, {a: b for a, b in new_map.items() if a != b}
                    print(f"{name}: corners renamed to fit: {changed}")
                else:
                    new_map = {}

            diag = {}
            if cfg.edge_refine and name in photos_bgr:
                if shell_parts is None:
                    shell_parts, sharp_segs = _build_coarse_shell(d, spec, facts)
                M_use, E_use = resolve_obs(new_map)
                cam, diag = refine_camera_edges(cam, M_use, E_use, focal, size, low, photos_bgr[name], shell_parts, sharp_segs, use_k1=cfg.radial_k1)
                M_arr = np.array(M_use, float)
                q_m, _ = project(cam, M_arr[:, 2:5], size)
                err = np.hypot(*(q_m - M_arr[:, :2]).T)

            if ckey and cfg.use_cache:
                cache[ckey] = dict(cam=cam.tolist(), err=err.tolist(), changed=changed, diag=diag)
                for old in list(cache)[:-100]:
                    del cache[old]
                part_f = cache_file.with_suffix(".part")
                part_f.write_text(json.dumps(cache))
                part_f.replace(cache_file)

        cam_entry = dict(cam=cam.tolist(), size=size, median_px=float(np.median(err)), renamed=changed)
        if diag:
            cam_entry["align"] = diag
        out["cameras"][name] = cam_entry
        k1_str = f", k1 {cam[7]:+.3f}" if len(cam) > 7 and abs(cam[7]) > 1e-4 else ""
        ref_str = ""
        if diag.get("refined"):
            ref_str = f" | edge-aligned outline {diag['outline_before']:.2f}->{diag['outline_after']:.2f} ({diag['matched_edges']} edges, {diag['edge_median_px']:.1f}px)"
        prior_str = f" (ground prior {low:.1f}ft)" if cfg.street_ground else ""
        print(
            f"{name}: camera at {cam[3:6].round(1)}, zoom {cam[6]:.0f}px{k1_str}{prior_str}; "
            f"corner misses in pixels: {err.round(0).astype(int).tolist()} (median {np.median(err):.1f}){ref_str}"
        )

    parts = expand(spec, facts)
    for p in parts:
        if "px" not in p:
            continue
        ph, *q = p["px"]
        if ph not in out["cameras"]:
            sys.exit(f"{p['name']} is read from {ph}, which has no solved camera")
        c = out["cameras"][ph]
        cam = wall_camera(c["cam"], p)
        fx, run = WALL[p["wall"]]
        for _ in range(3):  # where the wall steps, move to the face at this opening and measure again
            a, b = (back(cam, uv, fx, p["at"], c["size"]) for uv in (q[:2], q[2:]))
            box = [min(a[run], b[run]), max(a[run], b[run]), min(a[2], b[2]), max(a[2], b[2])]
            if not p.get("auto"):
                break
            p["at"] = surface(parts, p, box) + p.get("out", 0) * (1 if p["wall"] in ("back", "left") else -1)
        mid = np.array([p["at"], (box[0] + box[1]) / 2]) if fx == 0 else np.array([(box[0] + box[1]) / 2, p["at"]])
        ray = mid - np.array(cam[3:5])
        if abs(ray[fx]) / np.hypot(*ray) < 0.42 and p["type"] == "window" and p.get("panes", 1) == 1 and p.get("auto"):
            m, w = (box[0] + box[1]) / 2, float(np.clip(box[1] - box[0], 2.4, 3.1))
            box[:2] = [m - w / 2, m + w / 2]
        if p.get("auto"):
            try:
                _, _, lo, hi = face(spec, p["name"].rsplit(" ", 2)[0])
            except SystemExit:
                lo, hi = -999, 999
            over = max(lo + 0.3 - box[0], 0) - max(box[1] - hi + 0.3, 0)
            if 0 < abs(over) < 2.5 and box[1] - box[0] < hi - lo - 0.6:
                box[:2] = [box[0] + over, box[1] + over]
                out.setdefault("moved_onto_wall", {})[p["name"]] = round(float(over), 2)
        out["boxes"][p["name"]] = [round(float(v), 2) for v in box]

    if cfg.box_snap and out["boxes"] and photos_bgr:
        snapped_boxes, snapped_px, snap_stats = snap_opening_boxes(parts, out["boxes"], out["cameras"], photos_bgr, spec)
        out["boxes"] = snapped_boxes
        out["snapped_px"] = snapped_px
        out["snap_stats"] = snap_stats
        print(
            f"opening snapping: {snap_stats['snapped_boxes']}/{snap_stats['total']} boxes adjusted "
            f"({snap_stats['snapped_sides']} sides snapped, {snap_stats['skipped_occluded']} occluded, {snap_stats['skipped_edge_on']} edge-on)"
        )

    for p in parts:
        if "px" not in p or p["name"] not in out["boxes"]:
            continue
        box = out["boxes"][p["name"]]
        print(
            f"  {p['name']:<28} {box[0]:6.1f} to {box[1]:6.1f}   z {box[2]:5.1f} to {box[3]:5.1f}   {box[1] - box[0]:.1f} x {box[3] - box[2]:.1f} ft"
        )
    (d / "solved.json").write_text(json.dumps(out, indent=1))


if __name__ == "__main__":
    main(sys.argv[1])
