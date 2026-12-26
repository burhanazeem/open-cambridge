import * as T from "three";
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pi = Math.PI,
  half = pi / 2,
  cos = Math.cos,
  sin = Math.sin;
let seed = 7809;
function rand() {
  return ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) >>> 0) / 4294967296;
}
const pick = (q) => q[Math.floor(rand() * q.length)],
  between = (a, b) => a + rand() * (b - a);
function tile(w, h, fn, an = 4) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  // The procedural grain reads the whole tile before its first upload.
  fn(c.getContext("2d", { willReadFrequently: true }), w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = an;
  return tex;
}
function noise(c, w, h, amt) {
  let a = c.getImageData(0, 0, w, h),
    p = a.data;
  for (let i = 0; i < p.length; i += 4) {
    let n = amt * (rand() + rand() - 1);
    p[i] += n;
    p[i + 1] += n;
    p[i + 2] += n;
  }
  c.putImageData(a, 0, 0);
}
function fill(c, col, x, y, w, h) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
const gray = (v) => "rgb(" + [v, v, v] + ")";
export function materials() {
  let out = {},
    make = (key, w, h, map) =>
      (out[key] = {
        mat: new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide }),
        w,
        h,
      });
  make("solid", 1, 1, null);
  make(
    "boards",
    9,
    8,
    tile(512, 512, (c, w, h) => {
      for (let i = 0; i < h; i += 32) {
        const g = c.createLinearGradient(0, i, 0, i + 32);
        g.addColorStop(0, "#8f8f8c");
        g.addColorStop(0.1, "#cececa");
        g.addColorStop(0.35, "#e9e8e6");
        g.addColorStop(0.95, "#fcfbf9");
        g.addColorStop(1, "#fffefa");
        fill(c, g, 0, i, w, 32);
        fill(c, "#858485", 0, i, w, 1);
        for (let j = 0; j < 65; j++) fill(c, "#7051340c", rand() * w, i + rand() * 32, rand() * 80, 1);
      }
      noise(c, w, h, 7);
    }),
  );
  make(
    "shingle",
    10,
    8,
    tile(512, 512, (c, w, h) => {
      fill(c, "#686765", 0, 0, w, h);
      for (let y = 0; y < 512; y += 32)
        for (let x = y % 64 ? -32 : 0; x < w; x += 64) {
          fill(c, gray(between(167, 225)), x, y, 63, 30);
          fill(c, "#20202b44", x, y, 63, 4);
          fill(c, "#ffffff44", x, y + 29, 63, 1);
        }
      noise(c, w, h, 35);
    }),
  );
  make(
    "brick",
    8,
    8,
    tile(576, 576, (c, w, h) => {
      fill(c, "#dbc4ac", 0, 0, w, h);
      for (let y = 0; y < h; y += 16)
        for (let x = y % 32 ? -24 : 0; x < w; x += 48) {
          fill(c, `rgb(${between(163, 202)},${between(71, 112)},${between(52, 82)})`, x, y, 46, 14.4);
          fill(c, "#451f1f66", x, y, 46, 1.5);
        }
      noise(c, w, h, 21);
    }),
  );
  make(
    "tan",
    8,
    8,
    tile(384, 384, (c, w, h) => {
      fill(c, "#c3b5a1", 0, 0, w, h);
      for (let y = 0; y < h; y += 12)
        for (let x = y % 24 ? 0 : -18; x < w; x += 36) {
          let v = between(-15, 16);
          fill(c, `rgb(${177 + v},${143 + v},${105 + v})`, x, y, 35, 10.91);
          fill(c, "#4129143d", x, y, 35, 1);
        }
      noise(c, w, h, 22);
    }),
  );
  make(
    "walk",
    5,
    5,
    tile(384, 384, (c, w, h) => {
      fill(c, "#c2bbae", 0, 0, w, h);
      for (let i = 0; i < 2400; i++)
        fill(c, "#47403618", rand() * w, rand() * h, rand() * 3, rand() * 2);
      for (let x of [0, 2]) {
        fill(c, x ? "#efe9dc" : "#857d72", x, x, w, 2);
        fill(c, x ? "#efe9dc" : "#857d72", x, x, 2, h);
      }
      noise(c, w, h, 24);
    }),
  );
  make(
    "pave",
    18,
    18,
    tile(
      768,
      768,
      (c, w, h) => {
        fill(c, "#797b80", 0, 0, w, h);
        for (let i = 0; i < 5000; i++)
          fill(c, "#3f41491a", rand() * w, rand() * h, rand() * 4, rand() * 2);
        for (let i = 0; i < 45; i++) {
          c.beginPath();
          let x = rand() * w,
            y = rand() * h;
          c.moveTo(x, y);
          for (let j = 0; j < 20; j++) c.lineTo((x += rand() * 8 - 3), (y += rand() * 8 - 2));
          c.strokeStyle = "#3e343315";
          c.lineWidth = rand() * 2;
          c.stroke();
        }
        noise(c, w, h, 35);
      },
      8,
    ),
  );
  make(
    "grass",
    9,
    9,
    tile(384, 384, (c, w, h) => {
      fill(c, "#759341", 0, 0, w, h);
      for (let i = 0; i < 26000; i++)
        fill(
          c,
          pick(["#afb04b82", "#b3bf6c9c", "#304f276f", "#70542867"]),
          rand() * w,
          rand() * h,
          1 + rand() * 2,
          rand() * 5 + 1,
        );
      noise(c, w, h, 26);
    }),
  );
  make(
    "glass",
    1,
    1,
    tile(192, 288, (c, w, h) => {
      let g = c.createLinearGradient(0, 0, 12, h);
      g.addColorStop(0, "#263941");
      g.addColorStop(0.35, "#466071");
      g.addColorStop(0.65, "#91a4ad");
      g.addColorStop(1, "#3d484b");
      fill(c, g, 0, 0, w, h);
      for (let i = 0; i < 85; i++) {
        const x = rand() * w,
          y = between(100, 310);
        let a = y - 85;
        c.fillStyle = pick(["#122b32aa", "#28403a86", "#3b4a3948"]);
        c.beginPath();
        c.arc(x, y, rand() * a * 0.43, 0, pi * 2);
        c.fill();
      }
      for (let i = 8; i < h; i += 7) fill(c, "#eee7d529", 0, i, w, 2);
      for (let i = 2; i < w; i += 5) fill(c, "#d9d4bb0e", i, 0, 3, h);
    }),
  );
  return out;
}
export function sky(scene) {
  const tex = tile(2048, 768, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, 768);
    g.addColorStop(0, "#4086c0");
    g.addColorStop(0.28, "#64a5dd");
    g.addColorStop(0.6, "#a6d4f2");
    g.addColorStop(0.82, "#f5f0dc");
    g.addColorStop(1, "#eee6d3");
    fill(c, g, 0, 0, w, h);
    for (let i = 0; i < 45; i++) {
      let x = rand() * w,
        y = between(170, 555),
        scale = between(0.3, 1);
      for (let j = 0; j < 52; j++) {
        let cx = x + between(-140, 140) * scale,
          cy = y + between(-26, 25) * scale,
          r = between(7, 63) * scale;
        for (let d of [0, w, -w]) {
          let a = c.createRadialGradient(cx + d, cy, 0, cx + d, cy, r);
          a.addColorStop(0, "#fffef434");
          a.addColorStop(0.63, "#fffef41e");
          a.addColorStop(1, "#fffef400");
          fill(c, a, cx + d - r, cy - r, 2 * r, 2 * r);
        }
      }
    }
  });
  tex.wrapT = T.ClampToEdgeWrapping;
  const s = new T.Mesh(
    new T.SphereGeometry(840, 48, 32),
    new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false }),
  );
  s.material.map.repeat.y = 2;
  s.material.map.offset.y = -0.85;
  s.renderOrder = -10;
  scene.add(s);
  return s;
}
