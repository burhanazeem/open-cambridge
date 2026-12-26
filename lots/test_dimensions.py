"""Synthetic boundary tests for the November 2026 ordinance and mapped proxies."""
import unittest

import dimensions as rules


def report(zone='C-1', use='Residential', **kw):
    p = dict(zone=zone, use=use, built=True, count=1, area=3600, height=30,
             stories=3, width=40, depth=90, frontage=40, front=13, side=6,
             rear=20, front_wall=13, side_wall=6, rear_wall=20, street='Elm St',
             wall_front=24, wall_side=45, wall_rear=24, centerline=22,
             open_pct=50, permeable_pct=28, year=1955, neighbor_front=12)
    p.update(kw)
    result = rules.evaluate(p)
    assert len(result) == len({c['key'] for c in result})
    return {c['key']: c for c in result}


class Parcels(unittest.TestCase):
    def test_all_base_rows_and_missing_inputs(self):
        self.assertEqual(len(rules.BASE), 28)
        self.assertEqual(len(rules.CORRIDOR), 7)
        for zone in rules.BASE | rules.CORRIDOR:
            for use in ('Office', 'Residential', 'Religious', 'Education Residential',
                        'Commercial with Residential', 'Boarding House/Assisted Living', ''):
                with self.subTest(zone=zone, use=use):
                    missing = rules.evaluate(dict(zone=zone, use=use, built=True))
                    self.assertTrue(missing)
                    for r in missing:
                        self.assertIn(r['status'], {'info', 'review'})
                        self.assertTrue(r['detail'].strip())
                        self.assertTrue(23 <= r['page'] <= 621)
                        self.assertTrue(r['cite'])
                    for c in report(zone, use).values():
                        self.assertIn(c['status'], {'info', 'review', 'pass', 'flag'})
                        self.assertTrue(c['detail'].strip())
                        self.assertNotIn('None', str(c))

    def test_small_lot_has_no_area_bar(self):
        r = report(area=1400, frontage=18, width=40)
        self.assertEqual(r['minimums']['status'], 'info')
        self.assertEqual(r['frontage']['status'], 'flag')
        self.assertEqual(r['height']['required'], '45 ft maximum')
        self.assertEqual(r['far']['status'], 'info')
        self.assertEqual(report(frontage=18, townhouse_frontage=20)['frontage']['status'], 'pass')
        self.assertEqual(report(frontage=20)['frontage']['status'], 'review')
        self.assertEqual(report('MXD', frontage=5)['frontage']['status'], 'info')

    def test_unresolved_context_stays_open(self):
        for option in ({'crosses': True}, {'irregular': True}):
            r = report(frontage=9, front=0, front_wall=0, **option)
            self.assertEqual(r['frontage']['status'], 'review')
            self.assertEqual(r['front']['status'], 'review')
        self.assertEqual(report('OS')['dimensions']['status'], 'review')
        self.assertEqual(report('SD-2', dimension_zone='C-1')['height']['status'], 'review')
        self.assertNotIn('rear', report(built=False))
        self.assertNotIn('front', report(use='Charitable/Religious'))
        self.assertEqual(report('OS', 'Commercial')['side']['required'], '15 ft minimum')

    def test_front_average_excludes_missing_pair_and_religious_use(self):
        self.assertEqual(report(front=7, neighbor_front=4)['front']['required'], '4 ft minimum')
        self.assertEqual(report(front=7, neighbor_front=4)['front']['status'], 'pass')
        self.assertEqual(report(front=7, neighbor_front=None)['front']['status'], 'review')
        self.assertEqual(report(front=7, neighbor_front=14, front_wall=7)['front']['status'], 'flag')
        self.assertEqual(report(use='Religious', neighbor_front=4)['front']['required'], '10 ft minimum')
        self.assertEqual(report('BA-4', above_commercial_setback=2)['front']['required'], '2 ft minimum')

    def test_two_conditions_for_one_reduced_side(self):
        def side(total, gap):
            return report(side=2, side_wall=2, sides_sum=total, neighbor_gap=gap)['side']
        self.assertEqual(side(11, 11)['status'], 'pass')
        self.assertEqual(side(8, 11)['status'], 'flag')
        self.assertEqual(side(11, 9)['status'], 'flag')
        self.assertEqual(side(10, 10)['status'], 'review')  # GIS tolerance
        self.assertEqual(side(11, None)['status'], 'review')
        self.assertEqual(report(side=0, neighbor_gap=0)['side']['status'], 'review')
        self.assertEqual(report(side=0, side_fully_shared=True)['side']['status'], 'info')
        self.assertEqual(report(rear=0, rear_wall=0, neighbor_gap=3)['rear']['status'], 'flag')

    def test_reduced_side_looks_at_outbuildings_too(self):
        def check(gap, total=12):
            return report(side=2, side_wall=2, sides_sum=total, neighbor_gap=14.2,
                          all_wall_gap=gap)['side']
        self.assertEqual(check(6.3)['status'], 'review')
        self.assertIn('6.3 ft', check(6.3)['detail'])
        self.assertIn('outbuildings', check(0)['detail'])
        self.assertEqual(check(10.5)['status'], 'review')
        self.assertEqual(check(10.6)['status'], 'pass')
        self.assertIn('10.6 ft', check(10.6)['detail'])
        self.assertEqual(check(None)['status'], 'pass')
        self.assertEqual(check(6.3, 8)['status'], 'flag')
        self.assertEqual(report(rear=1, alteration_within_2025_walls=True)['rear']['status'], 'info')

    def test_projecting_bay_and_core(self):
        self.assertEqual(report(front=7, front_wall=10)['front']['status'], 'review')
        self.assertEqual(report(front=7, front_wall=7.1)['front']['status'], 'flag')
        self.assertEqual(report(front=5, front_wall=10)['front']['status'], 'flag')
        self.assertEqual(report(front=7, front_wall=0)['front']['status'], 'review')
        self.assertEqual(report(front=9.4, front_wall=9.4)['front']['status'], 'review')

    def test_corner(self):
        r = report(corner=True, rear=None, faces={'Elm St': 4, 'Cross St': 8}, front=4)
        self.assertEqual(r['rear']['required'], 'No rear yard')
        self.assertEqual(r['front']['status'], 'review')
        self.assertIn('Cross St', r['front']['detail'])

    def test_c1_higher_limit_is_conditional(self):
        for area, compliance, maximum, status in (
                (4900, True, 4, 'flag'), (5000, False, 4, 'flag'),
                (5000, None, 4, 'review'), (5000, True, 6, 'pass')):
            r = report(area=area, inclusionary_compliant=compliance, stories=5, height=60)
            self.assertEqual(r['stories']['required'], f'{maximum} maximum')
            self.assertEqual(r['stories']['status'], status)
            self.assertEqual(r['height']['status'], status)
        self.assertEqual(report(area=5000, stories=7)['stories']['status'], 'flag')
        self.assertEqual(report(stories=4.5)['stories']['status'], 'review')
        self.assertEqual(report(area=5200, land=4900, stories=5)['stories']['status'], 'review')
        self.assertEqual(report(area=5000, use='Religious')['height']['required'], '74 ft maximum')

    def test_flood_lift_and_height(self):
        self.assertEqual(report(height=50)['height']['status'], 'review')
        self.assertEqual(report(height=53)['height']['status'], 'flag')
        self.assertEqual(rules.flood_bonus(dict(floor_rise=5, ltfe_rise=6)), 0)
        self.assertEqual(rules.flood_bonus(dict(floor_rise=5, ltfe_rise=6, flood_certified=True)), 4)
        r = report(floor_rise=4, ltfe_rise=2, flood_certified=True)
        self.assertEqual(r['height']['required'], '47 ft maximum')

    def test_open_space_proxy_is_not_an_approval(self):
        r = report(open_pct=25, permeable_pct=14)
        self.assertEqual(r['open']['required'], '30% minimum')
        self.assertIn('falls short', r['open']['detail'])
        self.assertEqual(r['permeable']['status'], 'review')
        self.assertEqual(r['private']['required'], '15% of lot')
        self.assertEqual(rules.open_min(dict(zone='C-2A', adjacent_zones=['C-1'])), 30)
        self.assertEqual(rules.open_min(dict(zone='C-2A', adjacent_zones=['C-2B'])), 15)
        self.assertEqual(rules.open_min(dict(zone='BA')), 0)

    def test_formula_and_nonresidential_floors(self):
        self.assertEqual(rules.formula_yard(40, 20, 4), 10)
        self.assertEqual(rules.formula_yard(41, 19, 4), 15)
        self.assertEqual(rules.formula_yard(45, 60, 5, center=20, floor=5), 5)
        self.assertEqual(rules.formula_yard(50, 40, 4, roof_levels=[(50, 10), (30, 30)]), 18.75)
        self.assertTrue(rules.planes_meet([(8, 8, 10), (12, 8, 10)], single_required=10, single_area=20))
        self.assertFalse(rules.planes_meet([(7, 8, 10), (14, 8, 10)], single_required=10, single_area=20))
        self.assertFalse(rules.planes_meet([(8, 8, 10), (11, 8, 10)], single_required=10, single_area=20))
        r = report(use='Office', depth=120, wall_side=10)
        self.assertEqual(r['front']['required'], '10 ft minimum')
        self.assertEqual(r['side']['required'], '7.5 ft minimum')
        self.assertEqual(r['rear']['required'], '25 ft minimum')
        self.assertEqual(report(use='Office', depth=180)['rear']['required'], '30 ft minimum')
        self.assertEqual(report(use='Office', side=0, flush_blank_wall=True)['side']['status'], 'info')
        self.assertEqual(report('C-3B', 'Office')['rear']['status'], 'review')
        self.assertEqual(report('C-1', 'Office', zones=['C-1', 'C-2B'], yard_count=5)['green-yards']['required'],
                         '3 green yards')

    def test_business_industry_dorm_and_spacing(self):
        self.assertEqual(report('BA-2', 'Office', min_neighbor_front=3)['front']['required'], '3 ft minimum')
        self.assertEqual(report('BA-2', 'Office', rear_height=42)['rear']['required'], '28 ft minimum')
        self.assertEqual(report('BA-4', 'Office', all_parking_below=True)['far']['required'], '2 maximum')
        self.assertEqual(report('IB', 'Hotel')['far']['required'], '4 maximum')
        self.assertEqual(report('O-2', 'Education Residential')['height']['status'], 'review')
        self.assertEqual(report('O-2', dimension_use='dorm')['height']['required'], '85 ft maximum')
        self.assertEqual(report('O-2', dimension_use='dorm')['far']['required'], '2 maximum')
        r = report('BB', 'Office', count=2, spacing=11, pair_heights=(30, 42))
        self.assertEqual(r['spacing']['status'], 'flag')
        self.assertNotIn('spacing', report(count=2, spacing=5))

    def test_mixed_use_and_split_lot(self):
        r = report('C-1', 'Residential with Commercial', area=4000, nonres_gfa=3000,
                   portions=[('C-1', 3000, 2000), ('BA', 1000, 700)])
        self.assertEqual(r['mixed-dimensions']['required'], '35 ft nonresidential')
        self.assertEqual(r['front']['status'], 'review')
        self.assertEqual(r['split-far']['required'], '≈ 3,250 ft²')
        self.assertEqual(r['far']['actual'], '0.75')
        self.assertEqual(report(use='Office', area=4000, nonres_gfa=3001)['far']['status'], 'flag')
        self.assertEqual(report(use='Office', area=4000, gfa=5900)['far']['status'], 'review')


class Corridors(unittest.TestCase):
    def test_active_use_caps(self):
        for zone, street, cap in (('CAM-6', 'Cambridge St', 3), ('CAM-12', 'Hampshire St', 3),
                                  ('MAS-12', 'Massachusetts Ave', 8), ('MAS-12A', 'Somerville Ave', 4),
                                  ('MAS-18', 'Massachusetts Avenue', 4)):
            failed = report(zone, street=street, stories=cap+1, active_pct=59)
            self.assertEqual(failed['stories']['required'], f'{cap} maximum')
            self.assertEqual(failed['stories']['status'], 'flag')
            ok = report(zone, street=street, stories=cap+1, active_pct=60, inclusionary_compliant=True)
            self.assertEqual(ok['active']['status'], 'pass')
            self.assertEqual(ok['stories']['status'], 'pass')
            unknown = report(zone, street=street, stories=cap+1)
            self.assertEqual(unknown['stories']['status'], 'review')
        self.assertNotIn('active', report('MAS-6'))

    def test_corridor_secondary_history_and_affordability(self):
        r = report('CAM-12', street='Side St', stories=5, primary_20260427=True, active_pct=0)
        self.assertEqual(r['stories']['status'], 'flag')
        r = report('CAM-12', street='Side St', stories=5, primary_20260427=False, within50=False)
        self.assertEqual(r['active']['status'], 'info')
        r = report('MAS-18', street='Massachusetts Ave', stories=18, porter_approved=True,
                   active_pct=63, inclusionary_compliant=True)
        self.assertEqual(r['height']['required'], '220 ft maximum')
        self.assertEqual(report('MAS-18')['height']['required'], '145 ft maximum')
        r = report('MAS-12', street='Massachusetts Ave', stories=8, inclusionary_compliant=False)
        self.assertEqual(r['stories']['required'], '7 maximum')
        self.assertEqual(report('MAS-12', 'Office', pud=['PUD-POR'])['height']['required'], '55 ft maximum')
        self.assertEqual(report('MAS-6', 'Office', institutional=True, institutional_overlay=True)['far']['required'],
                         '2.5 maximum')

    def test_frontages_and_depth(self):
        r = report('CAM-6', street='Cambridge St', depth=100, back85=3)
        self.assertEqual(r['front']['required'], '4 ft minimum')
        self.assertEqual(r['side']['actual'], '3 ft')
        self.assertEqual(report('CAM-6', street='Cambridge St', depth=80)['side']['status'], 'info')
        self.assertEqual(report('MAS-6', street='Massachusetts Ave')['front']['status'], 'info')
        self.assertEqual(report('MAS-6', street='Side St')['front']['required'], '2 ft minimum')
        r = report('CAM-6', corner=True, faces={'Cambridge St': 3, 'Side St': 2}, front=2)
        self.assertEqual(r['front']['actual'], '3 ft')
        self.assertEqual(r['front']['required'], '4 ft minimum')

    def test_trigger_levels(self):
        self.assertEqual(rules.open_min(dict(zone='MAS-12A', stories=8)), 0)
        self.assertEqual(rules.open_min(dict(zone='MAS-12A', stories=9)), 15)
        self.assertEqual(rules.open_min(dict(zone='CAM-10', stories=7)), 15)
        self.assertIsNone(rules.open_min(dict(zone='CAM-12', stories=None)))
        upper = rules.upper_standards
        self.assertEqual(upper('CAM-12', 'Cambridge St', 100), (14, 15, None))
        self.assertEqual(upper('CAM-12', 'Cambridge St', 101), (44, 15, 15000))
        self.assertEqual(upper('CAM-12', 'Other St', 101), (32, 15, 15000))
        self.assertEqual(upper('CAM-10', 'North First Street', 101), (14, 0, 15000))
        self.assertEqual(upper('CAM-10', 'Other St', 101), (10, 0, 15000))
        self.assertEqual(upper('MAS-18', 'Massachusetts Ave', 101), (13, 25, 15000))
        self.assertEqual(upper('MAS-12', 'Somerville Ave', 101, lift=1), (0, 15, None))


class ProjectFacts(unittest.TestCase):
    def test_openness_and_multiple_credits(self):
        qualifies = rules.private_space_eligible
        self.assertTrue(qualifies(15, 15, 225, 10, 'grade'))
        self.assertFalse(qualifies(14, 30, 420, 5, 'grade'))
        self.assertTrue(qualifies(6, 12, 72, 5, 'shared-above'))
        self.assertFalse(qualifies(6, 9, 54, 5, 'shared-above'))
        self.assertTrue(qualifies(4, 5, 20, 5, 'private-partly-below'))
        totals = rules.open_space_totals([(200, ['private', 'permeable']), (300, ['private'])])
        self.assertEqual((totals['total'], totals['private'], totals['permeable']), (500, 500, 200))
        self.assertEqual(rules.bb_open_space(10000, 3000, 5000),
                         dict(total=1500, private=900, beneficial=600))

    def test_projection_types_and_insulation(self):
        case = dict(height=36, residential_above_35=False)
        self.assertFalse(rules.projection_allowed(3.5, **case))
        self.assertTrue(rules.projection_allowed(3.5, height=36, residential_above_35=True))
        self.assertFalse(rules.projection_allowed(3.51, height=35, residential_above_35=True))
        self.assertTrue(rules.projection_allowed(4, **case, primary=True, above_ground_story=True, facade_pct=50))
        self.assertFalse(rules.projection_allowed(4, **case, primary=True, above_ground_story=False, facade_pct=50))
        case = dict(pre_aug_2010=True, original_wall_retained=True, yard_loss_inches=8, final_clearance=3)
        self.assertTrue(rules.insulation_allowed(**case, intrusion_inches=8))
        self.assertFalse(rules.insulation_allowed(**case, intrusion_inches=9))
        case = dict(depth=12, height=5, ltfe_rise=5, open_to_air=True)
        self.assertTrue(rules.flood_projection_allowed(**case, roof='shade canopy'))
        self.assertFalse(rules.flood_projection_allowed(**case, roof='porch'))

    def test_roofs_and_parking(self):
        allowed = rules.roof_exception
        self.assertFalse(allowed('dome', lot_share_pct=10))
        self.assertFalse(allowed('dome', lot_share_pct=9, occupied=True))
        self.assertTrue(allowed('apiary', rise=6))
        self.assertTrue(allowed('green', feature_area=200, green_area=250))
        self.assertFalse(allowed('appurtenance', height_excess=15, plane_distance=10))
        garage = rules.underground_garage
        case = dict(drive_widths=[15, 15], mean_rise=4, street_rise=4)
        self.assertTrue(garage(**case, below_grade=True, roof_finished=False))
        self.assertTrue(garage(**case, below_grade=False, roof_finished=True))
        self.assertFalse(garage(**case, below_grade=False, roof_finished=False))

    def test_special_projects(self):
        case = dict(district_height=35, district_far=0.75, existing_far=1.0,
                    new_distance=50, residential_district=True, open_space=False)
        self.assertEqual(rules.school_controls(**case, recreation_loss_pct=0, special_permit=False)['height'], 45)
        self.assertEqual(rules.school_controls(**case, recreation_loss_pct=10, special_permit=True)['height'], 65)
        self.assertIsNone(rules.school_controls(**case, recreation_loss_pct=11, special_permit=True))
        case = dict(prior_stories=8, prior_height=100, prior_yards=(2, 3, 7),
                    district_stories=6, district_height=75, district_yards=(10, 5, 5))
        self.assertEqual(rules.conversion_limits(**case, zone='C-2A', outside_existing=False),
                         (8, 100, (2, 3, 7)))
        self.assertEqual(rules.conversion_limits(**case, zone='C-2A', outside_existing=True),
                         (6, 75, (10, 5, 5)))
        self.assertIsNone(rules.conversion_limits(**case, zone='OS', outside_existing=False))


if __name__ == '__main__':
    unittest.main()
