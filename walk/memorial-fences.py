"""Clip the two municipal 2020 line layers for the illustrated roadway only."""
import gzip
import json
from collections import Counter
from pathlib import Path
import shapefile
import shapely as s

ROOT = Path(__file__).resolve().parent
KIND = {'FENCE': 0, 'GUARDRAIL': 1, 'HEDGE': 2, 'RETWALL': 3, 'WALL': 4, 'STONEWALL': 5}


def poly(rings):
    def as_xy(row):
        return [(x/10, y/10) for x, y in zip(row[::2], row[1::2])]
    return s.Polygon(as_xy(rings[0]), [as_xy(r) for r in rings[1:]])


def parts(g):
    if g.geom_type == 'LineString' and g.length > 5:
        yield g
    elif hasattr(g, 'geoms'):
        for part in g.geoms:
            yield from parts(part)


def extract():
    ground = json.loads((ROOT/'memorial-ground.json').read_text())
    park = json.loads((ROOT/'memorial-park.json').read_text())
    city = json.loads(gzip.decompress((ROOT/'sites.dat').read_bytes()))
    axis = s.LineString([p[:2] for p in ground['drive']])
    path = json.loads((ROOT/'memorial-paths.json').read_text())['bikePath']
    bike = s.LineString([row[:2] for row in path])
    zone = axis.buffer(175).difference(axis.buffer(18)).difference(bike.buffer(7.5))
    s.prepare(zone)
    # Remove intervening streets, drives, paths, buildings and fixtures.
    masks = [poly(p) for k in ['roads', 'drives', 'parking', 'footpaths', 'walks', 'water'] for p in ground[k]]
    masks.extend(poly(p) for row in city['B'] for p in row[3])
    masks.extend(s.Point(x/10, y/10).buffer(1.5) for pts in park.values() for x, y, _ in pts)
    exclude = s.STRtree([g.buffer(1.65) for g in masks if zone.intersects(g)])
    result = []
    for name in ['Fences', 'Walls']:
        file = ROOT.parent/'sources'/f'BASEMAP_{name}.shp.zip'
        with shapefile.Reader(str(file)) as reader:
            for rec in reader.iterRecords():
                if rec[0] not in KIND:
                    continue
                try:
                    obj = reader.shape(rec.oid)
                except shapefile.ShapefileException as error:
                    if "non-empty" not in str(error):
                        raise
                    continue
                width = round((rec[1] or 1)*10) if name == 'Walls' else 0
                for start, end in zip(obj.parts, list(obj.parts[1:])+[len(obj.points)]):
                    line = s.LineString([(a-761000, b-2963000) for a,b in obj.points[start:end]])
                    if not zone.intersects(line):
                        continue
                    line = line.intersection(zone)
                    nearby = exclude.query(line, predicate='intersects')
                    if len(nearby):
                        line = line.difference(s.union_all(exclude.geometries.take(nearby)))
                    for part in parts(line):
                        path = part.simplify(.28)
                        if path.distance(axis) < 17.5:
                            continue
                        pts = [round(c*10) for p in path.coords for c in p]
                        path = s.LineString([(x/10,y/10) for x,y in zip(pts[::2],pts[1::2])])
                        if path.distance(axis) >= 17.4:
                            result.append([KIND[rec[0]], width, rec.oid+1, pts])
    return result


if __name__ == '__main__':
    result = extract()
    print(Counter(r[0] for r in result))
    (ROOT/'memorial-fences.json').write_text(json.dumps(result, separators=(',', ':'))+'\n')
