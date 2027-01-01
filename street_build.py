"""Bundle the Open Cambridge walk after atlas.py and the three municipal imports."""
import base64,csv,gzip,json,os,subprocess,hashlib
from pathlib import Path
import re

from layers.observations import exteriors

root=Path(__file__).parent.resolve()
viewer=root/'viewer'
output=root/'walk'


def walk_notes(notes, styles):
    """Only the generated Walk files combine observations and illustration."""
    packed = {}
    for key, style in styles.items():
        if (key not in notes or style.get("name") != notes[key]["name"]
                or style.keys() - {"name", "material", "wall", "trim", "accent"}
                or ("material" in style and style["material"] not in ("brick", "wood", "stucco", "stone", "metal", "glass"))
                or not all(re.fullmatch(r"#[a-fA-F0-9]{6}", style[k])
                           for k in ("wall", "trim", "accent") if k in style)):
            raise ValueError(f"Recheck landmark style at {key}")
    for key, note in notes.items():
        packed[str(key)] = dict(sorted((note | styles.get(key, {})).items()))
    return packed


def bundler():
    """npm installs a shell script and a .cmd beside it. Windows can only start the second."""
    return str(viewer/'node_modules/.bin'/('esbuild.cmd' if os.name == 'nt' else 'esbuild'))

def main():
    if not (root / "atlas.b64").is_file():
        raise SystemExit("Missing atlas.b64. Follow README.md → Rebuild the snapshot. "
                         "Run build.py, buildings.py and atlas.py before street_build.py.")
    atlas=json.loads(gzip.decompress(base64.b64decode((root/'atlas.b64').read_bytes())))
    models={int(r['row']):[r['date'],round(float(r['iou'])*100,1),r['method'],r['tile'],float(r['peak_above_ground_ft'])] for r in csv.DictReader((output/'tiles/models.csv').open(encoding='utf-8'))}
    facades=json.loads((output/'tiles/facades.json').read_text(encoding='utf-8')) if (output/'tiles/facades.json').is_file() else {}
    evidence=json.loads((output/'tiles/facade-evidence.json').read_text(encoding='utf-8'))
    snapshot = json.loads((root/'layers/catalog.json').read_text(encoding='utf-8'))['snapshot']
    identities = {b[4]: (b[0], atlas['p'][b[5][0][0]][16] if b[5] else '')
                  for b in atlas['b'] if b[2] == 'BLDG'}
    notes = exteriors(root/'data/exterior-observations.json', snapshot, identities)
    styles = json.loads((viewer/'landmark-styles.json').read_text(encoding='utf-8'))
    reviews = walk_notes(notes, {int(k): v for k, v in styles.items()})
    (output/'tiles/observations.json').write_text(json.dumps(reviews, indent=2, sort_keys=True) + '\n', newline='\n')
    parcels=[[p[2],p[1],p[16],p[10]/10,p[11]/10,p[3],p[7],p[5],p[12],p[4]] for p in atlas['p']]
    for b in atlas['b']:
        b.extend([models.get(b[4]),facades.get(str(b[4])),evidence.get(str(b[4])),reviews.get(str(b[4]))])
    data=dict(P=parcels,B=atlas['b'],water=atlas['w'])
    (output/'sites.dat').write_bytes(gzip.compress(json.dumps(data,separators=(',',':'),ensure_ascii=False).encode(),compresslevel=6,mtime=0))
    def bundle_worker(name, notices, *flags):
        worker = output/name
        subprocess.run([bundler(), name, '--minify',
                        '--bundle', '--platform=browser', *flags, '--outfile=' + str(worker)], cwd=viewer, check=True)
        notice = '\n\n'.join((viewer/license).read_text(encoding='utf-8').strip() for license in notices)
        worker.write_bytes(('/*! ' + notice + ' */\n').encode() + worker.read_bytes())

    bundle_worker('ground-worker.js', ['THREE-LICENSE'], '--alias:three=three/src/Three.Core.js')
    bundle_worker('tree-worker.js', ['THREE-LICENSE'])
    bundle_worker('finish-worker.js', ['THREE-LICENSE'], '--alias:three=three/src/Three.Core.js')
    bundle_worker('stata-worker.js', ['THREE-LICENSE'], '--alias:three=three/src/Three.Core.js')
    # Only numerical Three classes are needed to generate mesh buffers.
    bundle_worker('building-worker.js', ['THREE-LICENSE', 'EARCUT-LICENSE'],
                  '--alias:three=three/src/Three.Core.js')
    bank = json.loads((output/'memorial-buildings.json').read_bytes())
    # Walk already has the registered tile meshes. Keep the exceptions
    # (extrusions and reviewed studies) intact and reference the rest by row.
    compact = [b[:5]+[None, None, b[7]] if b[4] else b for b in bank]
    cache = gzip.compress(json.dumps(compact, separators=(',', ':')).encode(), compresslevel=6, mtime=0)
    (output/'waterfront.json.gz').write_bytes(cache)
    # Walk's own scripts and page. This step also runs alone, from the files above.
    subprocess.run(['node', str(viewer/'walk-build.mjs')], cwd=root, check=True)
    sites_version = hashlib.sha256((output/'sites.dat').read_bytes()).hexdigest()[:12]
    subprocess.run([bundler(),'traffic.js','--minify','--bundle','--platform=browser','--outfile=../walk/traffic.js'],cwd=viewer,check=True)
    bundle=output/'traffic.js'
    map_version = hashlib.sha256((output/'compact/sites.json.gz').read_bytes()).hexdigest()[:12]
    bundle.write_bytes(bundle.read_bytes().replace(b'@@SITES@@',sites_version.encode()).replace(b'@@SITES_MAP@@',map_version.encode()))
    v=hashlib.sha256((output/'traffic.js').read_bytes()).hexdigest()[:10]
    for page in ('streets.html', 'central-traffic.html'):
        text = (viewer/page).read_text(encoding='utf-8').replace('@@TRAFFIC@@','walk/traffic.js?v='+v)
        (root/page).write_text(text, encoding='utf-8', newline='\n')
    print(len(parcels),len(atlas['b']),len(models),len(facades))
if __name__=='__main__':main()
