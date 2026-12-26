"""Regenerate two simplified shore guides from the project's local Water."""
import gzip
import json
from pathlib import Path

import numpy as np
import shapely as sh

here = Path(__file__).resolve().parent
with gzip.open(here / 'sites.dat') as stream:
    data = json.load(stream)
outlines = (sh.Polygon(np.array(rings[0]).reshape(-1, 2) * .1)
            for rings in data['water'])
charles = max(outlines, key=lambda poly: poly.area).buffer(0).exterior


def guide(bounds, tolerance):
    line = max(sh.get_parts(charles.intersection(sh.box(*bounds))),
               key=lambda geom: geom.length)
    return np.round(sh.get_coordinates(line.simplify(tolerance)), 1).tolist()


guides = {
    "east": guide((-2050, -12600, 11210, -5850), 1.5),
    "bank": guide((-5800, -5850, -1200, -1000), 3),
    "near": guide((-5930, -3830, -1150, -1100), .7),
}
(here / 'memorial-waterfront.json').write_text(json.dumps(guides, separators=(',', ':')) + '\n')
