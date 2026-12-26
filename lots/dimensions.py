"""Cambridge dimensional screen. Inputs and limitations are in DIMENSIONS.md.

The rule table describes *new construction*. A measured difference never
establishes unlawful use, the scope of a permit or a right to rebuild.
"""

from typing import NamedTuple


class District(NamedTuple):
    open_pct: int
    stories: int | None
    height: int | None
    front: int | None
    other: int | None
    nonres_height: int
    far: float
    # Nonresidential yards in feet. A negative number encodes the denominator
    # of (H + L) / d, never a negative distance. Footnote minima apply below.
    yards: tuple[int, int, int]


# §5.30, Table 5-1. The two BB rows use the total from note 18.
BASE = {
    #        open  S    H    F  S/R  Hnr    FAR    front, side, rear
    'C-1':  District(30,  4,  45, 10, 5,  35, 0.75, (-4, -5, -4)),
    'C-1A': District(15,  6,  75, 10, 5,  45, 1.25, (10, -7, -5)),
    'C-2':  District(15,  7,  85, 10, 5,  85, 1.75, (-4, -5, -4)),
    'C-2A': District(10,  6,  75,  5, 5,  60, 2.50, (-5, -6, -5)),
    'C-2B': District(15,  6,  75, 10, 5,  45, 1.75, (-4, -5, -4)),
    'C-3':  District(10, 10, 120,  5, 5, 120, 3.00, (-5, -6, -5)),
    'C-3A': District(10, 10, 120,  5, 5, 120, 3.00, (-5, -6, -5)),
    'C-3B': District(10, 10, 120, 10, 5, 120, 3.00, (10,  0,  0)),
    'O-1':  District(15,  6,  75, 10, 0,  35, 0.75, (-4, -5, -4)),
    'O-2A': District(15,  6,  75, 10, 0,  60, 1.25, (-4, -5, -4)),
    'O-2':  District(15,  7,  85, 10, 0,  70, 1.50, (-4, -5, -4)),
    'O-3':  District(10, 10, 120,  5, 0,  90, 2.00, (-5, -6, -5)),
    'O-3A': District(10, 10, 120,  5, 0,  90, 2.00, (-5, -6, -5)),
    'BA':   District( 0,  6,  75,  0, 0,  35, 1.00, ( 0,  0, -5)),
    'BA-1': District( 0,  6,  75,  0, 0,  35, 1.00, ( 0,  0, -5)),
    'BA-2': District( 0,  6,  75,  5, 0,  45, 1.00, ( 5, 10, 20)),
    'BA-3': District(30,  6,  75, 10, 0,  35, 0.75, (-4, -5, -4)),
    'BA-4': District( 0,  6,  75, 10, 0,  35, 1.00, (-4, -5, -5)),
    'BB':   District( 0,  7,  85,  0, 0,  80, 2.75, ( 0,  0,  0)),
    'BB-1': District(15,  8,  95,  0, 0,  55, 1.50, ( 0,  0,  0)),
    'BB-2': District(15,  6,  75,  0, 0,  45, 1.50, ( 0,  0,  0)),
    'IA-1': District( 0,  6,  75,  0, 0,  45, 1.25, ( 0,  0,  0)),
    'IA-2': District( 0,  6,  75,  0, 0,  70, 2.75, ( 0,  0,  0)),
    'IA':   District( 0,  6,  75,  0, 0,  45, 1.25, ( 0,  0,  0)),
    'IB-1': District( 0,  6,  75,  0, 0,  60, 1.50, ( 0,  0,  0)),
    'IB-2': District( 0,  6,  75, 10, 0,  35, 0.75, (15,  0,  0)),
    'IB':   District( 0, 10, 120,  0, 0, 120, 2.75, ( 0,  0,  0)),
    'OS':   District(60, None, None, None, None, 35, 0.25, (25, 15, 25)),
}

# §5.40(36) applies to dormitories, excluding fraternities and sororities.
DORMS = {
    'C-3B': (120, 4), 'O-2A': (70, 1.5), 'O-2': (85, 2), 'O-3': (120, 3),
    'O-3A': (120, 3), 'BA': (45, 1.75), 'BA-2': (45, 1.75), 'BA-4': (35, 1.75),
    'BB': (80, 3), 'BB-1': (90, 3.25), 'BB-2': (45, 3), 'IA-1': (45, 1.5),
    'IA-2': (70, 4), 'IA': (45, 1.5), 'IB-1': (70, 3), 'IB': (120, 4),
}


class Corridor(NamedTuple):
    stories: int
    height: int
    primary: int
    secondary: int
    beyond85: int
    without_active: tuple[int, int] | None


# §§17.704–705, 17.804–805, including Ord. 2026-05 and 2026-06.
# MAS-18 reaches 18 stories only with the Porter Square special permit.
CORRIDOR = {
    'CAM-6':   Corridor( 6,  75, 4, 2, 5, (3, 35)),
    'CAM-10':  Corridor(10, 120, 4, 0, 0, (3, 35)),
    'CAM-12':  Corridor(12, 145, 4, 2, 5, (3, 35)),
    'MAS-6':   Corridor( 6,  75, 0, 2, 5, None),
    'MAS-12':  Corridor(12, 145, 3, 2, 5, (8, 100)),
    'MAS-12A': Corridor(12, 145, 3, 2, 5, (4, 45)),
    'MAS-18':  Corridor(12, 145, 3, 2, 5, (4, 45)),
}
C2A_EDGE = {'C-1', 'C-2', 'C-2B'}
CENTERLINE = C2A_EDGE | {'C-2A', 'C-3', 'C-3A', 'O-1', 'O-2', 'O-2A', 'O-3', 'O-3A'}
YARDS = ('front', 'side', 'rear')


def _result(key, label, status, actual, required, detail, cite, page):
    return dict(key=key, label=label, status=status, actual=actual, required=required,
                detail=detail, cite=cite, page=page)


def _base_page(z):
    return 104 if z.startswith(('C-', 'O-')) or z in {'BA', 'BA-1', 'BA-2'} else 105


def _num(v):
    return f'{v:,.2f}'.rstrip('0').rstrip('.')


def _ft(v):
    if v is None:
        return ''
    if 0 < v < 1:
        return 'Under 1 ft'
    return f'{_num(round(v, 1))} ft'


def _minimum(v, threshold, margin=0.5):
    """Keep near ties in review. Margins represent data quality, never relief."""
    if v is None or threshold is None or abs(v - threshold) <= margin:
        return 'review'
    return 'pass' if v > threshold else 'flag'


def _category(p):
    # Prefer a verified use when supplied. Land-use codes are broader than §4.30.
    if p.get('dimension_use'):
        return p['dimension_use']
    u = p.get('use')
    if p.get('mixed') or (u and 'Residential' in u and 'Commercial' in u):
        return 'mixed' if u != 'Education with Commercial' else 'other'
    if u in {'', None, 'Vacant', 'Charitable/Religious'}:
        return 'unknown'
    return {'Residential': 'dwelling', 'Religious': 'religious',
            'Education Residential': 'possible dorm',
            'Boarding House/Assisted Living': 'uncertain residence'}.get(u, 'other')


def _frontage(p):
    value = p.get('frontage')
    if p['zone'] == 'MXD':
        return _result('frontage', 'Street frontage', 'info', _ft(value), 'Exempt',
                       'Cambridge Center is excluded from the 20 ft rule.', '§5.21.2', 88)
    status = _minimum(value, 20, 1)
    detail = 'Measure along a qualifying street. Lot width and street frontage differ.'
    if value is None:
        detail = 'Confirm the street line and rights of access, including any private ways.'
    elif value < 20:
        detail = ('Check other qualifying frontages and access rights. A subdivided townhouse '
                  'development may count at least 20 ft of combined frontage.')
        if (p.get('townhouse_frontage') or 0) >= 20:
            status, detail = 'pass', 'The documented townhouse development has at least 20 ft combined.'
        elif (p.get('corner') or p.get('irregular') or p.get('crosses') or value <= 0
              or p.get('townhouse') or not p.get('built')):
            status = 'review'
    return _result('frontage', 'Street frontage', status, _ft(value), '20 ft minimum', detail,
                   '§5.21.2', 88)


def open_min(p):
    """Total percent of lot, before exceptions in overlays and special plans."""
    z = p.get('dimension_zone') or p['zone']
    if z == 'C-2A':
        neighbors = set(p.get('adjacent_zones') or ()) & C2A_EDGE
        return max([10] + [BASE[k].open_pct for k in neighbors])
    if z in BASE:
        return BASE[z].open_pct
    if z in CORRIDOR:
        count = p.get('stories')
        if z in {'CAM-6', 'MAS-6'}:
            return 0
        if not count or count % 1:
            return None
        return 15 if count >= (7 if z.startswith('CAM') else 9) else 0
    return None


def private_space_eligible(width, length, area, slope_pct, location):
    """§5.22.1 dimensional test only. Access and shade are separate conditions."""
    if slope_pct > 10:
        return False
    if location == 'grade':
        return min(width, length) >= 15
    if location == 'shared-above':
        return min(width, length) >= 6 and area >= 72
    if location in {'private-above', 'private-partly-below'}:
        return min(width, length) >= 3 and area >= 20
    return False


def open_space_totals(parts):
    """§5.22. Each input is one disjoint (area, qualifying categories) piece.

    A shared private/permeable piece contributes to both subtotals, but
    contributes to the overall area just once. Feed prequalified areas only.
    """
    totals = dict.fromkeys(('private', 'permeable', 'green', 'public', 'beneficial'), 0)
    overall = 0
    for area, labels in parts:
        types = set(labels)
        if area < 0 or not types.issubset(totals):
            raise ValueError('Check area and qualifying open space types')
        if types:
            overall += area
        for name in types:
            totals[name] += area
    return dict(totals, total=overall)


def bb_open_space(area, qualifying_residential_gfa, total_gfa):
    """§5.40(18). Only §4.31 a,b,d,e,g enter the residential share."""
    if not (area > 0 and total_gfa > 0 and 0 <= qualifying_residential_gfa <= total_gfa):
        raise ValueError('Check BB-1/BB-2 lot and floor areas')
    required = area * 0.15
    private = required * qualifying_residential_gfa / total_gfa
    return dict(total=required, private=private, beneficial=required - private)


def school_controls(*, district_height, district_far, existing_far, new_distance,
                    recreation_loss_pct, special_permit, residential_district, open_space):
    """§5.54, new work on an existing municipal K–8 site. Return ceilings only.

    With a permit these are limits to discretion, never a prediction of approval.
    A reduction in qualifying open space also needs the Board's benefits finding.
    """
    if recreation_loss_pct > (10 if special_permit else 0):
        return None
    far = max(existing_far, 1.25) if special_permit else max(existing_far, district_far)
    height, front, other = district_height, None, None
    if residential_district and not open_space:
        if special_permit:
            height = 65 if new_distance >= 50 else 55
        else:
            height = max(height, 45)
            front, other = 10, 15
    elif special_permit:
        far = existing_far
    return dict(height=height, far=far, public_street=front, other_line=other)


def conversion_limits(*, zone, prior_stories, prior_height, district_stories,
                      district_height, prior_yards, district_yards, outside_existing):
    """§5.28.23–24 for a verified eligible conversion of a nonresidential principal structure."""
    if zone == 'OS':
        return None
    if outside_existing:
        return district_stories, district_height, district_yards
    return (max(prior_stories, district_stories) if district_stories is not None else None,
            max(prior_height, district_height), prior_yards)


def underground_garage(*, below_grade, drive_widths, mean_rise, street_rise, roof_finished):
    """§5.25.3.22 only, with naturally maintained finished grade confirmed."""
    if any(w < 0 for w in drive_widths):
        raise ValueError('Drive width cannot be negative')
    if below_grade:
        return len(drive_widths) <= 2 and sum(drive_widths) <= 30
    return mean_rise <= 4 and street_rise <= 4 and roof_finished


def _open(p, z):
    threshold = open_min(p)
    corridor = z in CORRIDOR
    cite, page = 'Table 5-1 · §5.22', _base_page(z)
    detail = ('The map shows unbuilt ground. Count qualifying spaces once, including eligible '
              'decks and roofs. Check new buildings and enlarged footprints.')
    if z == 'C-2A':
        detail += (' A C-1 neighbor raises this to 30%, C-2 or C-2B to 15%. '
                   'Also check across public and private ways.')
        cite, page = '§5.40(10)', 107
    if corridor:
        cam = z.startswith('CAM')
        cite, page = ('§17.705.3', 427) if cam else ('§17.805.3', 438)
        detail += f' The 15% requirement starts at {7 if cam else 9} stories above grade.'
        if z in {'CAM-6', 'MAS-6'}:
            detail = 'The district table sets no separate minimum within its allowed story count.'
        elif threshold and p['stories'] >= 9:
            detail += ' Include 10% of the lot as public or publicly beneficial space with public access.'
        elif threshold is None:
            detail += ' From 9 stories include 10% of the lot as public or publicly beneficial space.'
    if z in {'BB-1', 'BB-2'}:
        cite, page = '§5.40(18)', 109
        detail = ('Split 15% between private and publicly beneficial space by floor area share of '
                  '§4.31 a, b, d, e, g and other uses. Check landscaping within 45 ft of Green St.')
    actual = p.get('open_pct')
    if threshold and actual is not None and actual < threshold:
        detail += ' The unbuilt share alone falls short.'
    target = f'{threshold}% minimum' if threshold else ('By stories' if threshold is None else 'No minimum')
    if threshold == 0 and not corridor:
        detail = 'No separate open space minimum in this table. Check the Cool Score separately.'
    row = _result('open', 'Open space', 'info' if threshold == 0 else 'review',
                  f'{_num(round(actual, 1))}% unbuilt' if actual is not None else '',
                  target, detail, cite, page)
    row['_difference'] = bool(threshold and actual is not None and actual < threshold - .5)
    yield row
    if z == 'C-1':
        est = p.get('permeable_pct')
        lead = 'Even the estimate is below 15%. ' if est is not None and est < 15 else ''
        row = _result('permeable', 'Permeable space', 'review',
                      f'{_num(round(est, 1))}% estimate' if est is not None else '',
                      '15% of lot', lead + 'Removing buildings, drives and parking only estimates available '
                      'land. Confirm materials, unit pavers and narrow walkways. A qualifying area '
                      'may also count toward private space.', '§§5.22.4(a), 5.40(1)', 106)
        row['_difference'] = est is not None and est < 14.5
        yield row
        if p.get('example'):
            w,h,_ = p['example']
            yield _result('rectangle', 'Example at grade', 'info', f'{_num(w)} × {_num(h)} ft',
                          f'{_num(w*h)} ft² of {_num(p["area"]*.15)} ft²',
                          'One rectangle clears the size test on the map, avoiding mapped buildings, '
                          'paved drives and parking. Check access, slope, uses, obstructions and shade. '
                          'Other spaces can count. This illustration gives no credit automatically.',
                          '§§5.22.1(a), 5.40(1)', 88)
        yield _result('private', 'Private space', 'review', '', '15% of lot',
                      'Check 15 × 15 ft at grade, slope up to 10% and shade up to half. '
                      'Different rules cover balconies and roofs. Nonresidential sites still '
                      'need space meeting these standards.', '§§5.22.1, 5.40(1)', 88)


def _res_front(p, z, required, dwelling):
    value = p.get('front')
    avg = p.get('neighbor_front') if dwelling else None
    cite, page = 'Table 5-1', _base_page(z)
    detail = 'Measure from the street line or an established building line.'
    pending = False
    if required and dwelling:
        cite, page = '§5.40(3)', 106
        if avg is not None and not p.get('corner'):
            detail = (f'Use the lower of {_ft(required)} and the adjacent buildings’ '
                      f'average ({_ft(avg)}). Exclude accessory buildings.')
            required = min(required, avg)
        else:
            detail = ('A dwelling can use a lower average of principal building setbacks on the '
                      'two adjacent lots. Both setbacks need confirmation.')
            pending = value is not None and value < required
    if z in {'BA-2', 'BA-4'} and dwelling:
        detail += ' For a dwelling entirely above a business, also check its storefront line under note 28.'
        if p.get('above_commercial_setback') is not None:
            required = min(required, p['above_commercial_setback'])
    return _yard(p, 'front', value, required, detail, cite, page, pending)


def _res_interior(p, z, k, required):
    value = p.get(k)
    if not required:
        return _yard(p, k, value, required, '', 'Table 5-1', _base_page(z))
    detail = 'Only directly adjoining wall segments qualify for the shared-wall exception.'
    pending = False
    if value is not None and value < required:
        if p.get('alteration_within_2025_walls'):
            return _result(k, k.capitalize() + ' yard', 'info', _ft(value), 'Existing line',
                           'Alteration stays within walls existing Jan 1, 2025. Check any '
                           'horizontal extension separately.', '§5.40(4)(c)', 106)
        gap = p.get('neighbor_gap')
        if p.get(f'{k}_fully_shared'):
            return _result(k, k.capitalize() + ' yard', 'info', _ft(value), 'Shared wall',
                           'Confirmed direct contact across this wall. Check any unshared parts '
                           'separately.', '§5.40(4)(a)', 106)
        if value <= 0.5 and (gap is None or gap <= 1):
            pending = True
            detail = 'A wall may touch its neighbor here. Establish which parts directly adjoin.'
        elif k == 'side':
            total = p.get('sides_sum')
            pair = _minimum(total, 10)
            walls = _minimum(gap, 10)
            if pair == walls == 'pass':
                all_gap = p.get('all_wall_gap')
                if all_gap is not None and _minimum(all_gap, 10) != 'pass':
                    return _result(k, 'Side yard', 'review', _ft(value), 'Paired sides',
                                   f'Opposite sides total {_ft(total)}. The main building clears '
                                   f'neighboring buildings by {_ft(gap)}, but including this lot’s '
                                   f'outbuildings brings the gap to {_ft(all_gap)}. Verify which walls '
                                   'count toward the 10 ft separation before reducing a side yard.',
                                   '§5.40(4)(b)', 106)
                nearest = min(gap, all_gap) if all_gap is not None else gap
                return _result(k, 'Side yard', 'pass', _ft(value), 'Paired sides',
                               f'Opposite sides total {_ft(total)} and the closest neighboring wall '
                               f'is {_ft(nearest)} away. Each clears 10 ft, so one side may be under 5 ft.',
                               '§5.40(4)(b)', 106)
            pending = 'flag' not in (pair, walls)
            detail = ('One side can shrink if opposite yards total at least 10 ft and all '
                      'neighboring walls are 10 ft away or more.')
            if total is not None:
                detail += f' Sides total {_ft(total)}.'
            if gap is not None:
                detail += f' Closest wall {_ft(gap)}.'
        if p.get('year') and p['year'] <= 2025:
            detail += ' Work within wall lines existing Jan 1, 2025 can keep these yards.'
    return _yard(p, k, value, required, detail, '§5.40(4)', 106, pending)


def projection_allowed(depth, *, height, residential_above_35, primary=False,
                       above_ground_story=False, facade_pct=None):
    """§5.24.1(f) or the more specific primary-street projection rule.

    Call only for a qualifying kind of projection. Height is building height,
    and residential_above_35 refers to §4.31 a–i, excluding subsection j.
    """
    if depth < 0 or height < 0:
        raise ValueError('Check projection and building heights')
    if primary:
        return above_ground_story and depth <= 4 and facade_pct is not None and 0 <= facade_pct <= 50
    return depth <= 3.5 and (height <= 35 or residential_above_35)


def insulation_allowed(*, pre_aug_2010, original_wall_retained, yard_loss_inches,
                       intrusion_inches, final_clearance):
    """§5.24.2(a), solely adding insulation and without a BZA special permit."""
    return (pre_aug_2010 and original_wall_retained and max(yard_loss_inches, intrusion_inches) <= 8
            and final_clearance >= 3)


def flood_projection_allowed(*, depth, height, ltfe_rise, open_to_air, roof):
    """§5.24.1(h), only for a feature providing flood protection or resilience."""
    return (0 <= depth <= 12 and open_to_air and roof in {'none', 'shade canopy'}
            and height <= max(4, ltfe_rise))


def _yard(p, key, value, required, detail, cite, page, pending=False, primary=False):
    """Apply yard-wide exceptions after district rules, only to potentially affected edges."""
    label = key.capitalize() + ' yard'
    if p.get('corner'):
        if key == 'rear':
            return _result(key, label, 'info', '', 'No rear yard',
                           'Each street edge is a front on a multi-street lot. Other edges are sides.',
                           '§5.24.3', 93)
        detail += ' Each street edge counts as a front. Remaining edges are sides.'
    if required == 0 and not pending:
        return _result(key, label, 'info', _ft(value), 'No minimum',
                       detail.strip() or 'The base table gives no separate yard minimum.', cite, page)
    status = _minimum(value, required)
    if pending or (p.get('corner') and key == 'front' and status != 'pass'):
        status = 'review'
    if value is None:
        detail += ' Confirm the lot line and nearest wall with a plan.'
    if value is not None and required and value < required:
        height = p.get('height')
        wall = p.get(key + '_wall')
        if wall is not None and wall < value - 0.01:
            wall = None  # The simplified core should always be inside the full footprint.
        if primary:
            detail += (' A projection up to 4 ft is possible only above the ground story '
                       'and on at most half the façade.')
            allowance = 4
        else:
            allowance = 3.5
        eligible = projection_allowed(
            0, height=height or 0, residential_above_35=_category(p) in {
                'dwelling', 'mixed', 'uncertain residence'
            }) or primary
        if (eligible and required - value <= allowance + 0.5 and
                (wall is None or wall >= required - 0.5)):
            status = 'review'
            if not primary:
                detail += (' Check eaves, bays or similar projections up to 3½ ft under '
                           '§5.24.1(f). Above 35 ft, verify §4.31 a–i residential use there.')
        if required - value <= 8 / 12 and value >= 3 and (p.get('year') or 0) <= 2010:
            status = 'review'
            detail += ' Check the 8-inch insulation allowance for walls predating Aug 2, 2010 (§5.24.2).'
    target = f'{_ft(required)} minimum' if required is not None else 'By wall geometry'
    row = _result(key, label, status, _ft(value), target,
                  detail.strip() or 'Compare the nearest building wall with the mapped lot line. '
                  'Verify any permitted projections under §5.24.', cite, page)
    row['_difference'] = _minimum(value, required) == 'flag'
    return row


def formula_yard(height, length, divisor, floor=0, center=0, roof_levels=None):
    """§5.24.4. Optional (height, length) pairs for roofs facing one lot line."""
    if height is None or length is None or center is None:
        return None
    if divisor <= 0 or min(height, length, floor, center) < 0:
        raise ValueError('Check formula yard inputs')
    h = height
    if roof_levels:
        if any(a < 0 or b <= 0 for a, b in roof_levels):
            raise ValueError('Each roof level needs a positive facing length')
        h = sum(a * b for a, b in roof_levels) / sum(b for _, b in roof_levels)
    return max(floor, (h + length) / (divisor + (2 if height <= 40 else 0)) - center)


def planes_meet(planes, *, single_required, single_area):
    """§5.24.4(3). Each tuple is (actual setback, required setback, facing area)."""
    if not planes or single_required < 0 or single_area <= 0 or any(
            min(actual, required) < 0 or area <= 0 for actual, required, area in planes):
        raise ValueError('Check wall distances and facing area')
    return (all(actual >= required for actual, required, _ in planes)
            and sum(actual * area for actual, _, area in planes) >= single_required * single_area)


def _nonres_yard(p, z, key):
    """Use a single-plane approximation with street-line minima and edge conditions."""
    val = p.get(key)
    spec = BASE[z].yards[YARDS.index(key)]
    height = p.get('height')
    length = p.get('wall_' + key)
    center, floor = 0, 0
    pending, detail = False, ''
    cite, page = 'Table 5-1', _base_page(z)
    neighbors = set(p.get('adjacent_zones') or ())
    res_edge = any(n.startswith('C-') for n in neighbors)
    if key == 'front' and z in CENTERLINE:
        center = p.get('centerline')
        floor = BASE[z].front
        detail = f'From street center, with {_ft(floor)} minimum at the street line. '
    if key == 'side' and z == 'C-1':
        floor = 7.5
        detail = 'Minimum 7½ ft from the line. '
    if key == 'rear':
        if z in {'C-1', 'C-2', 'C-2A', 'C-2B', 'C-3', 'BA', 'BA-1', 'BA-3'} or z.startswith('O-'):
            floor = 20
            detail = 'Minimum 20 ft. '
        if z == 'C-1':
            depth = p.get('depth')
            floor += min(10, max(0, ((depth or 100) - 100) / 4))
            detail = 'Start at 20 ft. Add 1 ft per 4 ft of depth over 100, up to a 30 ft minimum. '
            pending = depth is None
        if z in {'C-3A', 'C-3B'}:
            # Note 7 names these districts but their rows omit the note.
            pending = True
            detail = 'Note 7 names a 20 ft rear minimum here but the table omits that reference. Confirm with ISD. '
    if z == 'C-3A' and p.get('use') == 'Office' and key in {'front', 'side'}:
        pending, cite, page = True, '§5.40(8)', 107
        detail += 'For §4.34 uses check 5 ft reductions and the referenced line. '
    if z == 'C-2A' and key in {'front', 'side'}:
        pending = True
        detail += 'Within 125 ft, check C-1, C-2 or C-2B neighbors, including across a way. '
    if z == 'C-1A' and key != 'front':
        detail += 'A Planning Board permit with landscaping can reduce this to 10 ft. '
    if z == 'BA-2':
        if key == 'front':
            neighbor = p.get('min_neighbor_front')
            if neighbor is not None:
                spec = min(spec, neighbor)
            else:
                pending = val is None or val < spec
            detail = 'Use 5 ft or the closer adjacent principal front wall on this street.'
            cite, page = '§5.40(25)', 111
        elif key == 'rear':
            spec = max(spec, (p.get('rear_height') or height or 0) * 2 / 3)
            detail = 'Use the larger of 20 ft or two-thirds of the rear wall height. Confirm the rear elevation.'
            pending = p.get('rear_height') is None and (val is None or val >= 20)
            cite, page = '§5.40(23)', 111
        elif res_edge:
            pending = True
            detail = 'Check the 20 ft district-edge rule for a mainly residential neighbor off Mass Ave. '
            cite, page = '§5.40(22)', 110
    if z == 'BA-4':
        if p.get('all_parking_below'):
            spec = 10
        detail = 'If all parking is below grade, a 10 ft yard option applies. '
        cite, page = '§5.40(26)', 111
    if z in {'IA-1', 'IA-2', 'IB-2'} and key != 'front':
        pending = True
        spec = -7 if key == 'side' else -5
        detail = ('Only against residences, residential or open space districts, parks or recreation areas. '
                  'Check special permit for a 10 ft landscaped buffer. ')
        cite, page = '§5.40(29)', 111
    if z.startswith(('O-', 'B', 'I')) and res_edge:
        pending = True
        if key == 'front':
            detail += 'Within 50 ft, check residence-district front limits unless a street intervenes. '
        elif z in {'BB-1', 'BB-2'}:
            detail += 'Check the 20 ft landscaped residential district buffer above and below grade. '
        else:
            detail += 'Check 10 ft to abutting side lot lines of primarily Residence-zoned lots. '
        cite, page = ('§5.40(19)', 110) if z in {'BB-1', 'BB-2'} and key != 'front' else ('§5.40(33–34)', 112)
    limit = spec
    if spec < 0:
        limit = formula_yard(height, length, -spec, floor, center, p.get('roof_levels_' + key))
        if not detail or cite == 'Table 5-1':
            cite, page = '§5.24.4 · Table 5-1', 93
        divisor = -spec + (2 if height and height <= 40 else 0)
        if p.get('roof_levels_' + key):
            detail += 'Use the length-weighted average roof height. '
        elif height and length:
            detail += f'One wall plane, ({_ft(height)} + {_ft(length)}) ÷ {divisor}. '
            if center:
                detail += f'Subtract {_ft(center)} to the street line. '
        else:
            detail += f'Use (height + wall length) ÷ {-spec}. Add 2 to the divisor at 40 ft or less. '
        if center is None:
            detail += 'Measure to the street center. '
        if limit is None or p.get('count', 1) > 1 or (height and abs(height - 40) <= 3):
            pending = True
        # A shortfall in a single-plane model alone does not resolve multiple planes.
        if val is not None and limit and val < limit and val >= floor:
            pending = True
            detail += 'Check stepped walls and roof levels.'
    if key == 'side' and z in C2A_EDGE | {'C-2A', 'C-3', 'C-3A', 'BA-2'} and val is not None and val <= 0.5:
        if p.get('flush_blank_wall'):
            return _result(key, 'Side yard', 'info', _ft(val), 'Flush blank wall',
                           'Only the confirmed windowless flush segment is excluded. Check '
                           'the rest of the lot depth separately.', '§5.40(15)', 109)
        detail += ' Check any flush blank wall segment under note 15.'
        pending = True
    return _yard(p, key, val, limit, detail, cite, page, pending)


def _height_checks(p, z, stories, height, cite, page, alt=None, note=''):
    # §5.23.2. Apply only a certified offset, never an automatic extra 4 ft.
    lift = flood_bonus(p)
    peak, count = p.get('height'), p.get('stories')
    extra = (' Add the certified flood adjustment of ' + _ft(lift) + ' to the base limit.') if lift else ''
    if stories is not None:
        status = 'review'
        if count and (count % 1 == 0 or count < stories - 0.5):
            status = 'flag' if count > stories else 'pass'
        if alt and status == 'flag' and count <= alt[0]:
            status = 'review'
        detail = ('Assessor floors can differ from zoning stories. A story counts if its highest '
                  'point is over 4 ft above grade. ' + note)
        yield _result('stories', 'Stories above grade', status,
                      _num(count) + ' reported' if count else '', f'{stories} maximum',
                      detail.strip(), cite, page)
    else:
        yield _result('stories', 'Stories above grade', 'info',
                      _num(count) + ' reported' if count else '', 'No separate cap',
                      'For this nonresidential row, the height limit in feet controls.',
                      '§5.23.3 · Table 5-1', page)
    status = _minimum(height + lift, peak, 3)
    if status == 'flag' and peak <= (alt[1] if alt else height) + 4 + 3:
        status = 'review'
    detail = ('Compare GIS peak with roof height above mean grade. Check exempt rooftop '
              'equipment and any certified flood adjustment up to 4 ft. ' + note + extra)
    row = _result('height', 'Building height', status, _ft(peak), f'{_ft(height + lift)} maximum',
                  detail.strip(), cite, page)
    row['_difference'] = status == 'flag'
    yield row


def roof_exception(feature, *, lot_share_pct=None, occupied=False, rise=None, green_area=None,
                   feature_area=None, plane_distance=None, height_excess=None):
    """§5.23.1–1.1 numeric gates for otherwise qualifying roof features.

    Supply the smallest applicable horizontal distance to a 45° bulk plane's
    origin, or None if the project is outside the affected adjacency.
    """
    if feature == 'dome':
        return not occupied and lot_share_pct is not None and 0 <= lot_share_pct < 10
    if feature == 'wireless':
        return lot_share_pct is not None and 0 <= lot_share_pct < 10
    if feature == 'apiary':
        return rise is not None and 0 <= rise <= 6
    if feature == 'green':
        if feature_area is None or green_area is None or not 0 <= feature_area < green_area:
            return False
    elif feature != 'appurtenance' or occupied:
        return False
    return plane_distance is None or (height_excess is not None and height_excess < plane_distance)


def flood_bonus(p):
    """§5.23.2. Input elevations are feet above the same Grade."""
    if p.get('flood_certified') and p.get('floor_rise') is not None and p.get('ltfe_rise') is not None:
        return max(0, min(4, p['floor_rise'], p['ltfe_rise']))
    return 0


def _base_height(p, z, use):
    d = BASE[z]
    residential = use in {'dwelling', 'religious', 'mixed', 'uncertain residence'}
    cite, page = 'Table 5-1 · §5.23', _base_page(z)
    alt, note = None, ''
    if residential:
        stories, height = d.stories, d.height
        if z == 'C-1':
            cite, page = '§5.40(2) · Table 5-1', 106
            note = ('The 5,000 sq ft threshold only concerns the 6-story, 74 ft option. '
                    'Residences must also meet inclusionary requirements.')
            areas = [x for x in (p.get('area'), p.get('land')) if x is not None]
            if not areas or max(areas) >= 5000 or (5000 - max(areas)) <= 25:
                verified = p.get('inclusionary_compliant')
                if areas and min(areas) >= 5000 and (verified or use == 'religious'):
                    stories, height = 6, 74
                    note = 'The larger-lot option needs at least 5,000 sq ft and §11.203 compliance for any residences.'
                elif verified is not False:
                    alt = (6, 74)
    else:
        stories, height = None, d.nonres_height
        if use in {'dorm', 'possible dorm'} and z in DORMS:
            height = DORMS[z][0]
            cite, page = '§5.40(36)', 112
            note = 'Dormitory row only. Confirm use and exclude fraternities and sororities.'
        elif z == 'BA-2':
            note = 'Check the 35 ft bulk planes and the 50 ft transition near low residential districts.'
        elif z == 'BB-1':
            note = 'Special cornice limits and sloping planes apply along Mass Ave and Green St.'
        elif z == 'IA':
            note = 'Qualifying §4.37m storage and processing may reach 130 ft by special permit.'
    yield from _height_checks(p, z, stories, height, cite, page, alt, note)


def _nonres_limit(p, z, use):
    if z in BASE:
        limit, cite, page, note = BASE[z].far, 'Table 5-1 · §5.25.4', _base_page(z), ''
        if use in {'dorm', 'possible dorm'} and z in DORMS:
            limit, cite, page = DORMS[z][1], '§5.40(36)', 112
            note = 'Confirm dormitory status. Other nonresidential uses retain their own cap.'
        elif z == 'IB' and p.get('use') == 'Hotel':
            limit, cite, page = 4, '§5.40(32)', 112
            note = 'Confirm hotel use under §4.31.1.b.'
        elif z == 'IB':
            note = 'Check the 3.2 option for eligible additions with parking reductions (§5.40(31)).'
        elif z == 'BA-4':
            if p.get('all_parking_below'):
                limit = 2
            note = 'The cap may reach 2 if all parking is below grade (§5.40(26)).'
        elif z == 'BA-3':
            note = 'Check the 40% nonresidential share limit, floor location and parking (§4.40(1)).'
        elif z == 'C-3A' and p.get('use') == 'Office':
            limit, cite, page = 1.25, '§5.40(8)', 107
            note = 'Confirm §4.34 principal use.'
        elif z == 'C-3B':
            note = 'Qualifying parcels in identical ownership can pool area subject to note 13.'
    else:
        cam = z.startswith('CAM')
        cite, page = ('§17.704.1', 424) if cam else ('§17.804.1', 434)
        limit = 1
        note = 'Certain active ground-floor uses can be excluded by special permit.'
        if use in {'dorm', 'possible dorm'}:
            limit = 2 if not cam and 'PUD-POR' in p.get('pud', ()) else 1.75
            note += ' Confirm dormitory status.'
        if z == 'CAM-10' and (p.get('institutional') or p.get('use') == 'Hotel'):
            limit = 1.75
        if not cam and p.get('institutional') and p.get('institutional_overlay'):
            limit = 2.5
        if not cam and p.get('porter_approved'):
            limit = max(limit, 1.25)
    return limit, cite, page, note


def _split_far(p, use):
    parts = p.get('portions', [])
    if (len(parts) < 2 or use in {'dwelling', 'religious', 'uncertain residence', 'unknown'}
            or any(z not in BASE and z not in CORRIDOR for z, _, _ in parts)):
        return
    total_area = sum(a for _, a, _ in parts)
    if not p.get('area') or abs(total_area - p['area']) > 0.001 * p['area']:
        return
    terms = [(z, area, _nonres_limit(p, z, use)[0]) for z, area, _ in parts]
    maximum = sum(area * ratio for _, area, ratio in terms)
    formula = ' + '.join(f'{z} {area:,.0f} × {_num(ratio)}' for z, area, ratio in terms)
    yield _result('split-far', 'Combined floor area', 'review', 'Nonresidential',
                  f'≈ {maximum:,.0f} ft²',
                  formula + '. Check permitted uses, mapped boundaries, special plans and '
                  'exemptions before combining the district allowances.', '§5.25.5', 98)


def _far(p, z, use):
    if use in {'dwelling', 'religious', 'uncertain residence'}:
        return _result('far', 'Floor area ratio', 'info', '', 'No base cap',
                       'This row has no floor area limit for §4.31 a–j residences or religious '
                       'use. Check any special district or overlay.', '§5.25.4', 98)
    limit, cite, page, note = _nonres_limit(p, z, use)
    area = p.get('area')
    gfa = p.get('nonres_gfa')
    status, actual = 'review', ''
    if area and gfa is not None:
        actual = _num(gfa / area)
        status = 'flag' if gfa > area * limit else 'pass'
        detail = 'Count covered nonresidential floor area over the entire zoning lot.'
    elif use == 'mixed':
        detail = 'Only covered nonresidential floor area enters the numerator. Use the whole lot area.'
    else:
        if area and p.get('gfa'):
            actual = _num(p['gfa'] / area) + ' estimate'
        detail = ('Footprint × floors cannot establish zoning floor area. Check attic, basement, '
                  'parking, mechanical and other adjustments in §5.25.')
    row = _result('far', 'Nonresidential floor area ratio', status, actual, _num(limit) + ' maximum',
                  (detail + ' ' + note).strip(), cite, page)
    row['_difference'] = bool(use != 'mixed' and area and p.get('gfa') and p['gfa']/area > limit + .01)
    return row


def _spacing(p):
    spacing = p.get('spacing')
    pair = p.get('pair_heights')
    if pair and len(pair) == 2:
        minimum = max(10, sum(pair) / 6)
        status = _minimum(spacing, minimum)
        target = _ft(minimum) + ' minimum'
    else:
        status = 'flag' if spacing is not None and 0.5 < spacing < 9.5 else 'review'
        target = 'At least 10 ft'
    return _result('spacing', 'Between buildings', status, _ft(spacing), target,
                   'For buildings without residences use the greater of 10 ft or the sum of '
                   'their heights divided by 6. Verify separate buildings and exempt roof features.',
                   '§5.13', 87)


def _primary(street, cam):
    if not street:
        return None
    name = street.lower().replace('.', '').replace("'", '').replace('’', '').strip()
    name = name.replace(' street', ' st').replace(' avenue', ' ave').replace(' highway', ' hwy')
    if cam:
        return name in {'cambridge st', 'north first st', 'n first st', 'hampshire st',
                        'monsignor obrien hwy', 'msgr obrien hwy', 'prospect st'}
    return name in {'massachusetts ave', 'mass ave', 'somerville ave'}


def upper_standards(z, street, height, lift=0):
    """§§17.705.3 and 17.805.3. Additional limits at a particular elevation.

    Return horizontal street and Residence-line limits in feet and the cap in
    square feet on each contiguous floor crossing the 100 ft trigger.
    """
    cam = z.startswith('CAM')
    if z not in CORRIDOR or not street or not 0 <= lift <= 4:
        raise ValueError('Check corridor, street and certified flood adjustment')
    high, tall = height > 75 + lift, height > 100 + lift
    if not high or z in {'MAS-6', 'CAM-6'}:
        return 0, 0, None
    primary = _primary(street, cam)
    if cam:
        if primary and street.lower().startswith(('cambridge', 'prospect', 'hampshire')):
            front = 44 if tall else 14
        elif primary:
            front = 14 if tall else 0
        elif z == 'CAM-10':
            front = 10 if tall else 0
        else:
            front = 32 if tall else 12
        edge = 15 if z == 'CAM-12' else 0
    else:
        front = (13 if primary else 12) if tall else 0
        edge = 25 if tall else 15
    return front, edge, 15000 if tall else None


def _corridor_yards(p, z, row, cam):
    cite, page = ('§17.705.3', 428) if cam else ('§17.805.3', 438)
    # Compare the frontage with the smallest margin, which need not have the
    # smallest distance. Secondary streets have different limits.
    faces = p.get('faces') or {}
    street = min(faces, key=lambda n: faces[n] - (row.primary if _primary(n, cam) else row.secondary),
                 default=p.get('street'))
    primary = _primary(street, cam)
    note = (f'Primary front {_ft(row.primary)}, secondary front {_ft(row.secondary)}. '
            'Confirm street type and any approved changes.')
    if primary is None:
        yield _result('front', 'Front yard', 'review', _ft(p.get('front')), 'By street', note, cite, page)
    else:
        requirement = row.primary if primary else row.secondary
        front = _yard(p, 'front', faces.get(street, p.get('front')), requirement,
                      note, cite, page, primary=primary)
        front['_face'] = street
        yield front
    detail = 'Check each lot-line portion. No minimum within 85 ft of a primary frontage.'
    depth = p.get('depth')
    for k in ('side', 'rear'):
        required, value, pending = row.beyond85, p.get(k), False
        text = detail
        if z == 'CAM-10':
            text = 'No separate minimum in this row.'
        elif primary is None or p.get('corner') or p.get('irregular'):
            text += ' Beyond that, allow 5 ft. Confirm the 85 ft line on the site plan.'
            pending, required = True, None
        elif primary:
            if depth is None or abs(depth - 85) <= 0.5:
                pending, required = True, None
                text += ' Confirm the 85 ft line on the site plan.'
            elif depth < 85:
                required = 0
            elif k == 'side':
                value = p.get('back85')
                text += ' Only the portion beyond 85 ft is measured here. Verify the lot-line cut.'
        else:
            text = 'With no primary frontage, the 5 ft standard generally applies throughout.'
        check = _yard(p, k, value, required, text, cite, page, pending)
        if k == 'side' and primary and z != 'CAM-10' and not pending and required and depth > 85:
            check['_deep'] = True
        if check['required'] == 'By wall geometry':
            check['required'] = 'By 85 ft line'
        yield check


def _corridor_height(p, z, row, cam, use):
    section, page = ('§17.704', 425) if cam else ('§17.804', 435)
    note, alt = '', None
    conditional = False
    if use in {'dwelling', 'mixed', 'uncertain residence'}:
        stories, height = row.stories, row.height
        if z == 'MAS-18':
            note = '18 stories and 220 ft require Porter Square PUD approval.'
            if p.get('porter_approved'):
                stories, height = 18, 220
            else:
                alt = (18, 220)
        limits = row.without_active
        if limits:
            active = p.get('active_pct')
            primary = _primary(p.get('street'), cam)
            if any(_primary(name, cam) for name in p.get('faces', {})):
                primary = True
            history = p.get('primary_20260427')
            proximity = p.get('within50')
            applies = primary or history or proximity
            detail = ('Check active uses in the interior ground floor within 50 ft of a primary street. '
                      'Check frontage on April 27, 2026, later splits, special permits and AHO status.')
            exceeds = (p.get('stories') or 0) > limits[0] or (p.get('height') or 0) > limits[1] + flood_bonus(p)
            exempt = p.get('aho') or p.get('active_approved') or (primary is False and not p.get('corner')
                                      and history is False and proximity is False)
            status = 'review'
            if exempt:
                status = 'info'
            elif not exceeds and p.get('height') and p.get('stories'):
                status = 'info'
            elif applies and active is not None and exceeds:
                status = 'pass' if active >= 60 else 'review'
            if not exempt and active is not None and active < 60 and (primary or history):
                stories, height = limits
                alt = None
            elif status == 'review' and exceeds:
                conditional = True
            yield _result('active', 'Active ground floor', status,
                          f'{_num(active)}%' if active is not None else '',
                          f'60% above {limits[0]} stories or {limits[1]} ft',
                          detail, section + '.2.1', page)
        trigger = (6, 75) if cam else (7, 85)
        if row.stories > trigger[0]:
            if ((p.get('stories') or 0) > trigger[0] or
                    (p.get('height') or 0) > trigger[1] + flood_bonus(p)):
                yield _result('corridor-housing', 'Housing condition for extra height',
                              'pass' if p.get('inclusionary_compliant') else 'review',
                              '', f'Over {trigger[0]} stories or {trigger[1]} ft',
                              'Check §11.203 compliance on residential portions even for a small project.',
                              section + '.2.2', page)
                if p.get('inclusionary_compliant') is False:
                    if trigger[0] < stories:
                        stories, height = trigger
                        alt = None
                elif not p.get('inclusionary_compliant'):
                    conditional = True
    elif use == 'religious':
        stories, height = (6, 75) if cam or z == 'MAS-6' else (8, 100)
    elif cam:
        stories, height = (4, 45) if z == 'CAM-10' or use in {'dorm', 'possible dorm'} else (3, 35)
    else:
        stories, height = (5, 55) if 'PUD-POR' in p.get('pud', ()) else (4, 45)
        if p.get('institutional_overlay') and p.get('institutional'):
            stories, height = 6, 60
    if use in {'dwelling', 'mixed', 'uncertain residence'} and row.without_active:
        note = ('Table ceiling. Check active-use conditions for residential floors. ' + note).strip()
    for check in _height_checks(p, z, stories, height, section + '.3', page + 1, alt, note):
        if conditional and check['status'] == 'pass':
            check['status'] = 'review'
        yield check
    if use == 'mixed':
        n = 45 if not cam or z == 'CAM-10' else 35
        if not cam and 'PUD-POR' in p.get('pud', ()):
            n = 55
        yield _result('mixed-dimensions', 'Nonresidential portion', 'review', '',
                      f'{n} ft, {n // 10} stories',
                      'Locate the highest nonresidential floor and check any dormitory or '
                      'institutional exception. The overall height does not identify the uses by floor.',
                      section + '.3 · §5.23.3', page + 1)


def _corridor(p, z, use):
    cam = z.startswith('CAM')
    row = CORRIDOR[z]
    section, page = ('§17.705', 428) if cam else ('§17.805', 438)
    yield from _corridor_yards(p, z, row, cam)
    yield from _corridor_height(p, z, row, cam, use)
    yield _far(p, z, use)
    if z not in {'CAM-6', 'MAS-6'} and (not p.get('height') or p['height'] > 75 + flood_bonus(p)):
        if cam:
            detail = ('Cambridge, Hampshire or Prospect require 14 ft above 75 ft and 44 ft above '
                      '100 ft. Other primary streets require 14 ft above 100 ft. ')
            detail += ('Secondary streets require 10 ft above 100 ft.' if z == 'CAM-10' else
                       'Secondary streets require 12 then 32 ft. Allow 15 ft at Residence boundaries above 75 ft.')
        else:
            detail = ('Above 100 ft allow 13 ft on primary streets and 12 ft on others. '
                      'At Residence boundaries allow 15 ft above 75 ft and 25 ft above 100 ft.')
        target = 'Check upper floors'
        if p.get('street') and p.get('height'):
            street, boundary, cap = upper_standards(z, p['street'], p['height'], flood_bonus(p))
            if street:
                target = f'{street} ft from {p["street"]}'
            elif boundary:
                target = f'{boundary} ft from Residence line'
            elif cap:
                target = '15,000 ft² per floor'
        yield _result('stepbacks', 'Upper floors', 'review', _ft(p.get('height')), target, detail +
                      ' Cap each floor above 100 ft at 15,000 ft².'
                      ' Check each contiguous floor, flood adjustments and primary-street projections.',
                      section + '.3', page)
    if (p.get('wall_front') or 0) > 200:
        yield _result('length', 'Street-facing length', 'review', _ft(p['wall_front']),
                      '200 ft unbroken',
                      'A building longer than 200 ft along the street needs a recess at least '
                      '15 ft wide and 15 ft deep. Check each building separately.',
                      section + '.4.2', page)
    yield _result('corridor-design', 'Street frontage design', 'review', '', 'Site plan',
                  'Check 20% clear glass on public façades, 30% on nonresidential portions. '
                  'On primary streets check the 15 ft ground story, openings every 25 ft and '
                  '50% glass between 2 and 10 ft for nonresidential uses. Verify exemptions.',
                  section + '.4.4–8', page + 1)
    if not cam and 'PUD-POR' in p.get('pud', ()):
        yield _result('porter', 'Porter Square plan', 'review', '', '25,000 ft² minimum',
                      'Only an approved PUD can pool lots. Check at least 20% public or publicly '
                      'beneficial space, retail FAR 0.5, multifamily FAR 3 and the anchor store. '
                      'Site standards depend on the decision.', '§17.808.3', 442)


def _base(p, z, use):
    d = BASE[z]
    home = use in {'dwelling', 'religious', 'mixed', 'uncertain residence'}
    if home and z == 'OS':
        yield _result('dimensions', 'Building dimensions', 'review', '', 'Check use',
                      'Open Space has no residential or religious dimensional row. Verify permitted uses.',
                      'Table 5-1 · §5.35', 105)
        return
    yield from _base_height(p, z, use)
    yield _far(p, z, use)
    if home:
        yield _res_front(p, z, d.front, use in {'dwelling', 'mixed'})
        for key in ('side', 'rear'):
            yield _res_interior(p, z, key, d.other)
    else:
        for key in YARDS:
            yield _nonres_yard(p, z, key)
        if 'C-2B' in (p.get('zones') or [z]):
            yards = p.get('yard_count') or 4
            yield _result('green-yards', 'Landscaped yards', 'review', '',
                          f'{max(2, (yards+1)//2)} green yards',
                          'Check setbacks above and below grade, tree and shrub screening, '
                          '25% hardscape cap and access widths. Count half the yards rounded '
                          'up when there are more than four. Applies across split lots.',
                          '§5.40(11)', 107)
        if p.get('use') == 'Education':
            yield _result('school', 'Municipal school exception', 'review', '', 'Confirm K–8',
                          'For changes to existing municipal K–8 schools check §5.54 for open '
                          'space protection, existing floor area and modified yards and height.',
                          '§5.54', 114)
    if use == 'mixed':
        yield _result('mixed-dimensions', 'Mixed building', 'review', '',
                      f'{d.nonres_height} ft nonresidential',
                      'The residential story limit governs the whole building. Locate the upper '
                      'edge of the nonresidential floors, and check each wall by use. The main '
                      'yard rows show only the residential case.', '§5.23.3(c)', 92)


def _checks(p, z, use):
    yield _frontage(p)
    if z not in BASE and z not in CORRIDOR:
        yield _result('dimensions', 'District dimensions', 'review', z, 'District plan',
                      'Check the separate district controls and any approved plan before '
                      'choosing building limits.', '§§3.11, 5.11', 87)
        return
    yield _result('minimums', 'Lot size and width', 'info', _ft(p.get('width')) + ' wide'
                  if p.get('width') else '', 'No base minimum',
                  'No general minimum lot area, width or area per home. Frontage, open space '
                  'and specific height options have their own tests.', '§5.21.1 · Table 5-1', 88)
    yield from _open(p, z)
    if not p.get('built'):
        yield _result('dimensions', 'Building dimensions', 'review', 'No main footprint', '',
                      'Confirm a main building or specify a project before checking yards, '
                      'floor area, stories and height.', '§5.11', 87)
        return
    if use == 'unknown':
        if z in BASE and z != 'OS':
            d = BASE[z]
            limits = f'{d.height} ft residential · {d.nonres_height} ft other'
            note = 'Religious uses follow the residential column. Confirm the use and any special rules.'
            cite, page = '§5.23.3 · Table 5-1', _base_page(z)
        else:
            limits = 'Identify use'
            note = 'Confirm occupancy before selecting a dimensional row.'
            cite, page = '§5.23.3', 91
        yield _result('dimensions', 'Building dimensions', 'review', _ft(p.get('height')),
                      limits, note, cite, page)
        return
    if use in {'possible dorm', 'uncertain residence'}:
        yield _result('dimension-use', 'Which limits apply?', 'review', p.get('use', ''),
                      'Confirm occupancy', 'Education housing may be a dormitory, fraternity '
                      'or apartments. Assisted living may have special rules. The comparisons '
                      'below assume the indicated use provisionally.', '§§4.31, 5.23.3', 91)
    if z in BASE:
        yield from _base(p, z, use)
    else:
        yield from _corridor(p, z, use)
    yield from _split_far(p, use)
    if p.get('count', 1) > 1 and use in {'other', 'dorm', 'religious', 'possible dorm'}:
        yield _spacing(p)


def evaluate(p):
    """Return independent comparisons in the shared parcel report schema."""
    z = p.get('dimension_zone') or p['zone']
    use = _category(p)
    results = []
    for r in _checks(p, z, use):
        key = r['key']
        if key == 'front' and len(p.get('faces', {})) > 1:
            r['detail'] += ' ' + ', '.join(f'{n} {_ft(d)}' for n, d in sorted(p['faces'].items())) + '.'
        if key != 'frontage':
            uncertain = (p.get('crosses') or use in {'possible dorm', 'uncertain residence'}
                         or (key in YARDS and p.get('irregular')))
            if z != p['zone']:
                r['detail'] = f'{z} comparison only. Check special district changes. ' + r['detail']
                uncertain = True
            if use == 'mixed' and key in YARDS:
                uncertain = True
            if uncertain and r['status'] in {'flag', 'pass'}:
                r['status'] = 'review'
        results.append(r)
    return results
