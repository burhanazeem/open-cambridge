"""Materialize a public review index without inferring any building changes."""
import argparse
import csv
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "verify" / "buildings.json"
sys.path.insert(0, str(ROOT))
import addresses as master
def sha(p):
    return hashlib.sha256((ROOT / p).read_bytes()).hexdigest()

def read_csv(p, key):
    out = {}
    with (ROOT / p).open(encoding="utf-8-sig",newline="") as f:
        for r in csv.DictReader(f):
            i=int(r[key])
            if i in out: raise ValueError(f"Duplicate row {i} in {p}")
            out[i]=r
    return out

def build():
    details = 'data/building-detail.csv'
    dates = 'data/building-dates.csv'
    models = 'walk/tiles/models.csv'
    notes = 'walk/tiles/observations.json'
    events = 'data/site-history.json'
    profiles = 'data/assessment-notes.json'
    d=read_csv(details,'building_row')
    t=read_csv(dates,'building_row')
    m=read_csv(models,'row')
    obs=json.loads((ROOT / notes).read_text())
    verified={}
    notes_by_row={}
    event_rows=json.loads((ROOT/events).read_text())
    profile_rows=json.loads((ROOT/profiles).read_text())
    for e in event_rows + profile_rows:
        i=e['row']
        if (e['parcel'],e['address'],e['building']) != (d[i]['loc_id'],d[i]['address'],d[i]['building_id']):
            raise ValueError(f"Recheck historic claim for {i}")
        date=e['roll'] if e['kind']=='Assessment' else e['event_date']
        if not date or not e['source'].startswith('https://') or not e['checked']:
            raise ValueError(f"Incomplete source at {i}")
        if e['kind']=='Assessment' and ('event_date' in e or not date.startswith('FY')):
            raise ValueError(f"Assessment date incorrectly labeled at {i}")
        verified.setdefault(i,[]).append([e['kind'],e['source'],e['checked']])
        notes_by_row.setdefault(i,[]).append({k:v for k,v in e.items() if k not in ('parcel','address','building','row')})
    for key, note in obs.items():
        verified.setdefault(int(key),[]).append([note['name'],note['source'],note['reviewed']])
    bridge = 'examples/amendment-bridge/matches.csv'
    demo = {}
    with (ROOT / bridge).open(encoding="utf-8",newline="") as f:
        for rec in csv.DictReader(f):
            if rec['status']!='matched':continue
            i=int(rec['building_row'])
            if i in demo or (rec['building_id'],rec['loc_id'],rec['map_lot'])!=(t[i]['building_id'],t[i]['primary_loc_id'],t[i]['map_lot']):
                raise ValueError(f"Recheck demo link at {i}")
            demo[i]=rec['demo_url']
    city, parcels = 'data/addresses.csv', 'data/cambridge-parcels-fy2027.csv'
    inputs={path:sha(path) for path in [details,dates,models,notes,events,profiles,bridge,city,parcels]}
    cols=['row','building','street','address','parcel','map_lot','model_date','method','wall','flags','sources','demo']
    rows=[]
    for i,r in t.items():
        if r['kind']!='BLDG':continue
        a=d[i]
        if (a['feature_type'],a['building_id'],a['loc_id'],a['mesh_date'])!=('BLDG',r['building_id'],r['primary_loc_id'],r['model_source_date']):
            raise ValueError(f"Layer mismatch at {i}")
        if (i in m)!=bool(a['mesh_date']) or (i in m and m[i]['date']!=a['mesh_date']):
            raise ValueError(f"Model date mismatch at {i}")
        flags=set(filter(None,r['review_flags'].split('|')))
        if a['address_kind']!='numbered':flags.add('unnumbered')
        if m.get(i,{}).get('method')=='overlap':flags.add('spatial_only')
        if a['main_on_parcel']=='0' and a['loc_id']:flags.add('secondary')
        if a['mesh_date'].startswith('2010'):flags.add('from_2010')
        if not a['wall_family']:flags.add('no_wall')
        if 'later_project_completion' in flags or 'later_assessor_year' in flags:flags.add('later_date')
        rows.append([i,a['building_id'],a['street'],a['address'],a['loc_id'],r['map_lot'],a['mesh_date'],
                     m.get(i,{}).get('method',''),a['wall_family'],sorted(flags),verified.get(i,[]),demo.get(i,'')])
    if len(rows)!=sum(a['feature_type']=='BLDG' for a in d.values()):raise ValueError("Missing footprint")
    linked,_,_=master.link(master.rows(ROOT/city), master.rows(ROOT/parcels))
    lots={}
    for label, loc, _building in linked:
        lots.setdefault(loc, [])
        if label not in lots[loc]: lots[loc].append(label)
    used={row[4] for row in rows if row[4]}
    city_addresses={loc:sorted(lots[loc]) for loc in sorted(used) if loc in lots}
    return dict(columns=cols,inputs=inputs,rows=rows,notes=notes_by_row,addresses=city_addresses)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    result=build()
    encoded=json.dumps(result,separators=(',',':'),ensure_ascii=False)+'\n'
    if args.check:
        if OUT.read_text()!=encoded:raise SystemExit("Regenerate verify/buildings.json")
    else:OUT.write_text(encoded)
    print(len(result['rows']),"building footprints,",sum(bool(r[-2]) for r in result['rows']),"with individual sources.")
