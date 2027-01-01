"""Join the measured fronts in this folder into viewer/measured-fronts.json.
usage: python3 walk/cyvl-build/fronts/build.py [--check]"""
import json,re,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent; OUT=HERE.parents[2]/'viewer/measured-fronts.json'
KINDS={'wall','blocks','panel','window','door','arch','awning','cornice','swag','lamps','post','sign','blade','recess'}
STEPS={'text':(5,8),'rect':(5,6),'line':(6,7),'disc':(4,5),'path':(5,6)}
def art(f,p):
    for s in p['art']:
        lo,hi=STEPS[s[0]]; assert lo<=len(s)-1<=hi,(f['row'],s)
        c=s[{'text':5,'path':5,'disc':4}.get(s[0],5)]; assert re.fullmatch('#[0-9a-f]{6}',c),(f['row'],s)
def check(f):
    assert f['base']>5 or f.get('add'),f['row']
    w=((f['right'][0]-f['left'][0])**2+(f['right'][1]-f['left'][1])**2)**.5
    assert all(re.fullmatch('#[0-9a-f]{6}',c) for k in('brick','stone') for c in f.get(k,[])),f['row']
    for p in f['parts']+f.get('upper',[]):
        assert p['type'] in KINDS,(f['row'],p['type'])
        if 'art' in p: art(f,p)
        if 'at' in p:
            a,b,c,d=p['at']; assert a<b and c<d,(f['row'],p['type'],p['at'])
            assert -2<=a and b<=w+2,(f['row'],w,p['type'],p['at'])
        for k in ('c','trim','sill','box','edge','line','pull','side','floor','ceiling'): assert k not in p or p[k] is None or re.fullmatch('#[0-9a-f]{6}',p[k]),(f['row'],p)
def text():
    fronts=[json.loads(p.read_text()) for p in sorted(HERE.glob('*.json')) if p.name!='sources.json']
    fronts.sort(key=lambda f:(f['row'],f['left']))
    for f in fronts: check(f)
    head={'note':'Drawn from measurements. No photo is included. See walk/cyvl-build/README.md.','credit':'Measured from OpenStreet3D, built by Cyvl and contributors, CC BY-NC 4.0','observed':'October to November 2026'}
    return json.dumps(head,ensure_ascii=False)[:-1]+',"fronts":[\n'+',\n'.join(json.dumps(f,ensure_ascii=False,separators=(',',':')) for f in fronts)+'\n]}\n'
if __name__=='__main__':
    t=text()
    if '--check' in sys.argv: assert OUT.read_text()==t,'Run walk/cyvl-build/fronts/build.py'; print('Measured fronts match.')
    else: OUT.write_text(t); print(OUT.name,len(t)//1024,'KB',t.count('"row"'),'fronts')
