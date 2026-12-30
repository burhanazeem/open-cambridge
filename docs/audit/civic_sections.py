"""Recheck civic roof, wall and ground sections with the 2021 USGS survey."""
import argparse
import csv
import gzip
import hashlib
import json
from pathlib import Path
import sys

import shady_sections
import west_cambridge

ROOT = Path(__file__).resolve().parents[2]

# Reference exterior wall start and unit tangent in Walk's local feet,
# then bounds parallel and perpendicular to that wall. Outward is positive.
SECTIONS = {
    755: ([3960.2063, -2311.9414, .4078, .9131],
          {"open treads": (11, 1, 14.8, 4.78), "landing": (15.3, 2, 20.35, 4.82),
           "asphalt": (-4, -20, -1, -3), "rail line": (17.5, 4.6, 21, 39)}),
    875: ([6286.8013, -1859.6809, .9851, -.172],
          {"street edge": (2.13, -8.12, 2.8, -.4), "far edge": (12.15, -8.2, 13.59, -.5)}),
    1037: (None, {}),
    2448: ([-7924.8203, 3309.9485, .8629, -.5053],
           {"drive": (-15, -16, -7, 9), "street vines": (0, -.55, 20.56, 1.97),
            "side vines": (-1.97, -11.53, .55, -8.53)}),
    2568: ([-3369.262, 4201.916, -.4723, -.8814],
           {"street grade": (1, 0, 20, 6), "rear grade": (1, -23, 20, -20),
            "upper square": (9.17, -12.741, 13.74, -8.472), "front growth": (0, -.55, 20.93, 1.97)}),
    2844: (west_cambridge.WALL,
           {"north edge": (1, -3.5, 118, -.8), "south edge": (1, -11, 118, -8.5),
            "first door": (71.4, -12.8, 75.1, -12.19), "end box": (112, -13.32, 114.6, -12.35)}),
    3175: ([-4644.877, 6766.0537, .6336, -.7737],
           {"street walk": (1, 0, 17, 8), "office walk": (-6.401, -54.84, -2.009, -11.016),
            "shelter roof": (1, -10.56, 17, -1)}),
    3232: ([-5604.3325, 7549.9287, .7072, .707],
           {"walk": (3.46, .65, 5.1, 4.09), "roof screen": (3.2, -18, 9.62, -1.26)}),
    4703: ([1550.8, -4860.8, -.9056902266, -.4239401060], {}),
    5186: ([-7611.8046, -3483.6484, -.9811, -.1937],
           {"garage apron": (0, 1, 70, 25), "west wing roof": (71.8, -26, 77, -2),
            "low return roof": (2, -31.9, 66.9, -25.2)}),
    5470: ([12504.502, -2993.7256, .5984, -.8012],
           {"trackside": (0, 2, 68, 15), "deck roof": (2, -23, 66, -2),
            "rear slope roof": (1, -34.5, 67.3, -26.3), "central brace": (31, 1.5, 38.5, 13.5)}),
    5866: (json.loads((ROOT / "viewer/civic/prison-point-roof.json").read_text())["wall"],
           {"front rim": (.2, -10.94, 8.4, -10.07), "rear lip": (1, -1.4, 21, -.84),
            "drainage valley": (1, -3.75, 21, -2), "court": (8.2, -26, 23, -12.4),
            "bed": (.5, -26, 6.8, -15), "lawn": (-18, -26, -1, -12.4),
            "court head": (43.5, -71, 45.95, -61.8), "court foot": (51.4, -71, 55, -61.8)}),
    7688: (json.loads((ROOT / "viewer/civic/auburn-roof.json").read_text())["wall"],
           {"canopy roof": (-136, -80, -20, -68), "ward roof": (-122, -103, -25, -86),
            "upper roof": (-85, -119, 5, -110), "penthouse roof": (-95, -180, -17, -129),
            "east roof": (-395, -52, -250, 13), "west wing roof": (107, -225, 130, -200),
            "entrance": (-120, -67, -37, -63), "drive": (-116, -45, -35, -39),
            "east walk": (-159, 51, -151, 71), "canopy edge": (-126, -84, -19, -81)}),
    15609: ([-6236.8, -1408.9, -.0404, -.9992],
            {"high edge": (-.75, -3, 18.1, -2), "low edge": (0, -11.65, 18.1, -10.85),
             "back": (-1.84, -14.5, 19, -12)}),
    7683: (json.loads((ROOT / "viewer/civic/clark-roof.json").read_text())["wall"],
           {"east landing": (-78, 2, -69, 6), "east approach": (-76, 7, -71, 17),
            "east bend": (-64, 23, -58, 27), "east foot": (-62, 42, -56, 46),
            "east roof": (-79, 1, -68, 5.5), "center roof": (-9.9, -1.9, 0, 1.7),
            "high walk": (-8, 2, -3, 11), "middle stair": (-8, 12, -3, 15),
            "lot": (-8, 16, -3, 20), "crossing": (-34, 6, -27, 10),
            "west landing": (46.5, .3, 54.5, 4), "west stair": (47, 5, 53, 8),
            "west foot": (48, 9, 53, 14)}),
    7717: (json.loads((ROOT / "viewer/civic/parsons-roof.json").read_text())["wall"],
           {"porch lip": (-36.85, 48, -18.41, 50), "porch": (-26.8, 38, -22, 46),
            "walk head": (-30, 51, -26, 55), "first landing": (-30, 59, -26, 62),
            "last step": (-30, 70, -26, 72), "side walk": (-58, 40, -42, 45),
            "entrance to court": (-81, 41, -77, 44), "west vent": (34, -22, 39, -17),
            "east vent": (-94, -21, -90, -17), "surgery lantern": (-155, 15, -146, 19)}),
    6069: (json.loads((ROOT / "viewer/civic/marsh-roof.json").read_text())["wall"],
           {"flagpole": (-13.41, 14.12, -12.4, 15.18), "flue": (5.95, -20.95, 10.75, -16.82),
            "porch": (-6.65, .2, -.24, 4.35), "walk": (-5, 5, 0, 9),
            "service": (-30, 1, -21, 4), "patio": (48, -29, 62, 0),
            "riverside": (0, -55, 29, -48),
            "west table": (57, -35, 66, -5), "east table": (66, -35, 75, -5)}),
    6231: ((-6375.0552, -2467.9211, .9997, -.0247),
           {"deck": (2.5, 3, 20, 22), "field step": (-6.6, 4, -5.4, 16),
            "first ramp": (26, 2, 30.2, 5), "end ramp": (26, 24.6, 30.2, 28.5),
            "upper ridge": (15.47, -31, 16.8, -20), "lower ridge": (15.3, -60, 17, -52)}),
    6283: ((-6241.166, -2489.1067, .0274, .9996),
           {"science shade": (31, 1.6, 55, 7), "science deck": (37, 1.6, 51, 5.24),
            "lawn": (37, 10, 51, 17), "copper head": (-106, -28.4, -90, -24.6),
            "copper hood": (-105.8, -23.85, -92.55, -21.9), "brick wing": (2, -48, 118, -3),
            "low roof": (-54, -60, -17, -22), "ribbed hall": (-179, -30, -130, -.6),
            "glass rise": (-117.8, -42.7, -93, -36), "field arc": (-50, -212, -29, -174),
            "light 1": (-192.3, -44.3, -189.7, -41.7), "light 2": (-181.3, -55.3, -178.7, -52.7),
            "light 3": (-164.3, -58.3, -161.7, -55.7), "light 4": (-153.3, -61.3, -150.7, -58.7)}),
    7221: ((-6417.042, -1737.5233, .4699, .8827),
           {"parking": (16, 1, 29, 13), "bank": (-13, -45, 31, -37),
            "entry roof": (2, -4.7, 11, -1.6), "gable": (-9, -20.7, 35, -19.1)}),
    7047: ((-6624.4297, -2106.3796, .98, .1988),
           {"field edge": (22, 3, 202, 12), "rink eave": (22, -4, 202, -1.2),
            "rink crest": (40, -92, 190, -89), "clock": (249, -30, 259, -20),
            "gym": (276, -162, 314, -83), "deck": (264, -29, 278, -19),
            "upper tread": (282, -29.4, 285, -28.2), "lower tread": (282, -13.8, 285, -12.2),
            "above upper stair": (282, -28.4, 285, -22.4),
            "above lower stair": (282, -22.4, 285, -15.4)}),
    **shady_sections.SECTIONS,
    7932: (json.loads((ROOT / "viewer/civic/lowell-roof.json").read_text())["wall"],
           {"front gable": (36, .6, 45, 7.4), "rear gable": (36, -76, 44, -70),
            "front walk": (38.5, 10, 42, 16), "rear landing": (30, -75, 34.5, -70),
            "ramp turn": (50, -80, 54.5, -76.8), "ramp approach": (51, -98, 54.5, -94),
            "south flue": (14, -37, 18, -33), "east vent": (22, -30, 26, -26),
            "west vent": (22, -42, 26, -38)}),
    8160: (json.loads((ROOT / "viewer/civic/macht-roof.json").read_text())["wall"],
           {"portico": (17, 2, 30, 8), "floor": (21, 3, 27, 7), "approach": (21, 11, 27, 15),
            "east ramp": (12, 2, 16, 5), "turn": (1, 2, 5, 5), "end ramp": (1, 18, 5, 22),
            "ridge": (22, -42, 25, -1), "south parapet": (-75, -3.7, -3, 0),
            "north parapet": (51, -3.7, 122, 0)}),
    6865: ((696.548, -1981.1055, -.885, .4656),
           {"upper roof": (18.66, -31.3, 60.39, -11.45), "lower roof": (2.11, -37.15, 11.42, -4.2),
            "corner landing": (75.16, -3.88, 78.13, 1.12), "Broadway walk": (65.17, 7.47, 77, 11.11),
            "left hedge": (4, 1.83, 11.4, 7.13), "right hedge": (23.37, 1.6, 29.61, 7.18)}),
    12861: (json.loads((ROOT / "viewer/civic/elm-section.json").read_text())["wall"],
            {"landing": (3.6, -6.7, 25.11, -3.16), "lower tread": (5, 7.47, 23.2, 8.15),
             "left cheek": (.68, .4, 2.6, 6.9), "right cheek": (26, .6, 27.94, 7),
             "chimney top": (.9, -68.71, 8.34, -64.23)}),
    15001: (json.loads((ROOT / "viewer/civic/columbia-section.json").read_text())["wall"],
            {"entry grade": (22, 2.5, 28, 6), "rear ledge": (18, -88.7, 33, -87.3)}),
    7296: (json.loads((ROOT / "viewer/civic/simoni-section.json").read_text())["wall"],
           {"lobby": (35, -30, 62, -5), "west bank": (9, -28, 16, -10),
            "hall crown": (71.6, -270, 74.9, -65), "high plant": (68, -54, 76, -45)}),
    12193: ((-5639.0884, 4349.0698, -.0818, .9966),
            {"front roof": (4, -11.5, 46, -3.23), "left cap": (1, -.31, 9.63, .89),
             "raised cap": (10.15, -.31, 32.72, .89), "right cap": (34.21, -.31, 39.29, .89),
             "entry grade": (40.03, 3.51, 46.26, 10.47)}),
    12179: ((-5887.9521, 4416.2959, .2252, .9743),
            {"door hood": (0, -.7, 18.25, .53), "rear roof": (-7.99, -39.3, 24, -2.41)}),
    17483: ((4208.7622, -4906.1221, .2676, .9635),
            {"canopy": (-19.22, -55, -12.86, 1), "high roof": (3, -77, 56, -4),
             "low roof": (116, -186, 142, -163), "arch": (3, -165.42, 60, -162.7),
             "east ridge": (132.8, -77, 133.98, -12),
             "wall 5729": (143.9, -113.3, 146.15, -90.5),
             "wall 5753": (134, -126.6, 145.43, -124.45),
             "dock": (124, -125, 129.2, -87)}),
    14212: ((4149.0363, -5092.0874, .2676, .9635),
            {"front landing": (37, 1.4, 45, 4.4), "walk": (37, 7.39, 45, 9.97),
             "west landing": (37, -64.65, 46, -58.4), "outer run": (49, -69.26, 53, -65.3),
             "turn": (71.53, -69, 76, -60.34), "west upper": (49, -64.48, 53, -60.4)}),
    13067: ((-6849.105, 5961.8647, .9995, .0315),
            {"main ridge": (4, -23.71, 33, -22.66), "chimney": (35.1, -25.3, 39.21, -21.1),
             "west ledge": (-2.95, -33.6, 0, -18.3), "east chair": (75.61, -136, 80.7, -131.1),
             "inner chair": (26.31, -119.12, 31.62, -114.12), "north chair": (10, -185, 15, -178.97),
             "west chair": (-28.85, -122.8, -22.6, -119.2)}),
    13288: ((-7042.8394, 6390.2061, .9995, .0331),
            {"main ridge": (-43, -23, 35, -22), "four units": (10.65, -38.8, 18.18, -31.2),
             "east stack": (52.3, -14.2, 55.2, -11.2), "south bank": (56.73, 10, 60.1, 25.5),
             "east pad": (81, -13, 90, -3)}),
    8998: ((-10860.1602, -19.1189, -0.1806, 0.9836),
           {"approach": (5, 0, 40, 5), "terrace": (5, -20, 40, -10)}),
    16945: ((-4504.3, 5364.9, -0.8939, 0.4483),
            {"link": (-13, -66, 3, -46), "main roof": (-2, -37, 43, -4)}),
    17074: ((-4479.4785, 5026.1104, 0.9999, -0.0112),
            {"court": (25, 10, 45, 28), "east path": (56, 20, 73, 26)}),
    3438: (None, {}),
    18011: (None, {}),
    12741: ((-5233.603, 5500.0171, -0.9994, -0.0354),
            {"landing": (0, 1, 39, 7), "drive": (0, 11, 39, 13),
             "east tower": (-16, -26, -2, -9), "west tower": (43, -17, 54, -4)}),
    6492: ((6374.9263, -2226.1199, -0.1882, -0.9821),
           {"canopy": (94, -52, 106, -32), "passage": (96, -29, 104, -16)}),
    4638: ((189.949, -5028.5288, .0803, -.9968),
           {"entrance": (62, 0.6, 70, 5), "pavilion": (89, -5.5, 91, 1.5),
            "high ridge": (36, -52, 88, -50), "roof screen": (38, -4.8, 72, -4),
            "roof well": (53, -12, 59, -6)}),
    4557: ((1457.1639, -5362.0591, 0.6293, 0.7771),
           {"tower cap": (-14, -15, -5, -4), "steps": (5, 1.2, 25, 4), "walk": (5, 7, 25, 11)}),
    14321: ((3558.2034, -4605.6551, 0.37, 0.929),
            {"spire": (27, -11, 37, -2)}),
    6089: ((3866.4404, -2504.1199, -0.9073, 0.4206),
           {"tower deck": (3, -12, 12, -3), "front coping": (.5, -1.1, 14.6, -.1)}),
    14241: ((3386.6688, -4953.2585, 0.9272, -0.3745),
            {"tower": (2, -14, 14, -2), "Columbia landing": (20.8, -60, 22.2, -34),
             "Columbia walk": (25.5, -60, 27, -34)}),
    9703: ((-11275.3145, 887.0715, -.9627, .2705),
           {"entry paving": (14, 8, 24, 16), "front roof": (9, -12, 27, -2),
            "canopy": (25, 3.4, 30.4, 11.6), "high glazing": (34, 10, 46, 14),
            "gym roof": (80, -150, 121, -117)}),
    9904: ((-11097.8008, 1100.8673, .9552, -.2958),
           {"front walk": (14.5, 6.2, 20, 16), "stoop": (14.25, 0.8, 18.9, 3),
            "ridge": (0, -14, 11, -13), "cupola": (14, -16.4, 19.2, -11),
            "course side": (17, -39, 34, -34)}),
    14885: ((2976.7302, -3562.5754, .9031, -.4295),
            {"walk": (49, 7.7, 67, 11.3), "lower landing": (50, -2, 55.6, 4.7),
             "upper landing": (51, -15, 61.3, -11), "entry court": (53, -51, 61.4, -38),
             "outer ramp low": (70, -10, 73, -4), "outer ramp high": (70, -35, 73, -30),
             "turn": (64, -42, 73.4, -36), "inner ramp low": (64, -35, 67, -30),
             "inner ramp high": (64, -16, 67, -11), "rear walk": (13, -111, 35, -99),
             "west cap": (-26.9, -24, -24.9, -3.5), "west paving": (-28.5, -23, -27, -4),
             "high roof": (-4, -78, 26, -19)}),
    14668: ((3282.3102, -3851.3489, .4422, .8969),
            {"side landing": (39, -7.8, 48, -5), "porch": (4, 4, 33, 6.4),
             "sidewalk": (5, 11, 33, 14), "gable porch": (16, 1.5, 20, 3.5)}),
    14710: ((3158.0947, -3710.1506, -.9078, .4194),
            {"central deck": (42, -45, 69, -19), "plant room": (11, -42, 31, -29),
             "fan bank": (15, -49, 27, -43), "east units": (34.6, -43, 36.8, -38)}),
    14654: ((3010.4303, -3751.5403, -.461, -.8874),
            {"clear deck": (11, -63, 19, -12), "air handler": (22, -40, 28, -31)}),
    5478: ((7076.8608, -3029.6733, -0.9861, 0.1661), {}),
}


def check_rink(x, z, h, roof):
    """Fit a circle to 1 ft cross-section medians. Reserve two end strips."""
    import numpy as np

    m = json.loads((ROOT / "viewer/civic/simoni-section.json").read_text())
    relevant = roof & (x > 14.5) & (x < 130.5) & (h > 20)
    inside = relevant & (z > -270) & (z < -66)
    ends = relevant & (z >= -276) & (z <= -60) & ~inside
    a = np.arange(15, 131)
    y = np.array([np.median(h[inside & (abs(x - j) < .5)]) for j in a])
    # (a - u)^2 + (y - v)^2 = R^2
    u, v, k = np.linalg.lstsq(np.column_stack((2*a, 2*y, np.ones_like(a))),
                              a*a + y*y, rcond=None)[0]
    r = np.sqrt(k + u*u + v*v)
    if not np.allclose([u, r, v+r], [m["center"], m["radius"], m["peak"]], atol=.01):
        raise ValueError("Review the Simoni section against the new laser points")
    # Subdivide each of the eight spans, keeping both eave datums intact.
    axis = np.arange(len(m["stations"]))
    parts = m["segments"]
    t = np.interp(np.arange(axis[-1]*parts + 1) / parts, axis, m["stations"])
    level = m["peak"] - m["radius"] + np.sqrt(m["radius"]**2 - (t - m["center"])**2)
    level[0], level[-1] = m["source"][0], m["source"][-1]
    for label, mask in (("fit", inside), ("ends", ends)):
        before = abs(np.interp(x[mask], m["stations"], m["source"]) - h[mask])
        after = abs(np.interp(x[mask], t, level) - h[mask])
        print(f"7296 {label}, {mask.sum()} returns, mean absolute vertical difference "
              f"{before.mean():.3f} → {after.mean():.3f} ft, "
              f"90th percentile {np.percentile(after, 90):.3f} ft", file=sys.stderr)


def check_hospital_yard(s, t, h, roof, base):
    from roof_sections import plane
    import numpy as np

    assert abs(base - 16.73225) < .001
    held = roof & (s % 6 < 2)
    fit = plane(s, t, h, roof & ~held)
    published = [-.00508, .18546, 13.71232]
    assert np.allclose(fit, published, rtol=0, atol=.000005)
    a, b, c = published
    diff = abs(h - (a * s + b * t + c))
    for mask in (roof, held):
        old = abs(h[mask] - 13.7)
        print(f"15609 {mask.sum()} returns, mean absolute vertical difference "
              f"{old.mean():.3f} → {diff[mask].mean():.3f} ft, "
              f"90th percentile {np.percentile(old, 90):.3f} → "
              f"{np.percentile(diff[mask], 90):.3f} ft", file=sys.stderr)
    assert held.sum() == 103 and diff[held].mean() < .035


def check_river_hood(footprint, x, y, z, cls, echo, t, base, report):
    """The normal two-foot roof inset erases this narrow hood."""
    import numpy as np
    import shapely as geo

    inside = geo.contains_xy(footprint, x, y)
    # Include *every* first return at the hood elevation, even those
    # labeled vegetation. The main eave overhangs the rear of this strip.
    hood = inside & (echo == 1) & (z > base + 9) & (z < base + 12)
    assert hood.sum() == 20 and (hood & (cls == 4)).sum() == 18
    report("hood first returns", hood)
    report("hood high side", hood & (t < -1.5))
    report("hood street edge", hood & (t > -.75))
    report("ground or step under hood", inside & (z < base + 3))
    # Compare with the old flat deck at Walk's own terrain seat. Fit
    # just one slope perpendicular to the River Street drip edge.
    seat = 15.212
    height = z[hood] - seat
    a = np.column_stack((np.ones(len(height)), t[hood]))
    slope = np.linalg.lstsq(a, height, rcond=None)[0]
    assert np.allclose(slope, [9.52, -.315], atol=.002)
    error = []
    for j in range(len(height)):
        rest = np.arange(len(height)) != j
        line = np.linalg.lstsq(a[rest], height[rest], rcond=None)[0]
        error.append(np.abs(height[j] - np.array([10.3, np.median(height[rest]), a[j] @ line])))
    flat, median, pitched = np.mean(error, axis=0)
    assert pitched < .24 < median < flat
    print(f"4703 River Street hood, leave-one-out MAE in ft: old deck {flat:.3f}, "
          f"median {median:.3f}, slope {pitched:.3f}", file=sys.stderr)


def check_restroom(i, footprint, x, y, z, cls, echo, report):
    """Compare the small enclosure with its own sidewalk, not a parcel or road grade."""
    import numpy as np
    import shapely as geo

    # Neither roof has a class-6 sample. Keep every first echo in the
    # inset, including the high returns over the Central Square canopy.
    # These are in-sample residuals, not independent validation.
    core = (echo == 1) & geo.contains_xy(footprint.buffer(-1.5), x, y)
    apron = footprint.buffer(3).difference(footprint.buffer(.8))
    walk = (echo == 1) & (cls == 2) & geo.contains_xy(apron, x, y)
    count, ground, old, new, base = {
        1037: (44, 88, 8.6, 8.825, 28.412),
        18011: (16, 29, 9.2, 8.76, 16.306),
    }[i]
    report("enclosure core, first echo", core)
    report("sidewalk at enclosure", walk)
    assert core.sum() == count and walk.sum() == ground
    assert np.all(np.isin(cls[core], [4, 5]))
    street = np.median(z[walk])
    h = z[core] - street
    assert abs(street - base) < .001 and abs(np.median(h) - new) < .001
    before, after = (np.median(abs(h - fit)) for fit in (old, new))
    print(f"{i} first echoes above sidewalk: {len(h)}, median {np.median(h):.3f} ft, "
          f"median absolute residual {before:.3f} -> {after:.3f} ft", file=sys.stderr)
    assert after < .034 and after < before
    if i != 18011:
        return
    # The north linden's lowest tier is close to the metal roof. Check
    # all echoes, including later ones, in the two sectors over the eave.
    for tree, east, north, lo, hi, top, high in [
            ("10688", 2093.9, -4541.8, 22.5, 112.5, 3, 3),
            ("10689", 2107.3, -4522.8, 180, 315, 26, 5)]:
        dx, dy = x - (761000 + east), y - (2963000 + north)
        a, r = np.degrees(np.arctan2(dy, dx)) % 360, np.hypot(dx, dy)
        layer = ((a > lo) & (a < hi) & (r > 1) & (r < 10)
                 & (cls >= 3) & (cls <= 5) & (z - street > 1) & (z - street < 35)
                 & geo.contains_xy(footprint.buffer(.25), x, y))
        cap = layer & (z - street >= 8) & (z - street < 9.5)
        crown = layer & (z - street >= 9.5)
        report("roof beside tree " + tree, cap)
        report("higher echoes beside tree " + tree, crown)
        assert cap.sum() == top and crown.sum() == high
        assert (z[crown] - street).min() > 14


def compare():
    sys.path.insert(0, str(ROOT / "building-models"))
    import gather
    import numpy as np
    import shapely as geo

    data = (ROOT / "walk/sites.dat").read_bytes()
    if hashlib.sha256(data).hexdigest() != "12099d029356052c91af0eef8224fe8fa08248dc96ab2bf01aa84012201e0c5b":
        raise ValueError("Review the civic sections against the new snapshot")
    rows = {b[4]: b for b in json.loads(gzip.decompress(data))["B"]}
    keys = json.loads((ROOT / "viewer/civic/snapshot.json").read_text())

    def ring(a):
        return np.array(a).reshape(-1, 2) / 10 + (761000, 2963000)

    crowns = json.loads((ROOT / "viewer/civic/yard-crowns.json").read_text())
    # Check the estimated trunk locations on the bank and beside
    # the wetland. Use a local ground height for each tree. The
    # school roofs often sit on the opposite side of a slope.
    # Building, yard row, radius, height interval and sample size.
    beds = {
        7221: ("9535", 12, 4, 20, 57),
        6361: ("8158", 11, 3, 16, 62),
        6453: ("8164", 12, 5, 15, 7),
        7932: ("10774", 14, 4, 20, 77),
        7683: ("9559", 12, 4, 20, 290),
    }

    out = csv.writer(sys.stdout)
    out.writerow(["row", "building_id", "sample", "points", "median_NAVD88_ft",
                  "median_relative_ft", "p99_relative_ft", "median_along_wall_ft"])
    for i, (wall, sections) in SECTIONS.items():
        b = rows[i]
        if b[0] != keys[str(i)][0]:
            raise ValueError(f"Review building identity at row {i}")
        footprint = geo.union_all([
            geo.make_valid(geo.Polygon(ring(r), [ring(h) for h in holes]))
            for r, *holes in b[3]])
        nearby = footprint.buffer(30)
        bounds = nearby.bounds
        if i == 5866:
            # Include the path down from the far side of the entrance court.
            bounds = footprint.buffer(74).bounds
        if i == 7683:
            # Walk to the north edge of the passage between parking
            # areas. As at the pool, keep the usual ground sample.
            bounds = footprint.buffer(52).bounds
        if i == 13067:
            # Include the pool too. Keep the ground reference local to
            # the bathhouse as for the other rows.
            bounds = (754027, 2968910, 754269, 2969200)
        x, y, z, cls, echo = gather.lidar(bounds).T
        # Same height reference and inset as landmarks_lidar.py.
        ground = (cls == 2) & geo.contains_xy(nearby, x, y) & ~geo.contains_xy(footprint.buffer(3), x, y)
        roof = (cls == 6) & (echo == 1) & geo.contains_xy(footprint.buffer(-2), x, y)
        if not ground.any():
            raise ValueError(f"Missing ground sample at row {i}")
        base = np.median(z[ground])

        def report(label, mask, along=None):
            count = int(mask.sum())
            if count:
                median, high = np.percentile(z[mask], [50, 99])
                stats = [round(median, 2), round(median - base, 2), round(high - base, 2)]
            else:
                stats = [None, None, None]
            offset = round(np.median(along[mask]), 2) if count and along is not None else None
            out.writerow([i, b[0], label, count, *stats, offset])

        report("ground", ground)
        report("roof", roof)
        if i in (1037, 18011):
            assert not b[5] and not b[6] and not roof.any()
            check_restroom(i, footprint, x, y, z, cls, echo, report)
        if i in beds:
            key, radius, low, high, count = beds[i]
            sites, e, n, _, fit = crowns[key]
            assert i in sites
            distance = np.hypot(x - (761000 + e / 10), y - (2963000 + n / 10))
            local = z - np.median(z[(cls == 2) & (distance < 8)])
            plant = ((cls >= 3) & (cls <= 5) & (distance < radius)
                     & (local >= low) & (local < high))
            assert plant.sum() == count
            center = [round((np.median(x[plant]) - 761000) * 10),
                      round((np.median(y[plant]) - 2963000) * 10)]
            assert center == fit["at"]
            report("yard tree " + key, plant)
        if wall:
            x0, y0, u, v = wall
            a, d = x - (761000 + x0), y - (2963000 + y0)
            s, t = a * u + d * v, a * v - d * u
            if i == 4703:
                assert not b[6] and not roof.any() and b[1] == 10.3
                check_river_hood(footprint, x, y, z, cls, echo, t, base, report)
            if i == 12861:
                from elm_church import check
                check(s, t, z - base, roof)
            if i == 15001:
                from columbia_roof import check
                check(s, t, z - base, roof)
            if i == 7296:
                check_rink(s, t, z - base, roof)
            if i in shady_sections.SECTIONS:
                shady_sections.check(i, s, t, z, roof, base, cls, footprint)
            if i == 755:
                from norfolk_trailer import check
                check(s, t, z, roof)
            if i in (2448, 2568):
                from utility_roofs import check
                check(i, s, t, z, roof, cls, echo, footprint)
            if i in (5186, 5470):
                from service_sections import check
                check(i, s, t, z, roof, cls, echo)
            if i == 2844:
                west_cambridge.check(s, t, z, echo, base)
            if i == 3175:
                from carhouse import check, BASE
                check(s, t, z, roof)
                canopy = ((cls >= 3) & (cls <= 5) & (s > 5) & (s < 17.35) & (t > -33) & (t < 1))
                print(f"3175 vegetation over office and shelter: {canopy.sum()} returns, "
                      f"lowest {z[canopy].min() - BASE:.2f} ft above base", file=sys.stderr)
            if i == 875:
                from jefferson import check
                check(s, t, z, cls, echo, footprint)
            if i == 5866:
                from prison_point import check
                check(s, t, z, cls, echo, footprint, base)
            if i == 7688:
                from auburn import check
                check(s, t, z, roof, cls)
            if i == 15609:
                check_hospital_yard(s, t, z - base, roof, base)
            if i == 7683:
                from clark import check
                check(s, t, z, roof, cls)
            if i == 7717:
                from parsons import check
                check(s, t, z, roof, cls)
            if i == 6069:
                from marsh_post import check, grove
                check(s, t, z, roof)
                grove(s, t, z, cls)
            if i == 7932:
                from lowell_school import check
                check(s, t, z, roof)
            if i == 8160:
                from macht_roof import check
                check(s, t, z, roof)
            if i == 7221:
                from bbn_north import check
                check(s, t, z, roof)
            if i == 6283:
                # Inspect all non-building echoes above the entrance bed
                # for low branches near the hall wall.
                a, d = x - (761000 - 6248.6753), y - (2963000 - 2603.6643)
                along, front = -.9097 * a - .4153 * d, -.4153 * a + .9097 * d
                strip = ((along > 0) & (along < 16) & (front > 1.3) & (front < 4.5)
                         & (cls != 6) & (z > base + 5))
                report("over bed", strip)
                report("below eave over bed", strip & (z < 39.8))
                # Norway maple 13564 south of the roof. Count vegetation
                # in the same zone at two heights, including later echoes.
                # These returns may come from several trees.
                dx = x - (761000 - 6288.5)
                dy = y - (2963000 - 2740.7)
                radius = np.hypot(dx, dy)
                height = z - np.median(z[(cls == 2) & (radius < 12)])
                zone = (radius < 32) & (radius > 15) & (cls >= 3) & (cls <= 5)
                low = zone & (height >= 18) & (height < 33)
                high = zone & (height >= 33) & (height < 55)
                report("maple lower zone", low)
                report("maple lower north", low & (dy > 15))
                report("maple upper north", high & (dy > 15))
            if i == 5478:
                # Very few laser echoes strike these vertical surfaces. Use
                # broad strips around the four visible right-hand reveals.
                face = (echo == 1) & (t >= -3) & (t <= 0.26) & (z > base + 10) & (z < base + 32)
                for j, center in enumerate((29, 59, 89, 119), 1):
                    report(f"Spring right jamb {j}", face & (abs(s - center) < 6), s)
            # Keep all first returns over paving, which can carry a variety of classes.
            for name, (left, back, right, front) in sections.items():
                sample = roof if i == 16945 else echo == 1
                if i == 755:
                    sample = (z - base > 4.5) if name == "rail line" else (z - base < 3.65) & (z - base > -1.5)
                if i in (2448, 2568):
                    from utility_roofs import SITES
                    if name.endswith(("vines", "growth")):
                        high = z - SITES[i][1]
                        sample = (cls >= 3) & (cls <= 5) & (high > 1) & (high < 15)
                    elif name != "upper square":
                        sample = cls == 2
                if i in (3175, 5186, 5470):
                    sample = roof if name.endswith("roof") else cls == 2
                    if name == "central brace":
                        sample = (z > base + 1) & (z < base + 23)
                if i == 3232:
                    sample = (z - base < 2) if name == "walk" else (echo == 1)
                if i == 13067 and (name.endswith("chair") or name == "west ledge"):
                    sample = (echo == 1) & (z > base + 1.2) & (z < base + 10)
                if i == 12741:
                    sample = roof if name.endswith("tower") else (echo == 1) & (abs(z - base) < 6)
                if i in shady_sections.SECTIONS:
                    sample = shady_sections.samples(i, name, z, base, roof)
                if i == 7688:
                    from auburn import BASE
                    if name.endswith("roof"):
                        sample = roof
                    elif name == "canopy edge":
                        sample = (cls == 6) & (s % 6 >= 2) & (z - BASE > 40) & (z - BASE < 80)
                    else:
                        sample = (echo == 1) & (z - BASE > 10) & (z - BASE < 20)
                if i == 15609:
                    sample = ((z - base > 7) & (z - base < 9)) if name == "back" else roof
                if i == 7683:
                    from clark import BASE
                    above = z - BASE
                    if name.endswith("roof"):
                        sample = (cls == 6) & (s % 6 >= 2) & (above > 20) & (above < 26)
                    else:
                        sample = (echo == 1) & (above > 7) & (above < 14.1)
                if i == 7717:
                    from parsons import BASE
                    above = z - BASE
                    if name == "porch lip":
                        sample = (above > 18) & (above < 20) & (s % 6 >= 2)
                    elif name == "porch":
                        sample = (above > 5) & (above < 8.1)
                    elif name.endswith(("vent", "lantern")):
                        sample = (above > 33) & (above < 43) & (echo == 1)
                    else:
                        sample = (above > .5) & (above < 8) & (echo == 1)
                if i == 6069:
                    from marsh_post import BASE
                    above = z - BASE
                    if name.endswith("table"):
                        sample = (above > 1.6) & (above < 5)
                    elif name == "flagpole":
                        sample = z > 32
                    elif name == "flue":
                        sample = z > 28
                    elif name == "porch":
                        sample = (above > 7.9) & (above < 9.9)
                    else:
                        sample = abs(above) < 4
                if i == 7932:
                    if name.endswith("gable"):
                        sample = (z > 36) & (z < 42)
                    elif name.endswith(("vent", "flue")):
                        sample = (z > 68) & (z < 75)
                    else:
                        sample = z < 29
                if i == 8160:
                    # Separate the covered landing from its roof. The
                    # parapet strip excludes the white deck just below.
                    if name == "portico":
                        sample = (z > 41) & (z < 49)
                    elif name.endswith("parapet"):
                        sample = (z > 75) & (z < 81)
                    else:
                        sample = roof if name == "ridge" else z < 36
                if i == 7221:
                    sample = roof if name in ("entry roof", "gable") else cls == 2
                if i == 6283:
                    # Isolate the shade over the landing and the two lower
                    # planes of the copper entrance beneath a broad tree.
                    if name == "science shade":
                        sample = (z > 22.7) & (z < 25.2)
                    elif name in ("science deck", "lawn"):
                        sample = (z > 9) & (z < 14)
                    elif name == "copper head":
                        sample = (z > 21) & (z < 24.5)
                    elif name == "copper hood":
                        sample = (z > 17.8) & (z < 20)
                    elif not name.startswith("light "):
                        sample = roof
                if i == 7047 and name.startswith("above "):
                    # Check overhead clearance independently from the stair.
                    sample = (z > 21.1) & (echo == 1)
                if i == 6865:
                    if name.endswith("roof"):
                        sample = roof
                    elif name.endswith("hedge"):
                        sample = (echo == 1) & (z > base + 2.6) & (z < base + 6.2)
                    else:
                        sample = (z > base - 1.5) & (z < base + 1.5)
                if i == 12861:
                    if name == "chimney top":
                        sample = roof & (z > base + 38)
                    else:
                        # Keep later echoes underneath the portico.
                        sample = (z > base - 1) & (z < base + 8.5)
                if i in (12179, 12193):
                    if name.endswith("roof"):
                        sample = roof
                    elif name == "entry grade":
                        sample = (echo == 1) & (abs(z - base) < 3)
                    else:
                        # Keep later echoes under branches over both roof edges.
                        sample = (z > base + 14) & (z < base + 20)
                if i == 17483 and name not in ("dock", "wall 5729", "wall 5753"):
                    sample = roof
                if i == 14212:
                    sample = (echo == 1) & (abs(z - base) < 7)
                if i == 14885:
                    # The tree canopy crosses both legs of the east approach.
                    # Keep the low paving returns apart from the high roof.
                    sample = roof if name == "high roof" else (echo == 1) & (abs(z - base) < 7)
                    if name in ("west cap", "west paving"):
                        # Include later echoes beneath the west eave.
                        sample = abs(z - base) < 12
                if i == 14241:
                    sample = (echo == 1) if name == "tower" else (echo == 1) & (abs(z - base) < 6)
                report(name, sample & (s >= left) & (s < right) & (t >= back) & (t < front))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--online", action="store_true", required=True,
                        help="Read USGS 2021 lidar for the illustrated building sections")
    parser.parse_args()
    compare()
