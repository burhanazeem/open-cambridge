"""Run optional spatial tests with the pinned builder dependencies installed."""
import unittest
from math import hypot

try:
    import shapefile
    import shapely as s
except ImportError:
    s = None


@unittest.skipUnless(s is not None and hasattr(s, "orient_polygons"), "Requires Shapely 2.1 and pyshp")
class Geometry(unittest.TestCase):
    def setUp(self):
        import geometry
        self.g = geometry
        self.parcel = s.box(0,0,50,120)
        self.main = s.box(3,8,42,111)
        self.street = ("Maple", s.LineString([(-500,-15),(500,-15)]))

    def measure(self, roads=(), neighbors=(), building=None):
        streets = [self.street, *roads]
        e, f = self.g.edges(self.parcel, neighbors, streets, s.STRtree([x for _, x in streets]))
        return self.g.envelope(self.parcel, e, f, self.main if building is None else building)

    def test_single_street_and_reversed_polygon(self):
        for poly in (self.parcel, s.reverse(self.parcel)):
            self.parcel = poly
            p = self.measure()
            self.assertEqual([p[k] for k in ('width','depth','frontage','centerline')], [50,120,50,15])
            self.assertEqual([p[k] for k in ('front','side','rear','sides_sum')], [8,3,9,11])
            self.assertFalse(p['irregular'] or p['corner'])
            for key,(x,y,a,b) in p['gaps'].items():
                self.assertAlmostEqual(p[key], hypot(a-x,b-y)/10)
                self.assertGreaterEqual(p[key+'_wall'] + 1e-6,p[key])

    def test_secondary_street_and_no_rear(self):
        for road in [s.LineString([(65,200),(65,-500)]), s.LineString([(-250,140),(250,140)])]:
            p = self.measure([('Second', road)])
            self.assertTrue(p['corner'])
            self.assertIsNone(p['rear'])
            self.assertIsNone(p['sides_sum'])
            self.assertEqual(len(p['face_gaps']),2)
            self.assertEqual(p['faces']['Maple'],8)

    def test_side_near_street_behind_neighbor(self):
        p = self.measure([('Other',s.LineString([(90,-500),(90,200)]))], [s.box(50,0,70,120)])
        self.assertEqual(p['streets'],['Maple'])
        self.assertFalse(self.measure(neighbors=[s.box(0,-10,50,0)])['gaps'])

    def test_different_controlling_wall_beyond_85(self):
        p = self.measure(building=s.union_all([s.box(2,8,40,60),s.box(7,60,40,110)]))
        self.assertEqual(p['side'], 2)
        self.assertEqual(p['side85'], 2)
        self.assertEqual(p['back85'],7)
        x,y,a,b=p['deep_gap']
        self.assertAlmostEqual(hypot(a-x,b-y),70)

    def test_keep_courtyard_and_exclude_subfoot_fragment(self):
        poly=self.parcel.difference(s.box(8,8,15,15))
        self.assertEqual(len(self.g.rings(poly)),2)
        self.assertEqual(len(self.g.rings(s.box(0,0,.5,1))),0)
        self.assertEqual(self.g.edges(poly,[],[],None),([],{}))

    def test_clear_rectangle_excludes_obstructions(self):
        ground = self.parcel.difference(s.box(19,20,48,110))
        w,h,outline = self.g.clear_rectangle(ground,[])
        self.assertGreaterEqual(min(w,h),15)
        xy=outline[0]
        candidate=s.Polygon([(x/10+740000,2980000-y/10) for x,y in zip(xy[::2],xy[1::2])])
        self.assertTrue(ground.buffer(.08).covers(candidate))
        self.assertIsNone(self.g.clear_rectangle(s.box(0,0,14.99,100),[]))

    def test_split_extension_is_distance_only(self):
        parts={'A':s.box(0,0,90,50),'B':s.box(90,0,130,50)}
        body=s.box(80,10,120,30)
        areas, shapes=self.g.split_envelope(parts,'A',body)
        self.assertEqual(areas,[('B',1250,500,100)])
        self.assertTrue(shapes)
        self.assertEqual(self.g.split_envelope(parts,None,body),([],[]))

    def test_ambiguous_frontage(self):
        self.assertEqual(self.g.pair_average([4],[0]),(2,0))
        self.assertEqual(self.g.pair_average([],[7]),(None,None))
        self.assertEqual(self.g.pair_average([5,6],[10]),(None,None))
