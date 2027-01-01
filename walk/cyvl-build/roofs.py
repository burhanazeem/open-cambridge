"""Ground and roof heights from the City's footprint file, one pair per row, for light.py. usage: roofs.py /path/to/open-cambridge"""
import zipfile,struct,json,sys
z=zipfile.ZipFile(sys.argv[1]+'/sources/BASEMAP_Buildings.shp.zip'); n=[x for x in z.namelist() if x.endswith('.dbf')][0]; b=z.read(n); N,hl,rl=struct.unpack('<IHH',b[4:12]); f=[]; o=32; p=1
while b[o]!=13: nm=b[o:o+11].split(b'\0')[0].decode(); f.append((nm,p,b[o+16])); p+=b[o+16]; o+=32
R=[{a:b[hl+r*rl:hl+(r+1)*rl][s:s+l].decode('latin1').strip() for a,s,l in f} for r in range(N)]
bad=[s[0] for s in json.load(open('sites.json')) if s and R[s[4]-1]['BldgID']!=s[0]]; print('rows',N,'ids that differ from sites.json',len(bad))
json.dump([[float(r['ELEV_GL'] or 0),float(r['TOP_GL'] or 0)] for r in R],open('roofs.json','w'))
