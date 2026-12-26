"""Clip the pinned Open Cambridge shapefiles to River at Pleasant. No network access."""
import argparse
import csv
import hashlib
import json
from math import hypot
from pathlib import Path

import shapefile
from shapely import affinity, box, make_valid
from shapely.geometry import shape, Point

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]

# River Street drawing G-3.05, p. 18, L9, stations 30+82.11 to 40+84.06.
E, N = 761697.530, 2957772.981
DE, DN = 762608.034 - E, 2958191.182 - N
C, S = DE / hypot(DE, DN), DN / hypot(DE, DN)
# SVG x increases with station from 31+50. Positive y goes to the right of the road.
M = (C, S, S, -C, 3082.11 - 3150 - E*C - N*S, N*C - E*S)
CLIP = box(0, -135, 600, 135)
BBOX = (761600, 2957550, 762650, 2958400)
SURFACES = {
    "BASEMAP_Roads": "road", "BASEMAP_Sidewalks": "walk",
    "BASEMAP_Driveways": "drive", "BASEMAP_PublicFootpaths": "path",
    "BASEMAP_Curbs": "curb", "TRAFFIC_PavementMarkings": "paint",
    "BASEMAP_Porches": "porch", "BASEMAP_Stairs": "steps",
    "BASEMAP_Buildings": "building", "ENVIRONMENTAL_StreetTrees": "tree",
    "INFRA_StreetLights": "light",
}
# Only the small point sample is stored. Recheck with --archives if full ZIPs are available.
EXTRA = {"INFRA_Hydrants":"hydrant", "INFRA_Catchbasin":"inlet",
         "DPW_PedestrianRamps":"ramp", "INFRA_UtilityPoles":"pole"}


def source_shapes(path):
    with shapefile.Reader(str(path)) as reader:
        # Filter with the shape index before decoding attributes. Some City curbs are empty.
        for i in range(len(reader)):
            try:
                g = reader.shape(i, bbox=BBOX)
            except shapefile.ShapefileException as error:
                if 'non-empty' in str(error):
                    continue
                raise
            if g is None or not g.points:
                continue
            if g.shapeTypeName.startswith("POINT"):
                x, y = g.points[0]
                if not (BBOX[0] <= x <= BBOX[2] and BBOX[1] <= y <= BBOX[3]):
                    continue
                raw = Point(x, y)
            else:
                raw = shape(g.__geo_interface__)
            if not raw.is_valid:
                raw = make_valid(raw)
            # Clip in State Plane first to keep the citywide road geometry manageable.
            geo = affinity.affine_transform(raw.intersection(box(*BBOX)), M).intersection(CLIP)
            if not geo.is_empty:
                yield i, reader.record(i).as_dict(), geo


def paths(g):
    if g.geom_type == "Polygon":
        for ring in [g.exterior, *g.interiors]:
            yield [list(p)[:2] for p in ring.coords]
    elif g.geom_type == "LineString":
        yield [list(p)[:2] for p in g.coords]
    elif hasattr(g, "geoms"):
        for child in g.geoms:
            yield from paths(child)


def coord(n):
    return round(n, 2) + 0.0


def features(layer, kind, path):
    for row, rec, geo in source_shapes(path):
        if kind == 'tree' and rec['SiteType'] != 'Tree':
            continue
        if kind == 'hydrant' and rec['LIFECYCLES'] != 'ACT':
            continue
        if kind == 'inlet' and rec['LIFECYCLES'] != 'IS':
            continue
        if kind == 'pole' and rec['TYPE'] != 'UTILITY-POLE':
            continue
        attrs = dict(tree='diameter', building='BldgID', steps='STAIR_TYPE',
                     light='NumLamps', inlet='WATERTYPE', hydrant='LIFECYCLES',
                     ramp='MATERIAL_T')
        tag = str(rec.get(attrs.get(kind,'TYPE')) or '')
        if geo.geom_type == 'Point':
            data = [coord(geo.x), coord(geo.y)]
        else:
            data = ['M' + ' '.join(f'{coord(x):g},{coord(y):g}' for x,y in pts) +
                    ('Z' if pts[0] == pts[-1] else '') for pts in paths(geo) if len(pts)>1]
            if not data:
                continue
        yield [row, tag, data]


def point_sample(folder, registry):
    data = {}
    for layer, kind in EXTRA.items():
        path = folder / (layer+'.shp.zip')
        if not path.exists():
            path = folder / (layer+'.zip')
        if hashlib.sha256(path.read_bytes()).hexdigest() != registry[layer]['zip_sha256']:
            raise ValueError(f'Changed source for {layer}. Review before refreshing.')
        data[kind] = list(features(layer,kind,path))
    return data


def run():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--archives', type=Path, help='Recheck the four optional full City ZIPs')
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()
    catalog = json.loads((HERE/'sources.json').read_text())
    registry = {r['layer']:r for r in catalog['layers']}
    with (ROOT/'data/source-dates.csv').open() as f:
        bundled = {r['layer']:r for r in csv.DictReader(f)}
    out = {'sources':{},'features':{}}
    for name, kind in SURFACES.items():
        source = bundled[name]
        out['sources'][kind] = [name,source['date'],source['source']]
        out['features'][kind] = list(features(name,kind,ROOT/'sources'/(name+'.shp.zip')))
    # Preserve the published lot and row pair, which can differ for adjacent buildings.
    ids = {row + 1: tag for row, tag, _ in out['features']['building']}
    out['inspect'] = {}
    with (ROOT/'data/building-dates.csv').open() as f:
        for record in csv.DictReader(f):
            row = int(record['building_row'])
            if row in ids and record['building_id'] == ids[row] and record['inspect']:
                out['inspect'][row] = record['inspect']
    sample = HERE/'surface-points.json'
    if args.archives:
        points = point_sample(args.archives, registry)
        if args.check:
            if points != json.loads(sample.read_text()):
                raise ValueError('Point sample differs from archives')
        else:
            sample.write_text(json.dumps(points,indent=1)+'\n')
    for name, kind in EXTRA.items():
        r = registry[name]
        out['sources'][kind] = [name,r['city_last_modified'],r['metadata_url']]
    out['features'].update(json.loads(sample.read_text()))
    out['refs'] = catalog['references']
    path = HERE/'block.js'
    text = '// Generated by build.py. Distances in US survey feet.\nconst BLOCK = ' + json.dumps(
        out, separators=(',',':'), sort_keys=True) + ';\n'
    if args.check:
        if text != path.read_text():
            raise ValueError('Block changed. Run build.py and review the difference.')
    else:
        path.write_text(text)
    print({k:len(v) for k,v in out['features'].items()})


if __name__ == '__main__':
    run()
