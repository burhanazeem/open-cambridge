"""Westbound course following connected Cambridge GIS centerlines in walk/streets.json.gz."""
from pathlib import Path
import json, gzip
ROOT = Path(__file__).resolve().parent
SEGMENTS = [2595,2083,2477,2076,1902,868,869,1904,1903,1906,2080,870,936,2498,2497,2492,1867,874,2141,1196,222,770,223,682,2087,684,771,772,773,774]
def centerline(streets):
    line = []
    for i in SEGMENTS:
        name, p, _, a, b = streets['paths'][i]
        assert name == 'Memorial Dr' and (not line or line[-1] == p[:2])
        line.extend([p[j:j+2] for j in range(2 if line else 0,len(p),2)])
    return [[x/10,y/10] for x,y in line]
if __name__ == '__main__':
    city = json.load(gzip.open(ROOT/'streets.json.gz'))
    line = centerline(city)
    (ROOT/'memorial-route.json').write_text(json.dumps(line,separators=(',',':'))+'\n')
