// Local place signs in the street view, from data/storefronts.json.
//
// A sign stands above ground-floor height on the side of the matched footprint that faces the
// address's street. That is a drawing position, not a surveyed door. A place with no matched
// building is drawn at its City point only when that point is outside every footprint. A food
// truck is drawn only on the weekdays its permit filed for that spot. Signs appear within
// walking range and only with a clear line past the footprints, so the skyline stays open.
// level(point, building) gives the ground elevation that the sign's height counts from.
import * as T from "three";
import { labelMaterials } from "./label-materials.mjs";
import { cambridgeTime, COLORS, DAY_NAMES, drawIcon, loadStorefronts, mapItems, stateOf } from "./storefronts.js";

export const RANGE = 240;
const MAX = 14, MERGE_FT = 11, OUT_FT = 2, BOARD = 132, FT_PER_PX = 0.027, HEIGHT = 10.2;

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
  const states = items.map((i) => ({ item: i, ...stateOf(i, date) }));
  const rank = { open: 0, unknown: 1, closed: 2 };
  states.sort((a, b) => rank[a.state] - rank[b.state] || a.item.name.localeCompare(b.item.name));
  const [first] = states, more = states.length - 1;
  return { name: first.item.name, category: first.item.category, more, state: first.state,
    status: first.label, ordered: states.map((s) => s.item) };
}

// A plain cream board as wide as its name: the category disc, the name and one status line.
function paint(sign) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  const big = "700 38px Instrument, system-ui, sans-serif", small = "600 27px Instrument, system-ui, sans-serif";
  const suffix = sign.more ? "  +" + sign.more : "";
  g.font = big;
  let name = sign.name;
  while (name.length > 4 && g.measureText(name + suffix).width > 350) name = name.replace(/…$/, "").slice(0, -1).trimEnd() + "…";
  const nameWide = g.measureText(name + suffix).width;
  g.font = small;
  const text = Math.ceil(Math.max(nameWide, Math.min(350, g.measureText(sign.status).width + 26)));
  c.width = 122 + text + 34;
  c.height = BOARD + 30;
  // Stem, then board.
  g.strokeStyle = g.fillStyle = "#263752";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(c.width / 2, BOARD - 4);
  g.lineTo(c.width / 2, c.height);
  g.stroke();
  g.beginPath();
  g.roundRect(4, 4, c.width - 8, BOARD - 8, 26);
  g.fillStyle = "#fcf4e5";
  g.fill();
  g.lineWidth = 4;
  g.stroke();
  g.save();
  g.translate(64, BOARD / 2);
  drawIcon(g, sign.category, 40);
  g.restore();
  g.textBaseline = "middle";
  g.fillStyle = "#263752";
  g.font = big;
  g.fillText(name + suffix, 122, 47);
  g.beginPath();
  g.arc(131, 91, 8, 0, Math.PI * 2);
  g.fillStyle = COLORS[sign.state];
  g.fill();
  g.font = small;
  g.fillStyle = sign.state === "open" ? COLORS.open : "#4a5a70";
  g.fillText(sign.status, 148, 92, 324);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new T.SpriteMaterial({ map, fog: false, toneMapped: false, depthTest: false, depthWrite: false });
  material.userData.size = [c.width * FT_PER_PX, c.height * FT_PER_PX];
  return material;
}

export async function walkStorefronts(scene, { byRow, buildings, streetPoint, inside, date = () => new Date(), level = () => 0 }) {
  const data = await loadStorefronts();
  const items = mapItems(data), positions = new Map();
  const group = new T.Group();
  group.name = "Local place signs";
  group.visible = false;
  scene.add(group);
  const pool = [];
  const materials = labelMaterials(2 * MAX, paint);
  function material(text) {
    const key = [text.name, text.category, text.more, text.state, text.status].join("|");
    return materials.get(key, text);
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
      const grow = Math.max(0.5, Math.min(1.7, gap / 48)), [wide, high] = sprite.material.userData.size;
      sprite.scale.set(wide * grow, high * grow, 1);
      sprite.position.set(sign.at[0], level(sign.at, byRow.get(sign.items.find((i) => i.row)?.row)) + HEIGHT, -sign.at[1]);
      sprite.renderOrder = 1000 - Math.round(gap);
      sprite.userData.items = text.ordered;
      sprite.visible = true;
      n++;
    }
    for (let i = n; i < pool.length; i++) pool[i].visible = false;
    materials.trim(pool);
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
      if (!on && last) {
        last = null;
        for (let i = 0; i < shown; i++) pool[i].visible = false;
        shown = 0;
        materials.clear();
      }
    },
    get visible() { return group.visible; },
  };
}
