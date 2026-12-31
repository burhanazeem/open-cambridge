// Local detail on Boston's existing terrain. The WebP carries the street
// network to the horizon. A moving window of vectors supplies the curb
// edges, paths and paint within a few blocks, without floating planes.
import * as T from "three";
import { boylstonMarkings } from "./boston-marathon.mjs";

const CELL = 512;
const key = (x, y) => 1024 * x + y;

// Index by the bounds of each stroke including its shoulders. Preserve
// the file order so overlapping roads always have the same priority.
export function streetIndex(rows, start) {
  const tiles = new Map(), bounds = new Int32Array(rows.length*4);
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = start; i < row.length; i += 2) {
      x0 = Math.min(x0, row[i]);
      y0 = Math.min(y0, row[i+1]);
      x1 = Math.max(x1, row[i]);
      y1 = Math.max(y1, row[i+1]);
    }
    bounds.set([x0,y0,x1,y1],index*4);
    for (let x = Math.floor(x0/CELL); x <= Math.floor(x1/CELL); x++)
      for (let y = Math.floor(y0/CELL); y <= Math.floor(y1/CELL); y++) {
        const id = key(x,y);
        if (!tiles.has(id)) tiles.set(id, []);
        tiles.get(id).push(index);
      }
  }
  return (cx, cy, half = 1024) => {
    const out = new Set(), span = half+70;
    for (let i = Math.floor((cx-span)/CELL); i <= Math.floor((cx+span)/CELL); i++)
      for (let j = Math.floor((cy-span)/CELL); j <= Math.floor((cy+span)/CELL); j++) {
        const tile = tiles.get(key(i,j));
        if (!tile) continue;
        for (const index of tile) {
          const k = index*4;
          if (bounds[k] <= cx+span && bounds[k+2] >= cx-span &&
              bounds[k+1] <= cy+span && bounds[k+3] >= cy-span) out.add(index);
        }
      }
    return [...out].sort((a,b)=>a-b).map(i=>rows[i]);
  };
}

function trace(c, path, start) {
  c.moveTo(path[start], path[start+1]);
  for (let i = start+2; i < path.length; i += 2) c.lineTo(path[i], path[i+1]);
}

function stroke(c, ink, width) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.stroke();
}

// A stripe offset from a centerline. Retain the phase around a curve
// and leave intersections clear of through-lane dashes.
export function offset(path, start, end, shift) {
  const out = [];
  let length = 0;
  for (let i = 2; i < path.length; i += 2)
    length += Math.hypot(path[i]-path[i-2], path[i+1]-path[i-1]);
  let from = 0;
  for (let i = 2; i < path.length; i += 2) {
    const x = path[i-2], y = path[i-1], w = path[i]-x, h = path[i+1]-y;
    const span = Math.hypot(w,h);
    if (!span) continue;
    const a = Math.max(0,start-from), b = Math.min(span,length-end-from);
    if (b > a) {
      const u = w/span, v = h/span;
      out.push(x+u*a-v*shift, y+v*a+u*shift, x+u*b-v*shift, y+v*b+u*shift);
    }
    from += span;
  }
  return out;
}

function lanePaint(c, [width, , lanes, start, end, ...line]) {
  const count = Math.abs(lanes);
  if (count < 2) return;
  const separation = Math.min(12,(width-2)/count);
  const stripe = (s, ink, w) => {
    const points = offset(line,start,end,s);
    if (!points.length) return;
    c.beginPath();
    trace(c,points,0);
    stroke(c,ink,w);
  };
  if (lanes < 0) {
    stripe(-.64,"#edc45d",.68);
    stripe(.64,"#edc45d",.68);
  }
  c.setLineDash([10,23]);
  for (let k = 1; k < count; k++) {
    if (lanes < 0 && k*2 === count) continue;
    stripe((k-count/2)*separation,"#edeee5",.73);
  }
  c.setLineDash([]);
}

// Batch equal-width paths together. In Back Bay a patch can contain
// several thousand short front walks, all with the same two finishes.
function byWidth(rows, start, width, c, style) {
  const buckets = new Map();
  for (const row of rows) {
    const w = width(row);
    if (!w) continue;
    if (!buckets.has(w)) buckets.set(w, []);
    buckets.get(w).push(row);
  }
  for (const [w, rows] of buckets) {
    c.beginPath();
    for (const path of rows) trace(c,path,start);
    style(w);
  }
}

export function drawStreets(c, roads, paths, crossings, grounds = []) {
  c.lineJoin = "round";
  c.lineCap = "round";
  byWidth(paths,2,p=>p[1] ? -p[0] : p[0],c,w=>{
    stroke(c,"#817e71",Math.abs(w)+1.5);
    stroke(c,w < 0 ? "#a9a395" : "#cec5b1",Math.abs(w));
  });
  byWidth(roads,5,r=>r[1]>0 && r[0]+r[1]*2,c,w=>{
    stroke(c,"#837f76",w+1);
    stroke(c,"#c6c0b5",w);
  });
  // Finish all aprons first so one street never cuts off another.
  byWidth(roads,5,r=>r[0],c,w=>{
    stroke(c,"#68645d",w+2.5);
    stroke(c,"#e0dbcb",w+1.5);
  });
  byWidth(roads,5,r=>r[0],c,w=>{
    stroke(c,"#54575a",w);
    stroke(c,"#65686a",w-2);
  });
  c.lineCap = "butt";
  for (const road of roads) if (road[2]) lanePaint(c,road);
  boylstonMarkings(c);
  c.setLineDash([1.4,3.2]);
  byWidth(crossings,1,r=>r[0],c,w=>stroke(c,"#efefe6",w));
  c.setLineDash([]);
  c.beginPath();
  for (const [w,...crossing] of crossings) {
    for (const d of [-w/2,w/2]) {
      const rail = offset(crossing,0,0,d);
      if (rail.length) trace(c,rail,0);
    }
  }
  stroke(c,"#efefe6",.63);
  // Keep the upper road intact over the crossing streets at Charlesgate.
  const deck = roads.filter(r=>r[1]<0);
  c.lineCap = "round";
  byWidth(deck,5,r=>r[0],c,w=>{
    stroke(c,"#454849",w+6);
    stroke(c,"#b6b5ad",w+4);
    stroke(c,"#686a6c",w);
  });
  c.lineCap = "butt";
  for (const road of deck) lanePaint(c,road);
  // Newer court surfaces replace the 2011 walk alignments underneath.
  for (const row of grounds) {
    c.beginPath();
    trace(c,row,2);
    if (row[1]) stroke(c,row[0],row[1]);
    else {
      c.fillStyle=row[0];
      c.fill();
    }
  }
}

// World-aligned texels keep stationary lines in exactly the same place
// on either side of an update. The near window resolves individual paint
// stripes, while the outer one carries footpaths across a park.
function windowMap(span, pixels) {
  const origin = new T.Vector2(1e5,1e5), last = origin.clone(), step = span/8;
  const texture = new T.Texture();
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return {
    origin, texture,
    move(x,y,layers) {
      if (Math.max(Math.abs(x-last.x),Math.abs(y-last.y)) <= 1.16*step) return;
      const a = Math.round(x/step)*step, b = Math.round(y/step)*step;
      last.set(a,b);
      const [lines,paths,crossings,grounds] = layers.map(query=>query(a,b,span/2));
      if (!lines.length && !paths.length && !grounds.length) return;
      const canvas = texture.image ?? document.createElement("canvas");
      if (!texture.image) {
        canvas.width = canvas.height = pixels;
        texture.image = canvas;
      }
      const c = canvas.getContext("2d");
      if (!c) return;
      c.resetTransform();
      c.clearRect(0,0,pixels,pixels);
      const scale = pixels/span;
      c.setTransform(scale,0,0,-scale,(span/2-a)*scale,(span/2+b)*scale);
      drawStreets(c,lines,paths,crossings,grounds);
      origin.set(a,b);
      texture.needsUpdate = true;
    },
  };
}

export function streetDetail(rows, compact) {
  let layers;
  function load({ roads, paths, crossings, grounds = [] }) {
    layers = [streetIndex(roads,5),streetIndex(paths,2),streetIndex(crossings,1),streetIndex(grounds,2)];
  }
  if (rows) load(rows);
  const street = windowMap(3072,compact ? 1024 : 2048);
  const close = windowMap(256,compact ? 512 : 1024);
  return {
    load,
    dispose() {
      street.texture.dispose();
      close.texture.dispose();
    },
    update(x,y,h = 0) {
      if (!layers || !Number.isFinite(x+y) || typeof document === "undefined") return;
      street.move(x,y,layers);
      if (h <= 220) close.move(x,y,layers);
    },
    finish(shader, detailed) {
      shader.uniforms.streetPatch = { value:street.texture };
      shader.uniforms.streetOrigin = { value:street.origin };
      shader.uniforms.curbPatch = { value:close.texture };
      shader.uniforms.curbOrigin = { value:close.origin };
      shader.fragmentShader = `
        uniform sampler2D streetPatch, curbPatch;
        uniform vec2 streetOrigin, curbOrigin;
        float patchWeight(vec2 uv) {
          return step(max(abs(uv.x-.5),abs(uv.y-.5)),.5);
        }
      ` + shader.fragmentShader.replace("#include <alphamap_fragment>", `
          #include <alphamap_fragment>
          vec2 townPoint = (cameraPosition - vViewPosition * mat3(viewMatrix)).xz;
          vec2 localSurvey = townPoint*vec2(1.,-1.);
          vec2 streetUv = (localSurvey - streetOrigin) / 3072. + .5;
          vec2 curbUv = (localSurvey - curbOrigin) / 256. + .5;
          ${detailed ? `
            // The high-detail ground normally interprets green map pixels
            // as wild grass. Keep the darker synthetic fields recognizable
            // once the drone has moved beyond the local paint window.
            vec2 area = smoothstep(vec2(-4870.,-3440.),vec2(-4810.,-3380.),localSurvey)
                       * (1.-smoothstep(vec2(-4040.,-2310.),vec2(-3980.,-2250.),localSurvey));
            float sports = smoothstep(.025,.065,cover.g-max(cover.r,cover.b))
                         * (1.-smoothstep(.20,.236,cover.g));
            diffuseColor.rgb = mix(diffuseColor.rgb,cover*(.72+2.1*asphalt.g),area.x*area.y*sports);
          ` : ""}
          float reach = length(townPoint-cameraPosition.xz);
          vec4 paint = texture2D(streetPatch,streetUv);
          vec4 curb = texture2D(curbPatch,curbUv);
          float nearStreet = 1. - smoothstep(710.,1050.,reach);
          float nearCurb = (1. - smoothstep(54.,88.,reach)) * (1. - smoothstep(140.,210.,length(vViewPosition)));
          paint = mix(paint,curb,patchWeight(curbUv)*nearCurb);
          ${detailed ? "paint.rgb *= (.66 + 2.8 * asphalt.g) * (1. - .52 * shade);" : ""}
          diffuseColor.rgb = mix(diffuseColor.rgb,paint.rgb,paint.a*patchWeight(streetUv)*nearStreet);
        `);
    },
  };
}
