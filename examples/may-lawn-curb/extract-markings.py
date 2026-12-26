"""Recreate only the six May Street crosswalk polygons from the exact public archive.
Download separately from https://gis.cambridgema.gov/download/shp/TRAFFIC_PavementMarkings.shp.zip."""
import hashlib,json,sys
from pathlib import Path
from extract import records,HERE
raw=Path(sys.argv[1]).read_bytes(); expected='1d8e2f5962987eb4cf82a86327d2546eeb676d1dede4182897f02600c0fc00fe'
if hashlib.sha256(raw).hexdigest()!=expected:raise ValueError('Pavement marking archive pin changed; review first')
d=json.loads((HERE/'map.json').read_text());origin=d['originUSSurveyFt']
features=[]
for no,a,b,parts in records(raw,'TRAFFIC_PavementMarkings'):
    if not 24527<=no<=24532:continue
    features.append({"sourceRecord":no,"type":a["TYPE"],"grade":a["GRADE"],"partsUSft":[[[x-origin[0],y-origin[1]] for x,y in p]for p in parts]})
assert len(features)==6 and all(f['type']=='PM-CROSSWALK' for f in features)
out={"source":"https://gis.cambridgema.gov/download/shp/TRAFFIC_PavementMarkings.shp.zip","sourceSHA256":expected,"sourceCRS":"NAD83 Massachusetts Mainland US survey feet","originUSft":origin,"cropBBoxUSft":[-100,-100,100,100],"features":features}
(HERE/'markings.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
