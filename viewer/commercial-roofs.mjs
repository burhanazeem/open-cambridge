// View-only rooftop equipment. The archived City outlines constrain the
// plan, while the selected Walk triangle plane determines the support.
// See commercial-roofs.md for dates, overlap checks and dimensional limits.
import * as T from "three";
import { shadeArchitecture } from "./architecture.js";
import survey from "./commercial-roofs.json" with { type: "json" };

const material = shadeArchitecture(new T.MeshLambertMaterial());
material.userData.shared = true;
const curb = 0x545f61, vent = 0x303a3e, gasket = 0x232d34, rim = 0xc9cdc5;
const enamel = [0xadb4ae, 0x919d9d, 0xb5b2a6, 0xa7aaa4];
const cells = [0x263d5c, 0x2a4465, 0x23384d, 0x324e69];

// A district can own the walls while the City mesh still supplies the roof.
// A different height or a suspended structure invalidates the fitted plane.
export function useCityRoof(b, design) {
  return !!b.business && !(design?.height || design?.peak || design?.supported || design?.soffit);
}

// No geometry or materials are cached per building. Each block gets at
// most two draws, one for rectilinear pieces and one for circular fans.
export function commercialRoofs(group) {
  const boxes = [], drums = [], tint = new T.Color();
  function building(b, shape, size, distance, waterfront = false) {
    const host = survey[b[4]];
    if (!host || !b.business || b.sharedSite || b[2] !== "BLDG" ||
        b[0] !== host[0] || b[6]?.[3] !== host[1] || distance >= 240 ||
        (!waterfront && (!(shape?.vertices instanceof Float32Array) || !(shape.index instanceof Uint32Array)))) return null;
    // The optional fourth field indexes only rectangles independently
    // validated on the Memorial Drive mesh as well as the City mesh.
    const fits = waterfront ? host[3]?.map(i => host[2][i]) : host[2];
    if (!fits?.length) return null;
    const counts = { fans: 0, generators: 0, housings: 0, arrays: 0, modules: 0 };
    const fine = distance < ((globalThis.innerWidth ?? 1024) < 700 ? 88 : 145);
    for (const [kind, id, x, y, milliradians, length, breadth, level, rise] of fits) {
      const z = level/100, w = length/10, d = breadth/10, h = rise/10;
      if (z > size.h + .01) continue;
      const a = milliradians/1000, c = Math.cos(a), s = Math.sin(a);
      // u follows the long axis, v points to the right. Let the curb
      // penetrate the surface slightly to absorb hundredth-foot rounding.
      function part(u, v, bottom, top, width, depth, color, batch = boxes, angle = a) {
        batch.push([b[4], kind ? id : -id, x/10 + c*u + s*v, y/10 + s*u - c*v,
          z + (top+bottom)/2, width, top-bottom, depth, color, angle]);
      }
      if (kind === 0) {
        counts.arrays++;
        // Module subdivisions are illustrative. The City recorded banks.
        const nx = Math.max(1, Math.round(w/5.45)), ny = Math.max(1, Math.round(d/3.25));
        const dx = w/nx, dy = d/ny;
        const gap = Math.min(.12, dx*.08, dy*.08);
        if (h > .4) {
          for (const side of [-1,1]) part(0, side*d*.34, -.04, h-.12, w*.95, .13, curb);
        }
        part(0, 0, h > .4 ? h-.15 : -.04, h-.065, w, d, rim);
        for (let i=0; i<nx; i++) for (let j=0; j<ny; j++) {
          part((i+.5)*dx-w/2, (j+.5)*dy-d/2, h-.08, h, dx-gap, dy-gap, cells[(i+3*j+id)%4]);
          counts.modules++;
        }
        continue;
      }

      const fan = kind === 1, generator = kind === 2, raised = h > .4;
      if (fan) counts.fans++;
      else if (generator) counts.generators++;
      else counts.housings++;
      const body = generator ? 0x899c8e : enamel[id%4];
      if (raised) {
        part(0, 0, -.04, .18*h, w*.97, d*.97, curb);
        part(0, 0, .125*h, .89*h, w*.96, d*.96, body);
        if (d > 1.4 && h > 1.2) {
          for (const side of [-1, 1]) {
            // Keep each louver attached even on a wide housing.
            part(0, side*(d*.48-.01), h*.25, h*.73, w*.83, .035, vent);
            if (fine) for (let i=0; i<3; ++i)
              part(0, side*(d*.48+.008), h*(.32+.15*i), h*(.35+.15*i), w*.84, .036, body);
          }
        }
      }
      // A low-relief cover alone is enough for near-coincident survey and
      // mesh heights. Do not stack a second housing on a modeled penthouse.
      const lid = fan ? h - (raised ? .12 : .095) : h;
      part(0, 0, raised ? Math.min(.86*h, lid-.08) : -.04, lid, w, d, rim);
      if (fan) {
        const n = Math.max(1, Math.min(5, Math.round(w/d))), pitch = w/n;
        const diameter = Math.min(d,pitch)*.79;
        for (let i=0; i<n; ++i) {
          const u = (i+.5)*pitch-w/2;
          part(u, 0, lid-.03, h-.035, diameter, diameter, gasket, drums);
          if (fine && diameter > 1.3) {
            for (let j=0; j<3; ++j)
              part(u, 0, h-.05, h-.015, diameter*.88, diameter*.064, curb, boxes, a+id%4+j*Math.PI/3);
            part(u, 0, h-.04, h, diameter*.22, diameter*.22, rim, drums);
          }
        }
      } else if (fine && w > 4) {
        const n = Math.min(8, Math.ceil(w/5));
        for (let i=1; i<n; i++)
          part((i/n-.5)*w, 0, h-.015, h+.038, .07, d*.98, body);
      }
    }
    return counts.fans + counts.generators + counts.housings + counts.arrays ? counts : null;
  }

  function flush() {
    for (const batch of [boxes, drums]) {
      if (!batch.length) continue;
      const round = batch === drums;
      const geo = round ? new T.CylinderGeometry(.5,.5,1,12) : new T.BoxGeometry();
      const mesh = new T.InstancedMesh(geo,material,batch.length);
      const ids = mesh.userData.instances = new Uint32Array(batch.length);
      // Positive numbers refer to mechanicals. Solar rows are negative.
      const features = mesh.userData.rooftopFeatures = new Int32Array(batch.length);
      const m = new T.Matrix4(), scale = new T.Vector3();
      batch.forEach(([row, id, x, y, z, w, h, d, color, angle],i) => {
        ids[i] = row;
        features[i] = id;
        m.makeRotationY(angle).scale(scale.set(w,h,d)).setPosition(x,z,-y);
        mesh.setMatrixAt(i,m);
        mesh.setColorAt(i,tint.setHex(color));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.commercialRoof = true;
      mesh.name = round ? "Commercial rooftop fans" : "Commercial roof equipment";
      group.add(mesh);
      batch.length = 0;
    }
  }
  return { building, flush };
}
