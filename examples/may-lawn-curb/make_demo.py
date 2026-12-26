"""Generate an offline HTML artifact from the pinned fixture and source files."""
import hashlib,json,re
from pathlib import Path
D=Path(__file__).resolve().parent
names={'map':'map.json','markings':'markings.json','scenario':'scenario.json','native':'native-receipt.json'}
raw={k:(D/f).read_text() for k,f in names.items()}
hashes={k:hashlib.sha256(v.encode()).hexdigest() for k,v in raw.items()}
payload=json.dumps({'hashes':hashes,'raw':raw},separators=(',',':')).replace('<','\\u003c')
checker=re.sub(r'^export ','',(D/'checker.mjs').read_text(),flags=re.MULTILINE)
html=(D/'template.html').read_text().replace('__PAYLOAD__',payload).replace('__CHECKER__',checker).replace('__VIEWER__',(D/'viewer.js').read_text())
(D/'index.html').write_text(html)
print(hashes)
