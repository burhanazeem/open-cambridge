"""Build the offline Memorial Drive scene from checked-in sources and caches."""
import base64
import gzip
from pathlib import Path
import subprocess

root=Path(__file__).resolve().parent
viewer=root/'viewer'

def build():
    code = subprocess.check_output([str(viewer/'node_modules/.bin/esbuild'),
        'memorial.mjs','--bundle','--format=esm','--minify','--platform=browser',
        '--loader:.glb=binary','--target=es2022'],cwd=viewer)
    credits = ['Open Cambridge · Memorial Drive · independent illustrated time trial',
        'City of Cambridge GIS, 2D source data under PDDL 1.0.',
        'Cambridge GIS 3D collection, including CyberCity 3D and Harvard Planning.',
        'https://github.com/burhanazeem/open-cambridge/blob/main/walk/tiles/models.csv',
        'https://github.com/burhanazeem/open-cambridge/blob/main/walk/MESHES.md',
        'CC0 fastback by Mike C. Fletcher, https://github.com/mcfletch/blender-vehicles',
        'Meshoptimizer, Copyright (C) 2016-2024, by Arseny Kapoulkine, MIT license below.']
    for name in ['LICENSE','viewer/THREE-LICENSE','viewer/EARCUT-LICENSE']:
        credits.append((root/name).read_text())
    page=(viewer/'memorial.html').read_text().replace('@@CREDITS@@','\n'.join(credits))
    blob=base64.b64encode(gzip.compress(code,compresslevel=8,mtime=0)).decode('ascii')
    (root/'memorial.html').write_text(page.replace('@@APP@@',blob))
    print('Standalone page',len(blob)+len(page),'bytes')

if __name__=='__main__':
    build()
