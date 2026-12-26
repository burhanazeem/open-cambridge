"""Create dated source and building crosswalks from the pinned local release."""
import csv
from datetime import date
import gzip
import json
from pathlib import Path
import sys

from layers.observations import exteriors

ROOT = Path(__file__).resolve().parent
CHECK = '--check' in sys.argv
WALK = ROOT / 'walk'
DATA = ROOT / 'data'
EDITION = '2026-12-23'
ONLINE = 'https://burhanazeem.github.io/open-cambridge/baseline.html#'
GIS = 'https://www.cambridgema.gov/gis/gisdatadictionary/'
ARCGIS = 'https://gisserver.cambridgema.gov/arcgis/rest/services/Images/'


def output(file, rows):
    import io
    stream = io.StringIO()
    writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    data = stream.getvalue().encode('utf-8')
    if CHECK:
        if data != (DATA / file).read_bytes():
            raise ValueError('Out of date: ' + file)
    else:
        (DATA / file).write_bytes(data)
    print(file, len(rows))


def sources():
    table = []
    def add(name, when, meaning, url, scope='city', digest='', checked=EDITION):
        table.append(dict(layer=name, date=when, date_type=meaning, coverage=scope,
                          checked=checked, source=url, selected_members_sha256=digest))
    for name, when, page in [
        ('Assessing parcels FY2027', '2026-09-29', 'assessing/fy2027/assessing_parcelsfy2027'),
        ('CDD land use FY2027', '2026-07-28', 'cdd/cdd_landusefy2027'),
        ('Base zoning districts', '2026-10-05', 'cdd/cdd_zoningdistricts'),
        ('Zoning overlay districts', '2026-03-02', 'cdd/cdd_zoningoverlaydistricts'),
    ]:
        add(name, when, 'layer revision', GIS + page)
    for group, key in [('street','layers'),('porch','sources'),('furniture','layers')]:
        for item in json.loads((WALK / (group+'-sources.json')).read_text())[key]:
            stamp = item.get('last_modified') or item['city_last_modified']
            date.fromisoformat(stamp)
            add(item['layer'], stamp, 'layer revision', item['metadata'],
                'Hampshire corridor' if group=='furniture' else 'city',
                item['sha256_selected_members'])
    add('Municipal 3D models', '2010-2023', 'per-model source dates in walk/tiles/models.csv',
        'https://www.cambridgema.gov/gis/3d/3ddata')
    add('Property records', 'FY2027', 'fiscal year',
        'https://data.cambridgema.gov/Assessing/Cambridge-Property-Database-FY2016-FY2027/eey2-rv59')
    for year in [1916,1947,1978,2010,2018,2023,2026]:
        ident = {1916:'Bromley_1916',2023:'Bluesky_2023'}.get(year,'Cambridge_'+str(year))
        add(ident, str(year), 'atlas publication' if year==1916 else 'city service year label',
            ARCGIS + ident + '/MapServer', 'city, live request')
    # The citywide street export above already records TRANS_Centerlines.
    # The corridor snapshot keeps hashes of full responses, not selected ZIP members.
    corridor = json.loads((DATA / 'central-transit.json').read_text(encoding='utf-8'))
    for key in ('Intersections', 'Subway_Headhouses', 'Bus_Shelters', 'rail_context'):
        source = corridor['sources'][key]
        if 'aerial_capture' in source:
            stamp = ' and '.join(source['aerial_capture'])
            kind = 'basemap flights'
        elif 'edition' in source:
            stamp, kind = source['edition'], 'layer edition'
        else:
            stamp, kind = source['dictionary_modified'], 'layer revision'
        add(source['layer'], stamp, kind, source['dictionary'],
            'Central Square corridor', checked=corridor['checked'])
    output('source-dates.csv',table)


def building_dates():
    data = json.loads(gzip.decompress((WALK / 'sites.dat').read_bytes()))
    identities = {b[4]: (b[0], data['P'][b[5][0][0]][2] if b[5] else '')
                  for b in data['B'] if b[2] == 'BLDG'}
    observed = exteriors(DATA / 'exterior-observations.json', 'cambridge-' + EDITION, identities)
    models = {int(r['row']):r for r in csv.DictReader((WALK/'tiles'/'models.csv').open())}
    assert len(data['P'])==12920 and len(data['B'])==18234 and len(models)==13567
    rows=[]
    for bid, peak, kind, _, key, lots, mesh, assessment, _, _ in data['B']:
        p = data['P'][lots[0][0]] if lots else None
        model = models.get(key,{})
        built = (assessment or [None]*4)[3] or ''
        site = observed.get(key, {})
        completed = site.get('completed','')
        when = model.get('date','')
        assert bool(when) == bool(mesh)
        flags = []
        if when:
            assert when == mesh[0] and model['building_id']==bid
            y = date.fromisoformat(when).year
            if built and int(built)>y:
                flags.append('later_assessor_year')
            if completed and int(completed)>y:
                flags.append('later_project_completion')
            if peak and abs(peak-mesh[4]) >= 5:
                flags.append('peak_gap_5ft')
        else:
            flags.append('no_model')
        if not lots:
            flags.append('no_parcel')
        elif lots[0][1]<85:
            flags.append('partial_match')
        if len(lots)>1:
            flags.append('multiple_parcels')
        link = ONLINE+'lot='+p[2]+'&row='+str(key)+'&dates=1' if p else ''
        rows.append(dict(building_row=key,building_id=bid,kind=kind,
                         primary_loc_id=p[2] if p else '',map_lot=p[1] if p else '',
                         parcel_share_pct=lots[0][1] if lots else '',
                         footprint_layer_revision='2026-10-28',model_id=model.get('model_id',''),
                         model_source_date=when,model_source=model.get('source',''),
                         assessed_year_built=built,project_completed=completed,
                         review_flags='|'.join(flags),source_checked=site.get('reviewed',''),
                         independent_source=site.get('source',''),inspect=link))
    assert len(set(r['building_row'] for r in rows))==len(rows)
    assert sum(bool(r['independent_source']) for r in rows)==len(observed)
    rows.sort(key=lambda r:r['building_row'])
    output('building-dates.csv',rows)
    conflicts=[r for r in rows if 'later_' in r['review_flags']]
    output('date-review.csv',conflicts)


if __name__ == '__main__':
    sources()
    building_dates()
