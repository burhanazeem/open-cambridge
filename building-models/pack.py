#!/usr/bin/env python3
"""Step 8. Put the finished files in one folder. No AI.

  python pack.py building-models/work/9544 [--to FOLDER]

The folder gets the .glb, viewer.html (works offline), record.json and the review pictures. compare.png and zoom.png
contain the assessor photo, so they stay in the work folder unless you add --with-photo.
"""

import argparse, base64, hashlib, json, pickle, shutil, urllib.request
from pathlib import Path
import numpy as np
import made

LIBS = [
    (
        "https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js",
        "f34446bf875b5fb0dcd93819ffe1d9e182d46634ee855f5d904c6c4ac7cdbc95",
    ),
    (
        "https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js",
        "b4c6e53f98538535b11fd6655627d47fb5877b3ad972568bff0a7026c4b6d5c4",
    ),
]
SOURCE = dict(
    laser=("#3b78b5", "Laser scan"),
    photo=("#4a9a62", "Photo"),
    record=("#8f8f3a", "City record"),
    reported=("#8a5cc0", "Reported by a person"),
    guess=("#e07a4a", "Guess"),
)


def lib(url, sha):
    f = Path.home() / ".cache/open-cambridge" / sha[:16]
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(urllib.request.urlopen(url, timeout=60).read())
    b = f.read_bytes()
    if hashlib.sha256(b).hexdigest() != sha:
        f.unlink()
        raise SystemExit(f"Unexpected content from {url}")
    return b.decode()


def record(d):
    """Everything needed to rebuild and check the model. Contains no photo, no owner data and no camera metadata."""
    facts, spec = (json.load(open(d / f)) for f in ("facts.json", "spec.json"))
    chk = json.load(open(d / "check.json"))
    sol = json.load(open(d / "solved.json"))
    return dict(
        address=facts["address"],
        snapshot="cambridge-2026-12-23",
        row=facts["row"],
        lot=facts["lot"],
        building_id=facts["building_id"],
        units="US survey feet",
        frame=facts["frame"],
        checked=facts["checked"],
        sources=dict(
            laser=facts["laser"],
            photos=[{k: p[k] for k in ("file", "url", "taken", "server_date")} for p in facts["photos"]],
            sketches=[s["url"] for s in facts["sketches"]],
            assessor=[
                dict(
                    url=f"https://www.cambridgema.gov/propertydatabase/{r['pid']}",
                    exterior=r["exterior"],
                    areas=r["areas"],
                )
                for r in facts["assessor"]
            ],
        ),
        made_with=made.made_with(d),
        check=chk,
        gate={k: v for k, v in made.load(d / "gate.json").items() if k in ("pass", "why")},
        cameras=sol["cameras"],
        spec=spec,
    )


def viewer(title, K):
    Y = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]) * 0.3048006
    D = [
        dict(
            n=n,
            e=s,
            c=K["colors"][m],
            g=m == "ground",
            d=base64.b64encode((V @ Y.T)[F].reshape(-1, 3).astype("<f4").tobytes()).decode(),
        )
        for n, m, s, V, F in K["parts"]
    ]
    used = [k for k in SOURCE if any(p["e"] == k for p in D)]
    key = "".join(f'<i style="background:{SOURCE[k][0]}"></i>{SOURCE[k][1]}<br>' for k in used)
    esc = title.replace("&", "&amp;").replace("<", "&lt;")
    return (
        """<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>TITLE</title><style>body{margin:0;overflow:hidden;font:14px system-ui;background:#e9edf0;color:#222}#p{position:fixed;left:12px;top:12px;background:#fffd;padding:10px 12px;border-radius:8px;max-width:250px}button{font:inherit;margin:6px 6px 0 0;padding:5px 9px}i{display:inline-block;width:11px;height:11px;margin-right:6px}#k{margin-top:8px;display:none;line-height:1.6}#t{margin-top:6px;color:#555;min-height:18px}</style><div id="p"><b>TITLE</b><br>Drag to turn, scroll to zoom.<br><button id="m">Show sources</button><div id="k">KEY</div><div id="t"></div></div><script>LIB0</script><script>LIB1</script><script>
const D=DATA,E=COLORS;const r=new THREE.WebGLRenderer({antialias:true});r.shadowMap.enabled=true;document.body.appendChild(r.domElement);const s=new THREE.Scene();s.background=new THREE.Color('#e9edf0');s.add(new THREE.HemisphereLight('#fff','#8a8a80',.75));
const B=new THREE.Box3(),M=D.map(p=>{const a=Uint8Array.from(atob(p.d),q=>q.charCodeAt(0)),b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.BufferAttribute(new Float32Array(a.buffer),3));b.computeVertexNormals();const m=new THREE.Mesh(b,new THREE.MeshLambertMaterial({color:p.c}));m.castShadow=m.receiveShadow=true;m.userData=p;s.add(m);if(!p.g)B.expandByObject(m);return m});
const C=B.getCenter(new THREE.Vector3()),R0=B.getSize(new THREE.Vector3()).length()/2,c=new THREE.PerspectiveCamera(42,1,.1,R0*20),o=new THREE.OrbitControls(c,r.domElement);o.target.copy(C);c.position.set(C.x-R0*1.7,C.y+R0*.7,C.z-R0*1.5);o.maxPolarAngle=1.56;
const l=new THREE.DirectionalLight('#fff',.75);l.position.set(C.x-R0*1.5,C.y+R0*2,C.z-R0);l.target.position.copy(C);s.add(l.target);l.castShadow=true;l.shadow.mapSize.set(4096,4096);Object.assign(l.shadow.camera,{left:-R0*1.4,right:R0*1.4,top:R0*1.4,bottom:-R0*1.4,far:R0*6});l.shadow.normalBias=.03;l.shadow.bias=-.0006;s.add(l);
let e=false;document.getElementById('m').onclick=x=>{e=!e;M.forEach(m=>m.material.color.set(e&&!m.userData.g?E[m.userData.e]:m.userData.c));document.getElementById('k').style.display=e?'block':'none';x.target.textContent=e?'Show colors':'Show sources'};
const R=new THREE.Raycaster();r.domElement.addEventListener('pointermove',v=>{R.setFromCamera(new THREE.Vector2(v.clientX/innerWidth*2-1,1-v.clientY/innerHeight*2),c);const h=R.intersectObjects(M)[0];document.getElementById('t').textContent=h?h.object.userData.n+' ('+h.object.userData.e+')':''});const z=()=>{r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(innerWidth,innerHeight);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()};addEventListener('resize',z);z();(function f(){requestAnimationFrame(f);o.update();r.render(s,c)})();</script></html>""".replace(
            "TITLE", esc
        )
        .replace("KEY", key)
        .replace("=DATA,", "=" + json.dumps(D).replace("<", "\\u003c") + ",", 1)
        .replace("=COLORS;", "=" + json.dumps({k: v[0] for k, v in SOURCE.items()}) + ";", 1)
        .replace("LIB0", lib(*LIBS[0]), 1)
        .replace("LIB1", lib(*LIBS[1]), 1)
    )


def main(d, to=None, with_photo=False):
    d = Path(d)
    K = pickle.load(open(d / "parts.pkl", "rb"))
    rec = record(d)
    to = Path(to).expanduser() if to else d / "package"
    to.mkdir(parents=True, exist_ok=True)
    json.dump(rec, open(to / "record.json", "w"), indent=1)
    (to / "viewer.html").write_text(viewer(rec["address"], K))
    for f in ["model.glb", "views.png", "before-after.png"] + (
        ["compare.png"] if with_photo else []
    ):
        if (d / f).exists():
            shutil.copy(d / f, to / f)
    print("packaged in", to.resolve())


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("dir")
    a.add_argument("--to")
    a.add_argument("--with-photo", action="store_true")
    a = a.parse_args()
    main(a.dir, a.to, a.with_photo)
