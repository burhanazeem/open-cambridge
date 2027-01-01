// The rebuilt Linear Park path from Cameron Avenue to the loop at the
// Somerville line, with its edges, planting beds and everything standing
// beside it. Outlines come from sheets LD-41 and LD-42 of the landscape plans,
// fitted to City trees. Objects come from thirteen photographs of
// December 30, 2026. walk/linear-park.md lists what is measured and estimated.
import * as T from "three";
import { addBarrier } from "./bridge-barriers.mjs";
import { chain } from "./chain-link.mjs";
import { brick, nearLinearPark, piece } from "./linear-park.mjs";
import { batch, canvasOf } from "./place-kit.mjs";

// The asphalt, counterclockwise from the sidewalk on Cameron Avenue.
export const outline = [
  [-4839.8, 7158.5], [-4799.8, 7154.8], [-4778.6, 7153.6], [-4764, 7155], [-4756.6, 7154.2], [-4754.2, 7155.3], [-4749.1, 7160.7], [-4745.1, 7162.4], [-4694.8, 7167.8],
  // The side path toward Trolley Square.
  [-4690, 7165.4], [-4688.2, 7161.5], [-4689.5, 7157], [-4692.5, 7150], [-4695, 7140], [-4696.5, 7126], [-4687.5, 7126], [-4685.5, 7140], [-4683, 7151], [-4679.5, 7159.5], [-4675.5, 7166], [-4671.5, 7170.3],
  [-4664.9, 7173.3], [-4660.2, 7174.8], [-4625, 7180.2], [-4621.3, 7180.7], [-4613.8, 7181.3], [-4606.4, 7181.3], [-4599.9, 7180.9], [-4594.6, 7180.3], [-4587, 7178.9], [-4577.6, 7177.7], [-4569.8, 7177.3],
  [-4365.8, 7160.7], [-4351.4, 7161.3], [-4347.7, 7161.1], [-4345.9, 7160.7], [-4342.5, 7159.4], [-4339.4, 7157.4], [-4336.8, 7154.8], [-4334.7, 7151.8], [-4333.3, 7148.4], [-4332.9, 7146.7], [-4332.1, 7135.5],
  [-4330.1, 7128.4], [-4327, 7121.8], [-4322.8, 7116], [-4317.5, 7111.1], [-4311.5, 7107.1], [-4304.7, 7104.3], [-4297.3, 7102.8], [-4278, 7100], [-4257.2, 7099.9], [-4247.9, 7100.7], [-4243.3, 7101.7],
  [-4236.9, 7104], [-4233.8, 7106], [-4230.9, 7108.4], [-4228.3, 7110.9], [-4224.7, 7116.7], [-4220.5, 7121.9], [-4217.9, 7124.6], [-4214.9, 7127.2], [-4212.6, 7128.3], [-4209.7, 7128.8], [-4201.4, 7128.1],
  [-4197.7, 7137.6], [-4217.4, 7145.7], [-4233.4, 7153.2], [-4246.4, 7158.7], [-4254.2, 7161.5], [-4262.8, 7163.4], [-4272.5, 7165], [-4280.3, 7166], [-4301.3, 7167.6], [-4324.1, 7169.8], [-4615.3, 7193.2],
  [-4625.4, 7192.3], [-4659.2, 7187.1], [-4688.3, 7181.1], [-4698.4, 7179.5],
  // The south edge of the brick terrace, then the bed beside the gateway.
  [-4702.1, 7177.8], [-4712.9, 7176.3], [-4727.8, 7174.8], [-4739.5, 7173.7], [-4755.6, 7171.7], [-4772.6, 7170.2], [-4782, 7169.2], [-4788.2, 7168.7], [-4792.5, 7167.9], [-4796.2, 7167.9], [-4799.8, 7168.6], [-4827, 7170.9],
];
// The green inside the loop.
export const green = [
  [-4288.9, 7116.3], [-4289.5, 7115.4], [-4291.1, 7113.7], [-4293, 7112.5], [-4296.3, 7111.7], [-4300.7, 7112.5], [-4304.9, 7113.9], [-4308.8, 7115.9], [-4312.3, 7118.4], [-4315.5, 7121.4], [-4318.2, 7124.8],
  [-4320.4, 7128.6], [-4322.1, 7132.7], [-4322.5, 7135.7], [-4322.4, 7138.6], [-4320.9, 7144.1], [-4319.6, 7146.7], [-4317.8, 7149], [-4315.8, 7151], [-4313.4, 7152.8], [-4309.4, 7155], [-4305.3, 7156.3],
  [-4303.4, 7156.4], [-4287.9, 7156.2], [-4276, 7155.1], [-4266.5, 7153.6], [-4254, 7150.7], [-4250.1, 7149.3], [-4245.3, 7146.8], [-4240.7, 7143], [-4234.9, 7135.8], [-4233.7, 7133.9], [-4233.1, 7131.8],
  [-4233.1, 7127.3], [-4234.3, 7122], [-4236.2, 7117.9], [-4239, 7114.2], [-4242.2, 7111.8], [-4246.8, 7109.9], [-4252, 7108.8], [-4263.7, 7108.8], [-4274.8, 7110], [-4276.8, 7111], [-4277.9, 7112.8], [-4278.1, 7116],
];
const inside = (ring, x, y) => {
  let odd = false;
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length];
    if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) odd = !odd;
  });
  return odd;
};
export const onAsphalt = (x, y) => inside(outline, x, y) && !inside(green, x, y);

// Gateway columns: [east, north, whether a stone ball tops it].
export const columns = [[-4797.4, 7189.4, false], [-4797.4, 7182.6, true], [-4798.2, 7174.4, true], [-4799.2, 7169.7, false], [-4800.2, 7153.4, false], [-4800.8, 7147, false]];
export const lamps = [[-4768.9, 7184.4], [-4695.4, 7158.2], [-4614.5, 7194.9], [-4536.5, 7188.4], [-4461.1, 7182.3], [-4373.6, 7156.5]];
export const racks = [[-4720.9, 7181.1], [-4717.8, 7181], [-4714.3, 7180.9], [-4711.1, 7180.7], [-4707.9, 7180.4]];
export const wheels = { x: -4706, y: 7162.8, face: 98, gauge: 4.8, across: 2.55 };
// The steps rise south from the path, toward Trolley Square Park.
export const steps = { west: -4763.6, east: -4756.6, foot: 7154.3, rise: 0.47, tread: 1.05, count: 4 };
const TOP = steps.rise * steps.count, soft = (t) => { const s = Math.min(1, Math.max(0, t)); return s * s * (3 - 2 * s); };
// City fences that the photographs show in another form.
const lines = new Map([[13067, [-43414, 71004]], [6613, [-47665, 72442]]]);
export const replacedPathFence = (id, kind, path) => {
  const p = lines.get(id);
  return kind === "FENCE" && !!p && path[0] === p[0] && path[1] === p[1];
};

// The bank behind the steps, above the City's smoother ground.
function bank(x, y) {
  return TOP * soft((7154.6 - y) / 5) * soft((y - 7117) / 16) * soft((x + 4796) / 20) * soft((-4737 - x) / 15);
}
const onSteps = (x, y) => x > steps.west && x < steps.east && y < steps.foot && y > steps.foot - steps.tread * steps.count;
// Extra height underfoot, so visitors can climb the steps.
export function pathLift(x, y) {
  return onSteps(x, y) ? steps.rise * Math.ceil((steps.foot - y) / steps.tread) : bank(x, y);
}

// Flecks on a plain ground. Each mark is [colors, number, length, width].
const flecks = (base, marks) => (c, w) => {
  let k = 91;
  const next = () => (k = (k * 16807) % 2147483647) / 2147483647;
  c.fillStyle = base;
  c.fillRect(0, 0, w, w);
  for (const [colors, count, long, wide] of marks) for (let i = 0; i < count; i++) {
    const x = next() * w, y = next() * w, t = next() * Math.PI, u = (Math.cos(t) * long) / 2, v = (Math.sin(t) * long) / 2;
    c.strokeStyle = colors[Math.floor(next() * colors.length)];
    c.lineWidth = wide;
    // Marks over an edge come back in on the other side.
    for (const a of [-w, 0, w]) for (const b of [-w, 0, w]) {
      if (Math.abs(x + a - w / 2) > w / 2 + long || Math.abs(y + b - w / 2) > w / 2 + long) continue;
      c.beginPath();
      c.moveTo(x + a - u, y + b - v);
      c.lineTo(x + a + u, y + b + v);
      c.stroke();
    }
  }
};
const asphalt = flecks("#3b3d40", [[["#2f3134", "#33353a", "#45474a"], 2600, 5, 5], [["#55585b", "#606366", "#292b2e"], 1500, 2, 2]]);
const needles = flecks("#64432f", [[["#452e22", "#513625"], 500, 26, 7], [["#7f5238", "#8f5f41", "#70472f", "#9d6f4e", "#5d3d2b"], 2600, 46, 2]]);
const mulch = flecks("#2c2623", [[["#1e1a18", "#3a322d", "#443a33", "#251f1d"], 2600, 22, 5]]);
const stone = flecks("#b9ae98", [[["#a79c86", "#c9bfaa", "#d6cdb9", "#958b78"], 3800, 3, 3]]);
const dirt = flecks("#8f8570", [[["#7d745f", "#9c927c", "#837a63"], 1500, 12, 9], [["#aba189", "#6c6350", "#b9b099"], 2600, 3, 3]]);
const concrete = flecks("#b3b0a8", [[["#a9a69e", "#bcb9b1", "#adaaa2"], 2200, 5, 4]]);
const pebbles = flecks("#85857f", [[["#6b6c69", "#9b9b94", "#77736a", "#b0aea6"], 3000, 5, 6]]);
const cobbles = (c, w) => {
  const tones = ["#aaa8a2", "#b8b6b0", "#9d9b95", "#c2bfb8"], n = 8, t = w / n;
  c.fillStyle = "#77756f";
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    c.fillStyle = tones[(i * 5 + j * 3 + ((i * j) % 3)) % 4];
    c.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
  }
};

// A surface with any outline, cut on a grid so that it follows the ground.
function cut(tri, axis, low, high) {
  for (const [limit, side] of [[low, 1], [high, -1]]) {
    const out = [];
    tri.forEach((p, i) => {
      const q = tri[(i + 1) % tri.length], a = (p[axis] - limit) * side, b = (q[axis] - limit) * side;
      if (a >= 0) out.push(p);
      if (a > 0 !== b > 0 && a !== b && a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    tri = out;
    if (tri.length < 3) return [];
  }
  return tri;
}
function sheet(name, rings, height, scale, paint) {
  const p = [], uv = [], ix = [];
  for (const [ring, ...holes] of rings) {
    // The bank is steeper than the ground around it and needs smaller squares.
    const GRID = ring.some(([x, y]) => bank(x, y) > 0.2) ? 2 : 4;
    const v = (l) => l.map(([x, y]) => new T.Vector2(x, y)), all = [ring, ...holes].flat();
    for (const t of T.ShapeUtils.triangulateShape(v(ring), holes.map(v))) {
      const tri = t.map((i) => all[i]), xs = tri.map((q) => q[0]), west = Math.floor(Math.min(...xs) / GRID), east = Math.ceil(Math.max(...xs) / GRID);
      for (let i = west; i < east; i++) {
        const strip = cut(tri, 0, i * GRID, (i + 1) * GRID);
        if (!strip.length) continue;
        const ys = strip.map((q) => q[1]);
        for (let j = Math.floor(Math.min(...ys) / GRID); j < Math.ceil(Math.max(...ys) / GRID); j++) {
          const cell = cut(strip, 1, j * GRID, (j + 1) * GRID), n = p.length / 3;
          // A corner that only touches the grid leaves a sliver with no area.
          const area = cell.reduce((t, [a, b], i) => { const [c, d] = cell[(i + 1) % cell.length]; return t + a * d - c * b; }, 0);
          if (Math.abs(area) < 0.05) continue;
          for (const [x, y] of cell) { p.push(x, height(x, y), -y); uv.push(x / scale, y / scale); }
          for (let k = 2; k < cell.length; k++) ix.push(n, n + k - 1, n + k);
        }
      }
    }
  }
  // Every face looks up, whichever way round its outline was given.
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3];
    if ((p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[c] - p[a]) * (p[b + 2] - p[a + 2]) > 0) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const map = paint && canvasOf(512, 512, paint);
  if (map) map.wrapS = map.wrapT = T.RepeatWrapping;
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map, side: T.DoubleSide }));
  m.name = name;
  m.receiveShadow = true;
  return m;
}

// The line of the north edge between Elmwood Street and the loop.
const north = (x) => 7193.2 - (x + 4615.3) * 0.0804;
const band = (line, width) => {
  const off = line.map(([x, y], i) => {
    const [a, b] = line[Math.max(0, i - 1)], [c, d] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(c - a, d - b);
    return [x - ((d - b) / l) * width, y + ((c - a) / l) * width];
  });
  return [...line, ...off.reverse()];
};
const between = (a, b) => outline.slice(outline.findIndex(([x]) => x === a), outline.findIndex(([x]) => x === b) + 1);
const yard = [[-4341.4, 7100.4], [-4378.5, 7159.6], [-4463.5, 7167], [-4577, 7175.8], [-4616.5, 7177.9], [-4618, 7165.2], [-4645, 7165.8], [-4668.2, 7167.6], [-4672.1, 7115.1]];
const street = [[-4487, 7187.5], [-4466, 7187.2], [-4449, 7186.8], [-4420, 7183.6], [-4379, 7178.7]];
// The brick line along the planted end of the green.
const divide = [[-4311.5, 7153.7], [-4303.4, 7143.5], [-4295.1, 7133.7], [-4288.6, 7125.9]];
const pad = [[-4286.6, 7142.3], [-4262.5, 7140.3], [-4263.4, 7129.7], [-4276.6, 7130.8], [-4278, 7109.6], [-4289.4, 7110.8], [-4288.6, 7121.3]];
const landing = [[-4763.4, 7150.1], [-4756.8, 7150.1], [-4757.6, 7140], [-4759, 7127], [-4764.5, 7127], [-4763.8, 7140]];

function surfaces(g, ground, grass) {
  const at = (lift) => (x, y) => ground(x, y) + lift, raised = (lift) => (x, y) => ground(x, y) + lift + bank(x, y);
  const beds = [
    [[[-4838, 7156], [-4800, 7156], [-4778.6, 7155], [-4767.6, 7155.2], [-4764.2, 7150.4], [-4764.2, 7142], [-4776, 7143], [-4788, 7147], [-4802, 7150.5], [-4838, 7154.5]]],
    [[[-4824, 7169], [-4792, 7166.6], [-4787.8, 7168.5], [-4788.6, 7171.4], [-4790.4, 7173.4], [-4793.5, 7174.3], [-4824, 7176.6], [-4827.3, 7173.5]]],
    [[[-4663, 7174.5], [-4625, 7181], [-4612, 7182], [-4599, 7181.6], [-4590, 7180], [-4592, 7176.8], [-4616.5, 7177.9], [-4618, 7165.2], [-4645, 7165.8], [-4664, 7167.5]]],
    [[[-4512, 7184], [-4379, 7173.4], ...[...street].reverse(), [-4512, 7187.8]]],
    [[[-4378.5, 7159.6], [-4376, 7161.5], [-4350, 7162], [-4338, 7157], [-4331.5, 7146], [-4331, 7134], [-4326, 7122], [-4316, 7111], [-4304, 7105], [-4280, 7101], [-4281, 7091], [-4308, 7093], [-4334, 7098], [-4341.4, 7100.4]]],
    [[...divide, [-4288.9, 7116.3], [-4291.1, 7113.7], [-4296.3, 7111.7], [-4304.9, 7113.9], [-4312.3, 7118.4], [-4318.2, 7124.8], [-4322.1, 7132.7], [-4322.4, 7138.6], [-4319.6, 7146.7], [-4315.8, 7151]]],
  ];
  // The bank in squares, leaving out the steps.
  const turf = [];
  for (let x = -4796; x < -4736; x += 2) for (let y = 7117; y < 7155; y += 2) {
    if (x + 2 > steps.west && x < steps.east && y + 2 > steps.foot - 4.2) continue;
    if (inside(beds[0][0], x + 1, y + 1)) continue;
    if (bank(x, y) + bank(x + 2, y) + bank(x, y + 2) + bank(x + 2, y + 2) > 0.02) turf.push([[[x, y], [x + 2, y], [x + 2, y + 2], [x, y + 2]]]);
  }
  const lawn = sheet("Linear Park bank", turf, raised(0.33), grass?.w ?? 8, null);
  if (grass?.mat) {
    lawn.material.dispose();
    lawn.material = grass.mat;
    // Walk's grass is tinted by its corners.
    lawn.geometry.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: lawn.geometry.attributes.position.count }, () => [0.66, 0.72, 0.72]).flat(), 3));
  } else lawn.material.color.set(0x5f7340);
  g.add(
    lawn,
    sheet("Linear Park bare ground", [
      [band(between(-4749.1, -4694.8), -6)], [[[-4745, 7162], [-4694, 7168], [-4687, 7161], [-4692, 7149], [-4712, 7151], [-4738, 7155]]],
      [band([[-4659.2, 7187.1], [-4625.4, 7192.3], [-4615.3, 7193.2], [-4586, 7190.8]], 3)], [band([[-4325, 7169.9], [-4301.3, 7167.6], [-4280.3, 7166], [-4262.8, 7163.4], [-4246.4, 7158.7]], 9)],
    ], at(0.385), 8, dirt),
    sheet("Linear Park planting beds", beds, raised(0.4), 5, needles),
    sheet("Linear Park dark mulch", [[[[-4592, 7191], [-4578.5, 7189.9], [-4578, 7195], [-4591.5, 7194.2]]], [[[-4571.7, 7189.4], [-4564.6, 7188.8], [-4564.1, 7194.6], [-4571.2, 7194.9]]]], at(0.4), 5, mulch),
    sheet("Linear Park crushed stone", [
      [band([[-4590, 7179.6], [-4577.6, 7177.7], [-4569.8, 7177.3], [-4376, 7161.5]], -2.1)],
      [band([[-4352, 7161.3], ...between(-4347.7, -4317.5)], -2.6)],
    ], at(0.415), 6, stone),
    sheet("Linear Park concrete", [
      [pad], [[[-4647.4, 7188.5], [-4643, 7189.2], [-4642.1, 7199.8], [-4646.4, 7200.2]]], [[[-4578.5, 7189.9], [-4571.7, 7189.4], [-4571.2, 7194.9], [-4578, 7195.5]]], [[[-4564.6, 7188.8], [-4553, 7187.9], [-4552.5, 7193.7], [-4564.1, 7194.6]]],
      [[[-4723, 7179.6], [-4706, 7178.9], [-4705.8, 7181.6], [-4722.8, 7182.5]]],
    ], at(0.43), 7, concrete),
    sheet("Linear Park cobbles", [[band([[-4534, north(-4534)], [-4511, north(-4511)]], 2.2)]], at(0.425), 4, cobbles),
    sheet("Linear Park pebbles", [[band([[-4378, north(-4378) + 0.9], [-4322, north(-4322) + 0.9]], 2.8)]], at(0.42), 3, pebbles),
    sheet("Linear Park brick walk", [[landing], [band(divide, 0.7)]], raised(0.44), 4, (c, w) => brick(c, w, false)),
    sheet("Linear Park path, asphalt", [[outline, green]], at(0.435), 7, asphalt),
  );
}

const BLACK = 0x1a1b1d, WORN = 0x2f3134, GRANITE = 0xaaa69c, PALE = 0xbdbab1, BRICK = 0x8a4b3a, WOOD = 0xc9a671, ROPE = 0xc2a574, STEEL = 0x8f9496, CONCRETE = 0xb0ada4;

function column(b, [x, y, ball], ground) {
  const p = piece(b, [x, y, -5], ground), w = ball ? 2.1 : 1.95, high = ball ? 7.9 : 5.25;
  p.box([0, 0, -0.2], w + 0.12, w + 0.12, 0.85, PALE);
  p.box([0, 0, 0.65], w, w, high - 0.65, BRICK);
  // Mortar shows as thin courses.
  for (let h = 0.9; h < high - 0.1; h += 0.25) p.box([0, 0, h], w + 0.012, w + 0.012, 0.025, 0xa58d80);
  const ring = (r, h) => [[-r, -r, h], [r, -r, h], [r, r, h], [-r, r, h]].map(p.put), e = w / 2 + 0.13;
  p.box([0, 0, high], 2 * e, 2 * e, 0.45, GRANITE);
  b.loft(ring(e, high + 0.45), ring(0.12, high + (ball ? 0.7 : 1.12)), PALE);
  if (!ball) return;
  const r = 0.75, c = high + 0.65 + r;
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 8, z = a + Math.PI / 8;
    p.disc(c + r * Math.sin(a), r * (Math.sin(z) - Math.sin(a)), Math.max(0.02, r * Math.cos(a)), PALE, r * (Math.cos(a) - Math.cos(z)), 14);
  }
}

// The City's standard black post with an open, flared head.
const LAMP = 16.6;
function lamp(b, spot, ground) {
  const p = piece(b, spot, ground), up = (h, H, r, R, color = BLACK, n = 12) => b.tube(p.put([0, 0, h]), p.put([0, 0, H]), r, color, R, n);
  up(-0.3, 0.3, 0.95, 0.95, CONCRETE, 16);
  up(0.3, 0.68, 0.62, 0.6, BLACK, 16);
  up(0.68, LAMP - 4, 0.21, 0.19);
  up(LAMP - 4, LAMP - 3.85, 0.27, 0.27);
  up(LAMP - 3.85, LAMP - 2.3, 0.23, 0.36);
  up(LAMP - 2.3, LAMP - 1.9, 0.2, 0.16, STEEL);
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3, a = (r, h) => [r * Math.cos(t), r * Math.sin(t), h];
    p.pipe([a(0.34, LAMP - 2.35), a(0.5, LAMP - 1.5), a(0.76, LAMP - 0.5), a(0.86, LAMP - 0.05)], 0.05, BLACK, 5);
  }
  up(LAMP - 1.35, LAMP - 0.75, 0.42, 0.55, WORN, 14);
  up(LAMP - 0.75, LAMP, 0.6, 0.9, BLACK, 18);
}

function rack(b, spot, ground) {
  const p = piece(b, [...spot, 4], ground), ring = Array.from({ length: 21 }, (_, i) => [0.08, 0.72 * Math.sin((i * Math.PI) / 10), 1.85 - 0.72 * Math.cos((i * Math.PI) / 10)]);
  p.box([0, 0, 0], 0.5, 0.5, 0.04, BLACK);
  p.bar([0, 0, 0], [0, 0, 3], 0.1, BLACK, 8);
  p.pipe(ring, 0.06, BLACK);
}

// Two six-spoked car wheels on their axle, held by small iron chocks.
function wheelset(b, ground) {
  const { x, y, face, gauge, across } = wheels, p = piece(b, [x, y, face], ground), r = across / 2;
  p.box([0, 0, -0.1], 2.9, 6.9, 0.16, 0xc2bcac);
  const z = r + 0.07, turn = (q, l, t) => [q * Math.cos(t), l, z + q * Math.sin(t)];
  for (const m of [-1, 1]) {
    const l = (m * gauge) / 2, n = 28;
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * Math.PI) / n, s = ((i + 1) * 2 * Math.PI) / n;
      const section = [[r - 0.03, 0.17], [r, -0.07], [r - 0.06, -0.17], [r - 0.24, -0.15], [r - 0.22, 0.15]];
      section.forEach(([q, w], k) => { const [o, v] = section[(k + 1) % 5]; p.quad([turn(q, l + m * w, t), turn(o, l + m * v, t), turn(o, l + m * v, s), turn(q, l + m * w, s)], BLACK); });
    }
    for (let i = 0; i < 6; i++) p.bar(turn(0.2, l, (i * Math.PI) / 3 + 0.26), turn(r - 0.2, l, (i * Math.PI) / 3 + 0.26), 0.11, BLACK, 6);
    p.bar([0, l - 0.24, z], [0, l + 0.24, z], 0.28, BLACK, 12);
    p.bar([0, l + m * 0.24, z], [0, l + m * 0.62, z], 0.13, WORN, 10);
    p.box([0.2, l, 0.06], 0.2, 0.26, 0.2, 0x5a4636);
    p.box([-0.2, l, 0.06], 0.2, 0.26, 0.2, 0x5a4636);
  }
  p.bar([0, -gauge / 2, z], [0, gauge / 2, z], 0.13, BLACK, 10);
}

// A rough stone from a ring of corners, drawn in toward its top.
function rock(b, [x, y, long, wide, high, face = 0], ground, color = 0xa9a294, square = false) {
  const t = (face * Math.PI) / 180, n = square ? 4 : 9, z = ground(x, y) + 0.3;
  const ring = (k, h, s) => Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * 2 * Math.PI) / n, j = 1 + 0.1 * Math.sin(i * 7.3 + x * 3 + s), q = (k * j * (square ? Math.SQRT2 : 1)) / 2, u = Math.cos(a) * long * q, v = Math.sin(a) * wide * q;
    return [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t), z + h * (1 + 0.07 * Math.sin(i * 5.1 + y + s))];
  });
  const rows = square ? [ring(1, -0.3, 0), ring(0.97, high * 0.9, 1), ring(0.86, high, 1)] : [ring(0.92, -0.3, 0), ring(1, high * 0.4, 1), ring(0.82, high * 0.85, 2), ring(0.45, high, 3)];
  for (let i = 1; i < rows.length; i++) b.loft(rows[i - 1], rows[i], color, new T.Color(color).offsetHSL(0, 0, 0.05));
}

const blocks = [[-4767.1, 7153.5, 3.4, 2.3, 1.45, -4], [-4765.2, 7151.5, 2.3, 1.6, 1.9, -4], [-4755.3, 7152.6, 2.2, 2, 1.75, 50], [-4754.9, 7154.6, 2.5, 2.1, 1.85, 50], [-4753.6, 7156.8, 2.2, 1.5, 1.1, 50], [-4771.5, 7139, 3.4, 2, 1.3, 20]];
export const boulders = [[-4636.4, 7173.2, 2.7, 1.9, 1.5, 30], [-4640.2, 7171.9, 3, 2, 1.7, 70], [-4643.6, 7173.6, 2.8, 2, 1.4, 10], [-4346.6, 7155.2, 3.6, 2.3, 1.8, 120], [-4343.6, 7152.4, 3.5, 2.2, 1.6, 140], [-4341.2, 7149.2, 2.8, 1.8, 1.1, 115]];
// A plaque faces the path from this stone.
export const marker = [-4313.6, 7149.4, 4.4, 1.9, 2, 38];

function flight(b, ground) {
  const { west, east, foot, rise, tread, count } = steps, z = ground((west + east) / 2, foot) + 0.4, mid = (west + east) / 2;
  for (let i = 0; i < count; i++) {
    const deep = i === count - 1 ? 1.5 : tread + 0.1;
    b.block([mid, foot - i * tread - deep / 2, z - 0.3], [1, 0], east - west, deep, rise * (i + 1) + 0.3, 0x9d9a93, 0xb4b1a9);
  }
  // A rail stands near each side and runs level at both ends.
  for (const x of [west + 1.1, east - 1.1]) {
    const low = [x, foot + 0.1 - tread, z + rise], high = [x, foot - 3.7, z + TOP], at = ([a, c, h], d, t) => [a, c + d, h + t];
    for (const q of [low, high]) { b.tube(q, at(q, 0, 2.9), 0.1, BLACK, 0.1, 8); }
    const line = [at(low, 1.1, 2.9), at(low, 0, 2.9), at(high, 0, 2.9), at(high, -1.1, 2.9)];
    for (let i = 1; i < 4; i++) b.tube(line[i - 1], line[i], 0.08, BLACK, 0.08, 8);
  }
}

// Wooden stakes with one rope, put up to protect the new planting.
const ahead = (from, to, gap) => Array.from({ length: Math.round((to - from) / gap) + 1 }, (_, i) => { const x = from + ((to - from) * i) / Math.round((to - from) / gap); return [x, north(x) + 0.7]; });
export const ropes = [
  [[-4769.4, 7153.4], [-4775, 7153], [-4782, 7153.1], [-4789.5, 7153.2], [-4797, 7153.9]],
  [[-4769.4, 7153.4], [-4768.8, 7151], [-4773.6, 7149.3], [-4781, 7148.9]],
  [[-4794.2, 7168.9], [-4789.9, 7171.6], [-4793.6, 7173.8]],
  [[-4647.6, 7175.9], [-4642.5, 7176.7], [-4637.3, 7177.5], [-4632.4, 7178.3], [-4628.1, 7178.9], [-4621.8, 7179.9], [-4616.1, 7180.3], [-4609.8, 7180.5], [-4601.5, 7180.2]],
  [[-4512, 7185.6], [-4507.4, 7185.2], [-4502.1, 7184.8], [-4496.7, 7184.4], [-4490.5, 7183.9], [-4486, 7183.5], [-4479, 7183], [-4473.2, 7182.5], [-4466.1, 7181.9], [-4459.2, 7181.4], [-4454.6, 7181], [-4449.9, 7180.6], [-4444.5, 7180.2], ...ahead(-4438.7, -4381, 5.8)],
  [[-4375.8, 7160.1], [-4372.2, 7160], [-4368.4, 7159.9], [-4364.5, 7159.8], [-4358.5, 7159.4], [-4352, 7158.2], [-4346, 7156.9], [-4340, 7153.9], [-4337.2, 7149.8], [-4335.9, 7144.9], [-4335.4, 7140.5], [-4335, 7134.4], [-4333, 7127.4], [-4329.6, 7120.2], [-4325.1, 7114], [-4319.3, 7108.7], [-4312.6, 7104.4], [-4305.3, 7101.4], [-4297.6, 7099.8], [-4289.8, 7098.7]],
  [[-4311.9, 7151.8], [-4317.8, 7146.8], [-4321, 7140.2], [-4320.7, 7133.6], [-4317, 7126], [-4311.5, 7119.6], [-4304.5, 7115.1], [-4296.4, 7113], [-4290.3, 7117], [-4289.8, 7125.5], [-4295.9, 7132.8], [-4300.2, 7137.9], [-4304.3, 7142.7], [-4308.2, 7147.4], [-4311.9, 7151.8]],
];
function fenceOff(b, ground) {
  for (const line of ropes) {
    const shut = line.length > 3 && line[0][0] === line.at(-1)[0];
    const tops = line.map(([x, y], i) => {
      const z = ground(x, y) + bank(x, y) + 0.35, h = 2.95 + 0.14 * Math.sin(i * 4.7 + x), a = 0.11 * Math.sin(i * 2.9 + y), c = 0.09 * Math.cos(i * 3.7);
      if (!shut || i) b.tube([x, y, z - 0.2], [x + a, y + c, z + h], 0.085, WOOD, 0.085, 4);
      return [x + a * 0.85, y + c * 0.85, z + h - 0.35];
    });
    for (let i = 1; i < tops.length; i++) {
      const [p, q] = [tops[i - 1], tops[i]], sag = 0.045 * Math.hypot(q[0] - p[0], q[1] - p[1]), at = (t) => p.map((v, k) => v + (q[k] - v) * t - (k === 2 ? sag * 4 * t * (1 - t) : 0));
      for (let k = 0; k < 4; k++) b.tube(at(k / 4), at((k + 1) / 4), 0.045, ROPE, 0.045, 5);
    }
  }
}

const walk = (line, gap) => line.slice(1).flatMap(([c, d], i) => {
  const [a, b] = line[i], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / gap));
  return Array.from({ length: n + (i === line.length - 2) }, (_, k) => [a + ((c - a) * k) / n, b + ((d - b) * k) / n]);
});
// The bus yard's fence stands taller where it has no wall behind it.
const tall = (x, y) => (y > 7159 && x > -4592 ? 5.2 : 6.6);
function chainLink(g, b, ground) {
  const p = [], uv = [], ix = [];
  for (const [line, high] of [[yard, tall], [street, () => 5.2]]) {
    const posts = walk(line, 9);
    let run = 0;
    posts.forEach(([x, y], i) => {
      const z = ground(x, y) + 0.35, h = high(x, y);
      b.tube([x, y, z - 0.3], [x, y, z + h + 0.1], 0.1, STEEL, 0.1, 6);
      if (!i) return;
      const [a, c] = posts[i - 1], w = ground(a, c) + 0.35, k = high(a, c), n = p.length / 3, l = Math.hypot(x - a, y - c);
      b.tube([a, c, w + Math.min(h, k)], [x, y, z + h], 0.065, STEEL, 0.065, 5);
      for (const [q, r, s, t, u] of [[a, c, w, Math.min(h, k), run], [x, y, z, h, run + l]]) for (const v of [0.1, t]) { p.push(q, s + v, -r); uv.push(u / 0.5, v / 0.5); }
      ix.push(n, n + 2, n + 3, n, n + 3, n + 1);
      run += l;
    });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(ix);
  geometry.computeVertexNormals();
  const link = new T.MeshLambertMaterial({ map: chain(128), transparent: true, depthWrite: false, side: T.DoubleSide });
  link.userData.sharedMap = true;
  const m = new T.Mesh(geometry, link);
  m.name = "Linear Park chain link";
  g.add(m);
  // The low concrete wall of the yard, just behind its fence.
  const wall = walk([[-4379, 7158.9], [-4463.5, 7166.3], [-4577, 7175.1]], 12);
  for (let i = 1; i < wall.length; i++) {
    const [[a, c], [x, y]] = [wall[i - 1], wall[i]], edge = (q, r, h) => [[q, r, ground(q, r) + h], [q - 0.06, r - 0.7, ground(q, r) + h]];
    b.loft([...edge(a, c, 0), ...edge(x, y, 0).reverse()], [...edge(a, c, 1.75), ...edge(x, y, 1.75).reverse()], 0x9b978c, 0xaaa69b);
  }
}
const iron = [[[-4766.5, 7244.2], [-4731, 7214.6], [-4703.3, 7205.3], [-4663.8, 7201], [-4647, 7199.6]], [[-4641.6, 7199.1], [-4585, 7194.3]]];
function pickets(b, ground) {
  for (const line of iron) {
    const posts = walk(line, 7.5);
    posts.forEach(([x, y], i) => {
      const z = ground(x, y) + 0.3;
      b.tube([x, y, z - 0.2], [x, y, z + 4.1], 0.12, BLACK, 0.12, 4);
      if (!i) return;
      const [a, c] = posts[i - 1], w = ground(a, c) + 0.3, n = Math.round(Math.hypot(x - a, y - c) / 0.46);
      for (const h of [0.35, 3.2, 3.75]) b.tube([a, c, w + h], [x, y, z + h], 0.055, BLACK, 0.055, 4);
      for (let k = 1; k < n; k++) {
        const t = k / n, [q, r, s] = [a + (x - a) * t, c + (y - c) * t, w + (z - w) * t];
        b.tube([q, r, s + 0.35], [q, r, s + 3.75], 0.03, BLACK, 0.03, 3);
      }
    });
  }
}

// Park sign, hung from a tall post behind the steps.
export const sign = [-4745.9, 7144.3];
function parkSign(g, b, ground) {
  const [x, y] = sign, z = ground(x, y) + bank(x, y) + 0.3, t = (66 * Math.PI) / 180, u = [Math.cos(t), Math.sin(t)], at = (d, h) => [x + u[0] * d, y + u[1] * d, z + h];
  b.tube(at(0, -0.3), at(0, 14), 0.17, BLACK, 0.15, 10);
  b.tube(at(0, 11.9), at(0, 12.1), 0.23, BLACK, 0.23, 10);
  b.tube(at(0, 14), at(0, 14.2), 0.2, BLACK, 0.24, 10);
  b.tube(at(0, 14.2), at(0, 14.5), 0.24, BLACK, 0.06, 10);
  b.tube(at(0, 11.45), at(3.1, 11.45), 0.05, BLACK, 0.05, 6);
  // Two scrolls stand on the bracket.
  for (const [d, m] of [[0.8, 1], [2.1, -1]]) {
    const curl = Array.from({ length: 15 }, (_, i) => { const a = (i * Math.PI) / 5, r = 0.5 * (1 - i / 19); return at(d + m * r * Math.cos(a), 11.98 + r * Math.sin(a) * 0.9); });
    for (let i = 1; i < curl.length; i++) b.tube(curl[i - 1], curl[i], 0.035, BLACK, 0.035, 5);
  }
  b.block(at(1.65, 7.95), u, 2.7, 0.1, 3.45, BLACK);
  const map = canvasOf(432, 552, (c, w, h) => {
    c.fillStyle = "#17181a";
    c.fillRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = "#eceae4";
    // A white tree stands over the end of the name.
    for (const [a, q, r] of [[318, 268, 62], [352, 222, 50], [290, 214, 46], [372, 292, 42], [270, 300, 34], [330, 320, 46], [322, 180, 34]]) { c.beginPath(); c.arc(a, q, r, 0, 7); c.fill(); }
    c.fillRect(318, 330, 16, 176);
    c.textAlign = "left";
    c.font = "600 31px Georgia, serif";
    c.fillText("City of Cambridge Parks", 36, 66, 360);
    c.fillRect(36, 84, 360, 4);
    c.font = "600 66px Georgia, serif";
    ["Trolley", "Square", "Park"].forEach((s, i) => c.fillText(s, 36, 176 + i * 92));
    c.fillRect(36, 436, 360, 4);
    c.font = "600 32px Georgia, serif";
    c.fillText("Established 2007", 36, 492, 250);
  });
  for (const m of [-1, 1]) {
    const face = new T.Mesh(new T.PlaneGeometry(2.66, 3.4), new T.MeshLambertMaterial({ ...(map ? { map } : { color: BLACK }) }));
    const [a, c, h] = at(1.65, 9.67);
    face.position.set(a - m * u[1] * 0.065, h, -(c + m * u[0] * 0.065));
    face.rotation.y = Math.atan2(-m * u[1], -m * u[0]);
    face.name = "Trolley Square Park sign";
    g.add(face);
  }
}

function plaque(b, ground) {
  const [x, y, , , high, face] = marker, t = ((face - 90) * Math.PI) / 180, n = [-Math.cos(t), -Math.sin(t)], u = [-n[1], n[0]], z = ground(x, y) + 0.3;
  const at = (d, o, h) => [x + u[0] * d + n[0] * o, y + u[1] * d + n[1] * o, z + h];
  b.block(at(0.3, 0.98, high * 0.36), u, 1.75, 0.2, 1, 0x2b2c29);
  b.block(at(0.3, 1.06, high * 0.36 + 0.08), u, 1.6, 0.08, 0.84, 0x4c4a42);
}

// Small fixed things: bollards, covers, drains, the wrapped column by the
// lamp at the parking lot, and what stands on the loop's green.
export const bollards = Array.from({ length: 7 }, (_, i) => [-4545.5 + i * 4, north(-4545.5 + i * 4) + 3.7 - i * 0.25]);
// A shorter black post with a control box stands west of them.
export const control = [-4562.3, 7191.6];
// The low wall of the lot behind the two short walks.
export const lot = [[-4570.2, 7195.4], [-4552.9, 7194.6]];
export const wrapped = [-4465.4, 7182.9];
function fittings(b, ground) {
  const round = (x, y, h, H, r, R, color, n = 10) => b.tube([x, y, ground(x, y) + 0.35 + h], [x, y, ground(x, y) + 0.35 + H], r, color, R, n);
  for (const [x, y] of bollards) { round(x, y, -0.3, 2.75, 0.16, 0.16, 0xa7abac); round(x, y, 2.75, 2.85, 0.16, 0.06, 0xb9bdbe); }
  const [a, c] = control, top = ground(a, c) + 0.35;
  round(a, c, -0.3, 0.45, 0.42, 0.4, BLACK, 12);
  round(a, c, 0.45, 9.1, 0.2, 0.19, BLACK);
  round(a, c, 9.1, 9.8, 0.25, 0.3, BLACK);
  b.block([a - 0.55, c + 0.05, top + 5.6], [1, -0.08], 0.7, 0.6, 1.7, WORN);
  const ends = lot.map(([x, y]) => [x, y, ground(x, y) + 0.3]);
  const foot = (h) => [[...ends[0]], [...ends[1]], [ends[1][0], ends[1][1] + 0.8, ends[1][2]], [ends[0][0], ends[0][1] + 0.8, ends[0][2]]].map(([x, y, z]) => [x, y, z + h]);
  b.loft(foot(-0.3), foot(1.7), CONCRETE, 0xc1beb6);
  const flat = (x, y, w, d, face, color, lift = 0.45, t = 0.04) => { const a = (face * Math.PI) / 180; b.block([x, y, ground(x, y) + lift], [Math.cos(a), Math.sin(a)], w, d, t, color); };
  for (const [x, y, w, d, face] of [[-4377, 7159.8, 2.5, 1.4, -5], [-4699.6, 7165.4, 2.4, 1.4, 8], [-4455.5, 7182.2, 2.4, 1.4, -5], [-4622.5, 7194.6, 2.6, 1.5, 5]]) { flat(x, y, w, d, face, 0x8f8b80, 0.4, 0.07); flat(x, y, w - 0.2, d - 0.2, face, 0xaaa698, 0.47, 0.02); }
  for (const [x, y, s] of [[-4469.9, 7180, 1.9], [-4458.6, 7180.1, 1.4]]) {
    flat(x, y, s + 0.25, s + 0.25, -5, 0x4b4641, 0.44, 0.02);
    for (let k = -3; k <= 3; k++) flat(x + (k * s) / 7, y - (k * s * 0.087) / 7, 0.11, s, -5, 0x1f1f1f, 0.462, 0.006);
  }
  const [x, y] = wrapped, z = ground(x, y) + 0.35;
  b.block([x, y, z - 0.2], [1, -0.08], 2.6, 2, 0.32, CONCRETE);
  b.block([x, y, z], [1, -0.08], 1.35, 0.9, 2.5, 0x4a4034);
  b.block([x, y, z + 2.5], [1, -0.08], 1.55, 1.1, 6.2, 0x141517);
  // The concrete curb beside the building at the end of the path's north side.
  const curb = walk([[-4378, north(-4378) + 0.35], [-4322, north(-4322) + 0.35]], 8);
  for (let i = 1; i < curb.length; i++) {
    const [[a, c], [q, r]] = [curb[i - 1], curb[i]];
    const edge = (e, n, h) => [[e, n - 0.3, ground(e, n) + h], [e, n + 0.35, ground(e, n) + h]];
    b.loft([...edge(a, c, 0), ...edge(q, r, 0).reverse()], [...edge(a, c, 1.05), ...edge(q, r, 1.05).reverse()], 0xc1beb6, 0xcfccc4);
  }
  // On the green: a hydrant, a steel standpipe and a tall green post.
  round(-4262, 7145.6, -0.1, 0.2, 0.42, 0.42, 0x7e2b2e);
  round(-4262, 7145.6, 0.2, 1.35, 0.27, 0.25, 0x8c3034);
  round(-4262, 7145.6, 1.35, 1.75, 0.33, 0.1, 0x8c3034);
  const arm = ground(-4262, 7145.6) + 1.4;
  b.tube([-4262.5, 7145.6, arm], [-4261.5, 7145.6, arm], 0.14, 0x7e2b2e, 0.14, 8);
  round(-4265, 7135, 0, 1.9, 0.2, 0.2, 0xaeb2b4, 12);
  round(-4265, 7135, 1.9, 2.4, 0.27, 0.27, 0xbec2c4, 12);
  round(-4277, 7153.4, -0.2, 0.5, 0.85, 0.8, 0x22352e, 14);
  round(-4277, 7153.4, 0.5, 2.2, 0.6, 0.42, 0x2a4037, 12);
  round(-4277, 7153.4, 2.2, 4.6, 0.36, 0.36, 0x2a4037, 12);
  round(-4277, 7153.4, 4.6, 18, 0.33, 0.24, 0x2a4037, 12);
}

export function linearPath(g, x, y, terrain, grass) {
  if (!nearLinearPark(x + 200, y) && !nearLinearPark(x, y) && !nearLinearPark(x - 400, y)) return null;
  const ground = (a, c) => terrain.elevationAt(a, c);
  surfaces(g, ground, grass);
  const b = batch(), raised = (a, c) => ground(a, c) + bank(a, c);
  for (const c of columns) column(b, c, ground);
  for (const c of lamps) lamp(b, c, ground);
  for (const c of racks) rack(b, c, ground);
  wheelset(b, ground);
  flight(b, ground);
  blocks.forEach((c, i) => rock(b, c, i === 5 ? raised : ground, 0xaba699, true));
  for (const c of boulders) rock(b, c, ground);
  rock(b, marker, ground, 0xa39a8c);
  plaque(b, ground);
  fenceOff(b, ground);
  chainLink(g, b, ground);
  pickets(b, ground);
  parkSign(g, b, ground);
  fittings(b, ground);
  const m = b.mesh("Linear Park path furniture");
  g.add(m);
  // The new lamps light the path at night with the City's others.
  for (const [a, c] of lamps) g.userData.lampHeads?.push(new T.Vector3(a, ground(a, c) + LAMP - 0.8, -c));
  const post = ([a, c], wide, high) => addBarrier(m, [[a - 0.01, c], [a + 0.01, c]], wide, high, undefined, true);
  for (const c of columns) post(c, 1.9, 7);
  for (const c of lamps) post(c, 0.6, 9);
  for (const c of racks) post(c, 0.4, 3);
  for (const c of bollards) post(c, 0.3, 2.9);
  for (const c of [...boulders, ...blocks, marker]) post(c, c[2] * 0.6, c[4] + 0.6);
  post(wrapped, 1.5, 8);
  post(control, 0.5, 9);
  addBarrier(m, lot.map(([x, y]) => [x, y + 0.4]), 0.8, 1.9, undefined, true);
  post(sign, 0.3, 9);
  addBarrier(m, [[wheels.x - 3, wheels.y - 0.4], [wheels.x + 3, wheels.y + 0.4]], 2, 2.6, undefined, true);
  for (const line of [yard, street, ...iron]) addBarrier(m, line, 0.3, 5, undefined, true);
  return m;
}
