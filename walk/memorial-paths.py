"""Reconcile the City's bike network with actual mapped public footpaths in feet."""
import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

import numpy as np
import shapefile
import shapely as s

HERE = Path(__file__).resolve().parent
NAME = 'RECREATION_BikeFacilities'
SHA = 'b1ff7fb7ebc64ea09405195d05710a842d0957f1044ec077a2acf166f225658f'

# Left offset from the westbound street line, in feet. These select one
# particular polygon among parallel paths when the network follows the curb.
GUIDES = [
    (0,144),(90,136),(150,136),(240,141),(330,134),(420,117),(630,73),(690,68),
    (930,68),(990,72),(1080,86),(1140,105),(1260,160),(1290,154),(1500,155),
    (1560,150),(1650,154),(1800,134),(3450,134),(3600,146),(3750,146),(3900,129),
    (4050,121),(4200,119),(4500,119),(4650,109),(4800,116),(4950,129),(5100,133),
    (5550,134),(5700,146),(5850,140),(6000,132),(6150,130),(6300,105),(6450,70),
    (6600,43),(6750,35),(7950,34),(8400,32),(8600,33),(8700,28),(8840,31),
    (8870,31),(8930,40),(8990,45),(9110,34),(9170,38),(9230,46),(9290,57),
    (9350,68),(9380,91),(9410,99),(9440,114),(9470,153),(9500,152),(9560,146),
    (9620,144),(9680,137),(9740,122),(9800,103),(9860,84),(9920,71),(9980,67),
    (10310,68),(10370,61),(10430,52),(10490,40),(10550,33),(10610,31),(12600,31),
    (12680,34),(12740,44),(12800,46),(12830,40),(12900,41),(13770,41),(13830,38),
    (13860,32),(13890,27),(13950,28),(14250,30),(15000,32),(15150,36),(16500,35),
    (16650,37),(16950,39),(17135,38),(17200,42),(17400,38),(17550,31.5),(18400,32),
    (18600,30),(18750,34),(18900,34),(19050,31),(19350,31),(19500,33),(19800,34),
    (20500,34),(20700,32),(20850,35),(21000,43),(21070,61),(21110,82),(21150,107),(21170,120)
]


def reference(raw):
    if raw:
        data = (raw / f'{NAME}.zip').read_bytes()
    else:
        with urlopen(f'https://gis.cambridgema.gov/download/shp/{NAME}.shp.zip', timeout=40) as r:
            data = r.read()
    data = ZipFile(io.BytesIO(data)).read(f'{NAME}.shp')
    if hashlib.sha256(data).hexdigest() != SHA:
        raise ValueError(f'{NAME} revision changed')
    reader = shapefile.Reader(shp=io.BytesIO(data))
    return s.LineString([(x-761000, y-2963000) for i in (508,258,447)
                         for x,y in reader.shape(i).points[::-1]])


def poly(rings):
    coords = [np.reshape(row,(-1,2))*.1 for row in rings]
    return s.Polygon(coords[0],coords[1:]).buffer(0)


def smooth(a, sigma):
    n = int(sigma*3)
    k = np.exp(-.5*(np.arange(-n,n+1)/sigma)**2)
    def conv(y):
        return np.convolve(np.pad(y,n,'reflect',reflect_type='odd'), k/k.sum(), 'valid')
    return np.apply_along_axis(conv,0,a)


def paving(ground,axis,path):
    # Clip only the near-side promenade, connecting walks and Cambridge
    # sidewalk. Carry station to each vertex for transverse expansion joints.
    zone = axis.buffer(55).union(path.buffer(105))
    areas = []
    for k in ['walks','footpaths']:
        concrete = k == 'walks'
        for rings in ground[k]:
            for obj in s.get_parts(poly(rings).intersection(zone)):
                if obj.area < 2 or obj.geom_type != 'Polygon':
                    continue
                obj = obj.simplify(.13)
                if concrete:
                    obj = obj.segmentize(22)
                pts,holes = [],[]
                for i,ring in enumerate([obj.exterior,*obj.interiors]):
                    xy = s.get_coordinates(ring)[:-1]
                    if i:
                        holes.append(len(pts)//3)
                    # Use street station for concrete, no joints in the dust.
                    u = s.line_locate_point(axis,s.points(xy)) if concrete else np.zeros(len(xy))
                    pts.extend(np.rint(np.column_stack([xy,u])*10).astype(int).flatten().tolist())
                areas.append([int(concrete),holes,pts])
    return areas


def build(raw):
    axis = s.LineString(json.loads((HERE/'memorial-route.json').read_text()))
    ground = json.loads((HERE/'memorial-ground.json').read_text())
    ref = reference(raw)
    start,end = [ref.project(s.Point(axis.coords[i])) for i in [0,-1]]
    samples = s.line_interpolate_point(ref,np.arange(start,end,4.))
    stations = s.line_locate_point(axis,samples)
    pos = s.get_coordinates(samples)
    tangent = np.gradient(smooth(pos,6),axis=0)
    normal = tangent[:,::-1]*[-1,1]/np.linalg.norm(tangent,axis=1)[:,None]
    shift = np.interp(stations,*zip(*GUIDES))-s.distance(samples,axis)
    target = pos+normal*shift[:,None]
    # At Eliot the bike network veers off to the bridge. Follow the mapped
    # river path to the east end of the junction. The guide follows measured
    # path centers at street stations 20990, 21040, 21080, 21120 and 21170.
    approach = s.LineString([(-5777.76,-1762.93),(-5811.22,-1805.16),(-5835.39,-1840.35),
                             (-5864.66,-1889.23),(-5894.94,-1940.51)])
    idx = np.argmin(np.linalg.norm(target - approach.coords[0],axis=1))
    tail = np.linspace(0,approach.length,round(approach.length/4)+1)
    target = np.concatenate([target[:idx],s.get_coordinates(s.line_interpolate_point(approach,tail))])
    tangent = np.gradient(smooth(target,6),axis=0)
    normal = tangent[:,::-1]*[-1,1]/np.linalg.norm(tangent,axis=1)[:,None]
    tree = s.STRtree([poly(p) for k in ['footpaths','walks'] for p in ground[k]])
    width = []
    for j,(p,n) in enumerate(zip(target,normal)):
        cut = s.LineString([p-25*n,p+25*n])
        options = []
        for idx in tree.query(cut):
            for piece in s.get_parts(tree.geometries[idx].intersection(cut)):
                w = piece.length
                if 4 <= w <= 20:
                    delta = np.dot(np.mean(np.array(piece.coords)[[0,-1]],axis=0)-p,n)
                    if abs(delta) <= 10:
                        options.append((abs(delta),delta,w))
        _,delta,w = min(options,default=(0,0,9))
        target[j] += delta*n
        width.append(np.clip(w,6.5,11))
    route = s.LineString(smooth(target,3.7))
    lengths = np.linspace(0,route.length,len(ground['drive']))
    points = s.get_coordinates(s.line_interpolate_point(route,lengths))
    # Follow the marked crossings through surface junctions. Distances
    # relative to the first fit are measured in the City marking polygons.
    tangent = np.gradient(points,axis=0)
    left = tangent[:,::-1]*[-1,1]/np.linalg.norm(tangent,axis=1)[:,None]
    for a,b,delta_a,delta_b in [(4453,4512,-1.7,-4.9),(9572,9611,2,-.4),
                                 (12992,13047,-4,0),(14046,14095,-1.4,-5),
                                 (17328,17381,6,4.5)]:
        weight = np.clip(np.minimum(lengths-a+33,b+33-lengths)/33,0,1)
        shift = np.interp(lengths,[a,b],[delta_a,delta_b])*weight**2*(3-2*weight)
        points += left * shift[:,None]
    coords = [[float(x),float(y),.5] for x,y in points.round(2)]
    station = s.line_locate_point(route,s.points(smooth(target,3.7)))
    widths = np.interp(lengths,station,smooth(width,8))
    path = s.LineString(points.round(2))
    assert path.is_simple and path.distance(s.LineString([row[:2] for row in ground['drive']])) > 35
    # These surfaces cross at grade. Longfellow crosses overhead.
    roads = s.union_all([poly(p) for p in ground['roads']])
    crossings = []
    for hit in s.get_parts(roads.intersection(path)):
        if hit.length > 16 and path.project(hit.centroid) > 1000:
            a,b = [path.project(s.Point(hit.coords[i])) for i in [0,-1]]
            crossings.append([round(min(a,b),1),round(max(a,b),1)])
    # Fail on a path escaping onto open ground or turning down a road.
    unpaved = path.difference(s.union_all([roads,*tree.geometries]))
    assert unpaved.length < 20 and len(crossings) == 6
    assert all(b-a < 70 for a,b in crossings)
    # Transfer exactly the part of each survey stripe that the path hides.
    points = points.round(2)
    tangent = np.gradient(points,axis=0)
    left = tangent[:,::-1]*[-1,1]/np.linalg.norm(tangent,axis=1)[:,None]
    edge = left*(widths.round(1)*.5)[:,None]
    ribbon = s.Polygon(np.concatenate([points+edge,(points-edge)[::-1]])).buffer(0)
    paint = []
    s.prepare(ribbon)
    for polygon in ground['markings']:
        mark = poly(polygon)
        if not ribbon.intersects(mark):
            continue
        hit = mark.intersection(ribbon)
        for piece in s.get_parts(hit):
            if piece.geom_type == 'Polygon' and piece.area>.1:
                x = path.project(piece.centroid)
                yellow = 1850 < x < 9000 and all(x < a-5 or x > b+5 for a,b in crossings)
                xy = np.rint(s.get_coordinates(piece.exterior)[:-1]*100).astype(int).flatten().tolist()
                paint.append([int(yellow),xy])
    streets = json.loads(gzip.decompress((HERE/'streets.json.gz').read_bytes()))
    xy = np.asarray([row[:2] for k in ['trees','lights'] for row in streets[k]])
    blocked = s.contains_xy(path.buffer(6.5),xy[:,0]/10,xy[:,1]/10)
    return dict(paint=paint,walkExclusions=xy[blocked].tolist(),bikePath=coords,widths=widths.round(1).tolist(),crossings=sorted(crossings),
                paving=paving(ground,axis,path))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument('--raw', type=Path, help='directory with RECREATION_BikeFacilities.zip')
    source.add_argument('--fetch', action='store_true', help='read City GIS downloads directly')
    args = parser.parse_args()
    paths = build(args.raw)
    (HERE/'memorial-paths.json').write_text(json.dumps(paths,separators=(',',':'))+'\n')
