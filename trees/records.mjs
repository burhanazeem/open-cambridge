// The street atlas stores east and north in tenths of a US survey foot.
// All calculations and map positions below use US survey feet.
export const reach = 100;
export const radius = 250;
export const others = "*";
export const palette = new Map([
  ["Maple", "#c65a32"],
  ["Oak", "#20654f"],
  ["Honeylocust", "#788528"],
  ["Cherry", "#c33e70"],
  ["Ginkgo", "#de9116"],
  [others, "#1c7887"],
  ["", "#7d8294"],
]);
export const category = name => palette.has(name) ? name : others;
export const display = name => name === others ? "Other names" : name || "No label";

export function bounds(points) {
  const box = { left: Infinity, right: -Infinity, top: -Infinity, bottom: Infinity };
  for (const {x, y} of points) {
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.bottom = Math.min(box.bottom, y);
    box.top = Math.max(box.top, y);
  }
  return box;
}

function line(coordinates) {
  const points = [];
  for (let i = 0; i < coordinates.length; i += 2)
    points.push({x: coordinates[i] / 10, y: coordinates[i + 1] / 10});
  return {points, ...bounds(points)};
}

export function records(data) {
  const labels = new Map();
  const trees = data.trees.map(([row, east, north, name, wire]) => {
    labels.set(name, (labels.get(name) || 0) + 1);
    return {row, name, x: east / 10, y: north / 10, wire: Boolean(wire), group: category(name)};
  });
  const streets = new Map();
  for (const [name, paths] of data.streets) {
    if (!streets.has(name)) streets.set(name, []);
    streets.get(name).push(...paths.map(line));
  }
  return {
    trees, labels, streets, sources: data.sources, date: data.date,
    outline: data.outline.map(line), water: data.water.map(shape => shape.map(line)),
    // Prefer longer corridors on a prefix tie (Garden St before Garden Ct).
    names: [...streets.keys()].filter(Boolean).sort((a,b) =>
      streets.get(b).length - streets.get(a).length || a.localeCompare(b, "en")),
  };
}

// Squared distance to a polyline, including the ends. The bounding box
// rejects distant segments and keeps a citywide street search inexpensive.
export function distance2({x, y}, path, limit = Infinity) {
  if (x < path.left - limit || x > path.right + limit ||
      y < path.bottom - limit || y > path.top + limit) return Infinity;
  let best = Infinity;
  const points = path.points;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const dot = (x - a.x) * dx + (y - a.y) * dy;
    const u = Math.max(0, Math.min(1, dot / (dx * dx + dy * dy || 1)));
    best = Math.min(best, (x - a.x - u * dx) ** 2 + (y - a.y - u * dy) ** 2);
  }
  return best;
}

export function nearestStreet(streets, tree) {
  let name = "", distance = Infinity;
  for (const [key, lines] of streets) {
    if (!key) continue;
    for (const path of lines) {
      const d = Math.sqrt(distance2(tree, path, distance));
      if (d < distance) { name = key; distance = d; }
    }
  }
  return {name, distance};
}

export function nearStreet(records, street) {
  if (!street) return records.trees;
  const lines = records.streets.get(street);
  return records.trees.filter(tree => lines.some(path => distance2(tree, path, reach) <= reach ** 2));
}

export function byLabel(trees, label) {
  if (label === null) return trees;
  return trees.filter(tree => label === others ? tree.group === others : tree.name === label);
}

// Keep each matching source row. Use the precise atlas coordinates here,
// before rounding them to whole feet for a Walk link.
export function recordsAt(trees, point) {
  return trees.filter(t => t.x===point.x && t.y===point.y);
}

export function chooseAt(trees, picked, selected) {
  if (!selected || selected.x!==picked.x || selected.y!==picked.y) return picked;
  const here = recordsAt(trees,picked);
  return here[(here.indexOf(selected)+1)%here.length];
}

// A straight-line circle, restricted to the rows in the published map.
// The center tree itself is included, even if another row shares its point.
export function treeCircle(trees, center) {
  let total = 0, same = 0;
  for (const t of trees) {
    if ((t.x-center.x)**2 + (t.y-center.y)**2 > radius**2) continue;
    total++;
    if (t.name===center.name) same++;
  }
  return {total,same};
}

export function streetSearch(names, query) {
  const key = name => name.toLowerCase().trim().replace(/\bmassachusetts\b/g, "mass")
    .replace(/\bmount\b/g, "mt").replace(/\bstreet\b/g, "st").replace(/\bavenue\b/g, "ave")
    .replace(/\broad\b/g, "rd").replace(/\bdrive\b/g, "dr").replace(/[^a-z0-9]/g, "");
  const q = key(query);
  if (!q) return [];
  const rank = n => n === q ? 0 : n.startsWith(q) ? 1 : 2;
  return names.filter(n => key(n).includes(q)).sort((a,b) => rank(key(a)) - rank(key(b)));
}

export function hashFor({street, label, selected, date}) {
  const params = new URLSearchParams();
  if (street) params.set("street", street);
  if (label !== null) params.set("label", label);
  if (selected) {
    params.set("date", date);
    params.set("row", selected.row);
  }
  return params.size ? "#" + params : "";
}

export function shareURL({origin, pathname}, state) {
  return origin + pathname + hashFor(state);
}

export function readHash(data, hash) {
  const params = new URLSearchParams(hash.slice(1));
  const street = params.get("street") || "", label = params.get("label");
  if ((street && !data.streets.has(street)) ||
      (label !== null && label !== others && !data.labels.has(label))) return null;
  let selected = null;
  if (params.has("row")) {
    if (params.get("date") !== data.date) return null;
    selected = byLabel(nearStreet(data, street), label).find(t => String(t.row) === params.get("row"));
    if (!selected) return null;
  }
  return {street, label, selected};
}
