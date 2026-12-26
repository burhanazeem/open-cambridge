"""Reproduce Walk's commercial illustration index from the existing public snapshot."""
import argparse
import csv
import gzip
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = 'cambridge-2026-12-23'


def read(name):
    with (ROOT / name).open(newline='') as f:
        return list(csv.DictReader(f))


def relevant(p):
    return (p['cdd_general_use'] in ('Commercial', 'Mixed Use', 'Industrial')
            or p['cdd_use_category'] == 'Residential with Ground Floor Commercial'
            or p['cdd_use_code'] in ('336', '342'))


def kind(p, permit):
    code = p['cdd_use_code']
    use = p['cdd_use_category']
    if code == '336':
        return 'garage'
    if code in ('330', '332', '334'):
        return 'service'
    if code == '341':
        return 'bank'
    if code == '316' or use == 'Industrial':
        return 'industrial'
    if use.startswith('Office/R&D'):
        return 'lab'
    if use == 'Hotel':
        return 'hotel'
    if use in ('Office', 'Health'):
        return 'office'
    if p['cdd_general_use'] == 'Mixed Use' or use == 'Residential with Ground Floor Commercial':
        return 'mixed'
    if code == '326' or (permit and code in ('325', '327')):
        return 'food'
    return 'retail'


def select():
    if json.loads((ROOT / 'layers/catalog.json').read_text())['snapshot'] != SNAPSHOT:
        raise ValueError('Recheck commercial crosswalk for new snapshot')
    with gzip.open(ROOT / 'walk/sites.dat') as f:
        data = json.load(f)
    parcels = {p['parcel_globalid']: p for p in read('data/cambridge-parcels-fy2027.csv')}
    overlaps = defaultdict(list)
    for o in read('data/building-parcel-overlaps.csv'):
        if o['type'] == 'BLDG':
            overlaps[int(o['source_row'])].append(o)
    permits = defaultdict(list)
    for v in json.loads((ROOT / 'data/storefronts.json').read_text())['places']:
        if v['row'] and v['lot']:
            permits[(v['row'], v['lot'])].append([v['id'], v['issued']])
    for b in data['B']:
        if b[2] != 'BLDG' or not b[5]:
            continue
        row = b[4]
        parts = overlaps[row]
        linked = [(parcels[o['parcel_globalid']], float(o['footprint_share_pct'])) for o in parts]
        share = sum(pct for p, pct in linked if relevant(p))
        if share <= 0:
            continue
        expected = sorted((data['P'][idx][2], pct) for idx, pct in b[5])
        found = sorted((p['loc_id'], round(pct, 4)) for p, pct in linked)
        if (any(o['building_id'] != b[0] for o in parts) or len(found) != len(expected)
                or any(a != c or abs(v - w) > .00011 for (a, v), (c, w) in zip(expected, found))):
            raise ValueError(f'Footprint crosswalk changed on row {row}')
        lot = data['P'][b[5][0][0]][2]
        p, pct = next((p, v) for p, v in linked if p['loc_id'] == lot)
        eligible = share > 50 and relevant(p) and p['cdd_land_use_join'] == 'unique_ml'
        food = permits[row, lot] if pct >= 85 else []
        yield dict(row=row, id=b[0], lot=lot, gid=p['parcel_globalid'], share=round(share, 6),
                   use=p['cdd_use_category'], code=p['cdd_use_code'], eligible=eligible,
                   kind=kind(p, food) if eligible else None, food=food,
                   links=[[q['parcel_globalid'], v] for q, v in linked])


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--audit', type=Path)
    args = ap.parse_args()
    screened = list(select())
    rows = [[v['row'], v['id'], v['kind'], v['code'], int(bool(v['food']))] for v in screened if v['eligible']]
    path = Path(__file__).with_suffix('.json')
    output = '[\n' + ',\n'.join(json.dumps(r, separators=(',', ':')) for r in rows) + '\n]\n'
    if args.check:
        if output != path.read_text():
            raise ValueError('Run python3 viewer/commercial.py')
    else:
        path.write_text(output)
    if args.audit:
        args.audit.write_text(json.dumps(screened, separators=(',', ':')) + '\n')
    print(len(screened), 'screened,', len(rows), 'eligible,', sum(r[4] for r in rows), 'with food permits')


if __name__ == '__main__':
    main()
