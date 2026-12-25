// Food and shop signs in the street view, from data/storefronts.json.
//
// A sign stands above ground-floor height on the side of the matched footprint that faces the
// address's street. That is a drawing position, not a surveyed door. A place with no matched
// building is drawn at its City point only when that point is outside every footprint. A food
// truck is drawn only on the weekdays its permit filed for that spot. Signs appear within
// walking range and only with a clear line past the footprints, so the skyline stays open.
import * as T from "three";
import { cambridgeTime, COLORS, DAY_NAMES, evaluateHours, loadStorefronts, mapItems } from "./storefronts.js";

export const RANGE = 240;
const MAX = 14, MERGE_FT = 11, OUT_FT = 2, SIGN_FT = 9.5, HEIGHT = 10.2;

// The point on a footprint's outer rings (tenth-foot, flat) nearest to p, in feet.
export function nearestEdge(polygons, [x, y]) {
  let best = null;
  for (const rings of polygons) {
    const r = rings[0];
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length;
      const ax = r[i] / 10, ay = r[i + 1] / 10, dx = r[j] / 10 - ax, dy = r[j + 1] / 10 - ay, L2 = dx * dx + dy * dy;
      const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)) : 0;
      const at = [ax + t * dx, ay + t * dy], gap = Math.hypot(at[0] - x, at[1] - y);
      if (!best || gap < best.gap) best = { at, gap };
    }
  }
  return best?.at || null;
}

// Where the sign goes: on the wall nearest the street point, a little way out toward the street.
export function frontOf(polygons, street) {
  const wall = nearestEdge(polygons, street);
  if (!wall) return null;
  const dx = street[0] - wall[0], dy = street[1] - wall[1], length = Math.hypot(dx, dy);
  return length < 0.01 ? wall : [wall[0] + (dx / length) * OUT_FT, wall[1] + (dy / length) * OUT_FT];
}

// True when the straight line between two ground points crosses no footprint wall.
export function clearView(from, to, buildings) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const lowX = Math.min(from[0], to[0]), highX = Math.max(from[0], to[0]);
  const lowY = Math.min(from[1], to[1]), highY = Math.max(from[1], to[1]);
  for (const b of buildings) {
    if (b.box[0] > highX || b.box[2] < lowX || b.box[1] > highY || b.box[3] < lowY) continue;
    for (const rings of b[3]) {
      const r = rings[0];
      for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length;
        const ax = r[i] / 10, ay = r[i + 1] / 10, ex = r[j] / 10 - ax, ey = r[j + 1] / 10 - ay;
        const cross = dx * ey - dy * ex;
        if (!cross) continue;
        const t = ((ax - from[0]) * ey - (ay - from[1]) * ex) / cross;
        const s = ((ax - from[0]) * dy - (ay - from[1]) * dx) / cross;
        if (t > 0 && t < 0.985 && s >= 0 && s <= 1) return false;
      }
    }
  }
  return true;
}

// Places grouped into signs. streetPoint(point, address) gives the nearest point on that street.
// cache holds each item's position, so the street search runs once per place.
export function placeSigns(items, byRow, streetPoint, inside, cache = new Map()) {
  const signs = [];
  for (const item of items) {
    if (!cache.has(item.key)) {
      const building = item.row ? byRow.get(item.row) : null;
      cache.set(item.key, building ? frontOf(building[3], streetPoint(item.at, item.address))
        : inside(item.at) ? null : item.at);
    }
    const at = cache.get(item.key);
    if (!at) continue;
    const near = signs.find((s) => Math.hypot(s.at[0] - at[0], s.at[1] - at[1]) < MERGE_FT);
    if (near) near.items.push(item);
    else signs.push({ at, items: [item] });
  }
  return signs;
}

// A truck counts only on a weekday its permit filed for that spot.
export const onSchedule = (item, date) => !item.truck || item.days.includes(DAY_NAMES[cambridgeTime(date).weekday]);

export function signText(items, date) {
  const states = items.map((i) => ({ item: i, ...evaluateHours(i.spec, date) }));
  const rank = { open: 0, unknown: 1, closed: 2 };
  states.sort((a, b) => rank[a.state] - rank[b.state] || a.item.name.localeCompare(b.item.name));
  const [first] = states, more = states.length - 1;
  return { name: first.item.name, more, state: first.state,
    status: first.label.replace(/ \(holiday.*\)$/, ""), ordered: states.map((s) => s.item) };
}

function paint(sign) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = 384;
  c.height = 176;
  g.lineJoin = "round";
  // Board.
  g.fillStyle = "#fcf4e5";
  g.strokeStyle = "#263752";
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(8, 18, 368, 132, 18);
  g.fill();
  g.stroke();
  // Stem.
  g.beginPath();
  g.moveTo(192, 150);
  g.lineTo(192, 172);
  g.stroke();
  // Striped awning with a scalloped hem.
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#b4d3c8" : "#176e7b";
    const x = 8 + i * 46;
    g.beginPath();
    g.moveTo(x, 6);
    g.lineTo(x + 46, 6);
    g.lineTo(x + 46, 36);
    g.quadraticCurveTo(x + 23, 62, x, 36);
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#263752";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const font = (size) => "700 " + size + "px Instrument, system-ui, sans-serif";
  const suffix = sign.more ? "  +" + sign.more : "";
  g.font = font(36);
  let name = sign.name;
  while (name.length > 4 && g.measureText(name + suffix).width > 344) name = name.slice(0, -2).trimEnd() + "…";
  g.fillText(name + suffix, 192, 84);
  g.font = "600 25px Instrument, system-ui, sans-serif";
  const width = Math.min(320, g.measureText(sign.status).width);
  g.fillStyle = COLORS[sign.state];
  g.beginPath();
  g.arc(192 - width / 2 - 13, 122, 9, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#263752";
  g.fillText(sign.status, 202, 123, 320);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.SpriteMaterial({ map, fog: false, toneMapped: false, depthTest: false, depthWrite: false });
}

export async function walkStorefronts(scene, { byRow, buildings, streetPoint, inside, date = () => new Date() }) {
  const data = await loadStorefronts();
  const items = mapItems(data), positions = new Map();
  const group = new T.Group();
  group.name = "Food and shop signs";
  group.visible = false;
  scene.add(group);
  const pool = [];
  const materials = new Map();
  function material(text) {
    const key = [text.name, text.more, text.state, text.status].join("|");
    if (!materials.has(key)) materials.set(key, paint(text));
    return materials.get(key);
  }
  let last = null, shown = 0;
  // Redraw for a viewer at (x, y). Returns true when something on screen changed.
  function update(x, y) {
    const when = date(), minute = Math.floor(when.getTime() / 60000);
    if (last && minute === last.minute && Math.hypot(x - last.x, y - last.y) < 3) return false;
    last = { x, y, minute };
    // A sign stands at most a lot's depth from its City point, so look a little past the range.
    const close = items.filter((i) => Math.hypot(i.at[0] - x, i.at[1] - y) <= RANGE + 150);
    const near = placeSigns(close, byRow, streetPoint, inside, positions)
      .map((s) => ({ sign: s, gap: Math.hypot(s.at[0] - x, s.at[1] - y) }))
      .filter((s) => s.gap <= RANGE).sort((a, b) => a.gap - b.gap);
    const around = near.length ? buildings.filter((b) => b.box[0] <= x + RANGE && b.box[2] >= x - RANGE &&
      b.box[1] <= y + RANGE && b.box[3] >= y - RANGE) : [];
    let n = 0;
    for (const { sign, gap } of near) {
      if (n >= MAX) break;
      const today = sign.items.filter((i) => onSchedule(i, when));
      if (!today.length || !clearView([x, y], sign.at, around)) continue;
      const text = signText(today, when);
      let sprite = pool[n];
      if (!sprite) {
        sprite = pool[n] = new T.Sprite();
        sprite.center.set(0.5, 0);
        group.add(sprite);
      }
      sprite.material = material(text);
      // Roughly steady on screen: smaller up close, a little larger down the block.
      const wide = SIGN_FT * Math.max(0.5, Math.min(1.7, gap / 48));
      sprite.scale.set(wide, (wide * 176) / 384, 1);
      sprite.position.set(sign.at[0], HEIGHT, -sign.at[1]);
      sprite.renderOrder = 1000 - Math.round(gap);
      sprite.userData.items = text.ordered;
      sprite.visible = true;
      n++;
    }
    for (let i = n; i < pool.length; i++) pool[i].visible = false;
    shown = n;
    return true;
  }
  // The places on the sign under a ray, nearest sign first, or null.
  function pick(raycaster) {
    if (!group.visible) return null;
    const hit = raycaster.intersectObjects(pool.filter((s) => s.visible), false)[0];
    return hit ? hit.object.userData.items : null;
  }
  return {
    data, group, update, pick,
    get count() { return shown; },
    set visible(on) {
      group.visible = on;
      if (!on) last = null;
    },
    get visible() { return group.visible; },
  };
}
