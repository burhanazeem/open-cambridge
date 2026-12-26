// Orthographic print renderer. Street layers use ordinary canvas paths.
// A small depth buffer keeps gables, dormers, walls and trees in the right
// order without WebGL. Model heights are relative to each footprint's base.
import { dimensions } from "./library.mjs";

export const palettes = [
  {
    name: "Summer", paper: "#fff2cf", ink: "#143462", land: "#c2df98", road: "#8198b6",
    walk: "#fff1c8", lot: "#bbc1c0", water: "#60c8e1", stripe: "#fdf4ce", shade: "#24356642",
    walls: ["#ffcf65", "#ec7957", "#f4e8c7", "#ef9267", "#8fcbe2", "#ffc48b", "#ffd992"],
    roofs: ["#5a86ab", "#d45049", "#7d97ad", "#4576a0", "#bd635c", "#617699"],
    leaf: ["#189775", "#47bc87", "#128376", "#72c775", "#099f87"],
    glass: "#275987", light: "#ffe7a1", line: "#2d4870",
  },
  {
    name: "Autumn", paper: "#fff1cd", ink: "#322a59", land: "#f5d792", road: "#b29aa2",
    walk: "#ffedbb", lot: "#c9b39e", water: "#7dc9cd", stripe: "#ffeec6", shade: "#502e6440",
    walls: ["#ffcd60", "#e88759", "#f9e3c9", "#db7762", "#a4d6cc", "#fcc197", "#e9ad65"],
    roofs: ["#735776", "#bc584c", "#717a99", "#5c6c85", "#df5758", "#557c91"],
    leaf: ["#eb6240", "#fa9b25", "#e85443", "#f2b934", "#ba3841", "#357b62"],
    glass: "#41537a", light: "#ffdb68", line: "#513455",
  },
  {
    name: "Blue hour", paper: "#ffecbf", ink: "#192b5d", land: "#407086", road: "#344676",
    walk: "#908fae", lot: "#515b86", water: "#267692", stripe: "#abb0c8", shade: "#0610345e",
    walls: ["#748bbc", "#7471a2", "#55adc3", "#b06984", "#897aaa", "#598eb7", "#9377a1"],
    roofs: ["#2c4772", "#403475", "#363a6c", "#4e5188", "#394173", "#384978"],
    leaf: ["#1d666c", "#21687d", "#1c5371", "#3d8783", "#367a8b"],
    glass: "#243563", light: "#ffc658", line: "#17234f", night: true,
  },
];

// Local coordinates in US survey feet. At a fixed screen position a higher
// point is always closer, so depth testing can use height alone.
export function camera({ x, y, angle, span }, width, height) {
  const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const down = .635, up = Math.sqrt(1 - down * down), scale = width / span;
  const u = width / 2 - scale * (x*c + y*s);
  const v = height * .56 - scale * down * (x*s - y*c);
  function at(e, n, z = 0) {
    return [u + (c*e + s*n)*scale, v + ((s*e - c*n)*down - z*up)*scale];
  }
  return { x, y, angle, span, at, c, s, down, up, scale, u, v };
}

export function move(view, dx, dy, width) {
  const { c, s, down } = camera(view, width, width);
  return {
    ...view,
    x: view.x - (dx*c + dy*s/down) * view.span / width,
    y: view.y - (dx*s - dy*c/down) * view.span / width,
  };
}

function ground(ctx, w, h, city, cam, p) {
  ctx.fillStyle = p.land;
  ctx.fillRect(0, 0, w, h);
  const { c, s, down, scale, u, v } = cam, k = scale / 10;
  ctx.save();
  ctx.setTransform(c*k, s*k*down, s*k, -c*k*down, u, v);
  ctx.lineJoin = "round";
  function shape(poly) {
    for (const r of poly) {
      ctx.moveTo(r[0], r[1]);
      for (let j = 2; j < r.length; j += 2) ctx.lineTo(r[j], r[j+1]);
      ctx.closePath();
    }
  }
  function paint(polys, fill, outline = false) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 4;
    for (const poly of polys) {
      ctx.beginPath(); shape(poly);
      ctx.fill("evenodd");
      if (outline) ctx.stroke();
    }
  }
  paint(city.water, p.water, true);
  paint(city.drives, p.walk);
  paint(city.parking, p.lot);
  paint(city.roads, p.road, true);
  paint(city.islands, p.land);
  paint(city.walks, p.walk, true);
  paint(city.markings, p.stripe);
  // Project the same roofs onto the ground in a fixed print direction.
  // Order each triangle alike so overlapping shapes ink the paper once.
  ctx.restore();
  ctx.beginPath();
  for (const { mesh } of city.solids) {
    const { vertices, index } = mesh, { base } = dimensions(mesh);
    const points = [];
    for (let i = 0; i < vertices.length; i += 3) {
      const [a,b] = cam.at(vertices[i], vertices[i+1]);
      const offset = Math.max(0, vertices[i+2] - base) * scale;
      points.push([a + offset*.52, b + offset*.27]);
    }
    for (let i = 0; i < index.length; i += 3) {
      const a = points[index[i]], b = points[index[i+1]], d = points[index[i+2]];
      if (Math.max(a[0],b[0],d[0]) < 0 || Math.min(a[0],b[0],d[0]) > w ||
          Math.max(a[1],b[1],d[1]) < 0 || Math.min(a[1],b[1],d[1]) > h) continue;
      const cross = (b[0]-a[0])*(d[1]-a[1]) - (b[1]-a[1])*(d[0]-a[0]);
      ctx.moveTo(a[0],a[1]);
      ctx.lineTo(...(cross > 0 ? b : d)); ctx.lineTo(...(cross > 0 ? d : b)); ctx.closePath();
    }
  }
  ctx.fillStyle = p.shade;
  ctx.fill();
  for (const [e, n, diameter] of city.trees) {
    const [x, y] = cam.at(e/10, n/10);
    const size = crown(diameter)*scale;
    ctx.beginPath(); ctx.ellipse(x + size*.54, y + size*.17, size, size*.57, .18, 0, 7); ctx.fill();
  }
}

const crown = diameter => Math.min(18, 6.6 + (diameter || 5) * .52);
const color = css => parseInt(css.slice(1), 16);
const mix = (a, b, f) => {
  const ch = shift => Math.round(((a >> shift) & 255)*(1-f) + ((b >> shift) & 255)*f);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};
function dot(data, i, rgb) {
  i *= 4;
  data[i] = rgb >> 16;
  data[i+1] = (rgb >> 8) & 255;
  data[i+2] = rgb & 255;
}

function building(buffer, cam, p, { mesh, b }) {
  const { width, height, data, top, faces } = buffer;
  const { vertices: v, index } = mesh;
  const { base, h } = dimensions(mesh), row = b[4], id = row * 37 + 3;
  const [material, style, floors] = b[7] || [];
  const temple = /CHURCH|RELIG/.test(style);
  const shops = /RETAIL|MIX NBHD|SHOP/.test(style);
  const glassHouse = /glass|metal/.test(material);
  const tint = color(p.walls[material === "brick" ? 1 : glassHouse ? 4 : id % p.walls.length]);
  const roof = color(p.roofs[(id * 13 + 5) % p.roofs.length]);
  const ink = color(p.line), paper = color(p.paper), glass = color(p.glass), lit = color(p.light);
  const levels = Math.max(1, Math.round(h / 11.8));
  const step = Math.max(8, Math.min(15, (h-1)/levels));
  const windowTop = temple ? 0 : Math.min(h - 1, floors*step > h*.8 ? floors*step + 1.4 : h);
  const dim = mix(glass, tint, .25);
  const contrast = mix(ink, glass, .4);
  const pane = h > 72 ? 7.4 : 9.5;
  const projected = new Float32Array(v.length);
  for (let i = 0; i < v.length; i += 3) {
    const z = Math.max(0, v[i+2] - base);
    const [x, y] = cam.at(v[i], v[i+1], z);
    projected[i] = x; projected[i+1] = y; projected[i+2] = z;
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, d = index[i+1] * 3, e = index[i+2] * 3;
    const x = projected[a], y = projected[a+1], z = projected[a+2];
    const dx = projected[d]-x, dy = projected[d+1]-y, dz = projected[d+2]-z;
    const ex = projected[e]-x, ey = projected[e+1]-y, ez = projected[e+2]-z;
    const det = dx*ey-dy*ex;
    if (Math.abs(det) < .02 || Math.max(z, z+dz, z+ez) <= .01) continue;
    const x0 = Math.max(0, Math.ceil(x+Math.min(0, dx, ex))), y0 = Math.max(0, Math.ceil(y+Math.min(0, dy, ey)));
    const x1 = Math.min(width-1, Math.floor(x+Math.max(0, dx, ex))), y1 = Math.min(height-1, Math.floor(y+Math.max(0, dy, ey)));
    if (x1 < x0 || y1 < y0) continue;

    // Gradients of the face let us shade walls independently of vertex winding.
    const dU = ey/det, dV = -dy/det, rU = -ex/det, rV = dx/det;
    const zx = (dU*dz+dV*ez)*cam.scale, zy = (rU*dz+rV*ez)*cam.scale;
    const nx = -zx, ny = -zy*cam.down, nz = 1 + zy*cam.up;
    const len = Math.hypot(nx, ny, nz);
    const wall = Math.abs(nz / len) < .27;
    const light = (-nx*.6 + ny*.16 + nz*.72) / len;
    const original = wall ? tint : roof;
    const shade = light < .04 ? mix(original, ink, Math.min(.54, .14-light*.55)) :
      mix(original, paper, Math.min(.36, light * (p.night ? .23 : .47)));
    const trim = mix(shade, paper, .54);
    const face = 512 * row + (wall ? 128 : 0) + Math.round(nx/len*6) + 13*Math.round(ny/len*6);
    // Anchor the pattern to the world-space wall tangent so a pan
    // doesn't slide the windows across the building.
    const along = Math.hypot(1, zx*cam.up/cam.down) / cam.scale;
    const u0 = cam.c*v[a] + cam.s*v[a+1], v0 = cam.s*v[a] - cam.c*v[a+1];
    const origin = (ny*u0 - nx*v0) / (Math.hypot(nx,ny) || 1) - x*along;
    const windows = wall && h > 9 && b[2] === "BLDG" && along < 8;
    const salt = id % 11;
    for (let py = y0; py <= y1; py++) {
      let u = (x0-x)*dU + (py-y)*rU, q = (x0-x)*dV + (py-y)*rV;
      let j = py*width + x0;
      for (let px = x0; px <= x1; px++, u += dU, q += dV, j++) {
        if (u < -1e-6 || q < -1e-6 || u+q > 1.000001) continue;
        const elevation = z + u*dz + q*ez;
        if (elevation <= top[j]) continue;
        top[j] = elevation;
        faces[j] = face;
        let paint = shade;
        if (windows) {
          const story = Math.floor(elevation / step);
          const floor = elevation / step - story;
          const strip = (origin + px*along) / pane + salt;
          const bay = Math.floor(strip);
          const edge = Math.abs(strip - bay - .5);
          if (elevation < 1.2) paint = ink;
          else if (elevation < windowTop && floor > .17 && floor < .84) {
            const storefront = (shops && !story) || glassHouse;
            const door = !story && (bay + id) % 5 === 0;
            const span = storefront ? .49 : door ? .29 : .236;
            if (edge < span) {
              const on = Math.abs(bay*31 + story*11 + id) % 13 < (p.night ? 6 : 1) || (p.night && storefront);
              paint = floor < .25 || edge > span - .04 || floor > .79 ? trim :
                floor > .75 || edge > span - .07 ? ink :
                on ? lit : door ? contrast : floor > .52 ? glass : dim;
              if (floor > .49 && floor < .53 && !door) paint = trim;
            } else if (story === 0 && shops && floor > .72) paint = (bay % 2) ? ink : trim;
          }
        }
        dot(data, j, paint);
      }
    }
  }
}

function outline(buffer, p) {
  const { data, top, width, faces, height } = buffer;
  const ink = color(p.line), a = Math.max(1, Math.round(width / 1230));
  for (let y = 0; y < height-a; y++) for (let j = y*width; j < (y+1)*width-a; j++) {
    if (faces[j] !== faces[j+a] || faces[j] !== faces[j+width*a] ||
        top[j]-top[j+a] > 3 || top[j]-top[j+width*a] > 3) dot(data, j, ink);
  }
}

// Each crown is a small drawing with a dark scalloped edge, sunlit leaves,
// and a forked trunk. Tree locations come from Walk. Shapes are imagined.
function treeStamp(p, variant) {
  const c = document.createElement("canvas");
  c.width = 140; c.height = 210;
  const g = c.getContext("2d");
  const leaf = p.leaf[variant % p.leaf.length];
  const path = new Path2D();
  function circle(x, y, r) {
    path.moveTo(x+r, y);
    path.arc(x, y, r, 0, Math.PI*2);
  }
  circle(70, 86, 46);
  for (let n = 0; n < 10; n++) {
    const a = n * Math.PI / 5;
    circle(70 + 36*Math.cos(a), 84+43*Math.sin(a), 20 + (n*17 + variant*3)%10);
  }
  g.lineCap = "round";
  g.lineWidth = 9; g.strokeStyle = p.line; g.stroke(path);
  g.fillStyle = leaf; g.fill(path);
  g.save(); g.clip(path); g.globalAlpha = .24;
  g.translate(-20, -24); g.fillStyle = p.night ? "#7fcfcb" : "#ffe776"; g.fill(path); g.restore();
  g.beginPath(); g.moveTo(70,203); g.lineTo(70,91);
  g.moveTo(70,138);g.lineTo(40,113);g.moveTo(70,115);g.lineTo(92,85);
  g.lineWidth = 6; g.stroke();
  g.beginPath(); g.moveTo(26,72);g.quadraticCurveTo(32,57,45,57);
  g.lineWidth = 5;g.strokeStyle = p.night ? "#70c6c0" : "#ffed97";g.stroke();
  return g.getImageData(0,0,140,210).data;
}

function trees(buffer, cam, p, records) {
  const { data, top, width, height } = buffer;
  const stamps = p.leaf.map((_, i) => treeStamp(p, i));
  for (const [e, n, d] of records) {
    const [x,y] = cam.at(e/10,n/10);
    const r = crown(d)*cam.scale;
    if (x+r < 0 || x-r >= width || y < 0 || y-r*3 >= height) continue;
    const pixels = stamps[Math.abs(e+n)%stamps.length];
    const x0 = Math.max(0,Math.ceil(x-r)), x1 = Math.min(width,x+r);
    const y0 = Math.max(0,Math.ceil(y-3*r)), y1 = Math.min(height,y);
    for (let j = y0; j < y1; j++) {
      const v = Math.floor(210 - (y-j)*70/r);
      const z = (y-j)/(cam.up*cam.scale);
      for (let i = x0; i < x1; i++) {
        const k = j*width+i;
        if (top[k] > z) continue;
        const from = 4*(140*v+Math.floor((i-x)*70/r + 70));
        if (pixels[from+3] < 120) continue;
        top[k] = z;
        data[4*k] = pixels[from]; data[4*k+1] = pixels[from+1]; data[4*k+2] = pixels[from+2];
      }
    }
  }
}

export function printScene(canvas, city, view, p) {
  const { width, height } = canvas, ctx = canvas.getContext("2d", { willReadFrequently: true });
  const cam = camera(view, width, height);
  ground(ctx, width, height, city, cam, p);
  const image = ctx.getImageData(0, 0, width, height);
  const buffer = { width, height, data: image.data,
    top: new Float32Array(width*height), faces: new Int32Array(width*height) };
  for (const solid of city.solids) building(buffer, cam, p, solid);
  outline(buffer, p);
  trees(buffer, cam, p, city.trees);
  // A little paper grain. The fixed pattern survives a repeat export.
  for (let i = 0, n = 2026; i < image.data.length; i += 4) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    const grain = (n >>> 28) - 7;
    for (let b = 0; b < 3; b++) image.data[i+b] += grain;
  }
  ctx.putImageData(image, 0, 0);
}
