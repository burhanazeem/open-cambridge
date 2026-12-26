// Values in a city-sized map are in latitude degrees with longitude scaled
// at Cambridge. Distances used for the estimates come from the Python build.
const KX = Math.cos(42.375 * Math.PI / 180);

export function mapFace({properties, geometry}) {
  const lines = geometry.type === "MultiLineString" ? geometry.coordinates : [geometry.coordinates];
  const paths = lines.map(line => line.map(([x, y]) => [x * KX, y]));
  const points = paths.flat(), xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let longest, length = 0;
  // Never join separate lengths across a gap for a label, hit test or stroke.
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d > length) {
        length = d;
        longest = [a, b];
      }
    }
  }
  return {...properties, paths, box, longest};
}

export function nearestFace(faces, x, y, reach) {
  let best = reach, found = null;
  for (const f of faces) {
    if (x < f.box[0] - best || x > f.box[2] + best || y < f.box[1] - best || y > f.box[3] + best) continue;
    for (const path of f.paths) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], u = b[0] - a[0], v = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1)));
        const d = Math.hypot(x - a[0] - t * u, y - a[1] - t * v);
        if (d < best) {
          best = d;
          found = f;
        }
      }
    }
  }
  return found;
}

// Keep old block links working and give street selections their own URL.
export const streetHash = name => "#street=" + encodeURIComponent(name);
export const faceHash = id => "#" + encodeURIComponent(id);

export function selection(hash) {
  if (!hash || hash === "#") return {kind: "home"};
  if (hash === "#method" || hash === "#check") return {kind: "section"};
  try {
    if (hash.startsWith("#street=")) return {kind: "street", key: decodeURIComponent(hash.slice(8))};
    return {kind: "face", key: decodeURIComponent(hash.slice(1))};
  } catch {
    return {kind: "invalid"};
  }
}

function searchKey(value) {
  return value.trim().toLowerCase().replaceAll(".", "").replace(/\s+/g, " ")
    .replace(/^mass\b/, "massachusetts").replace(/\bavenue$/, "ave")
    .replace(/\bstreet$/, "st").replace(/\broad$/, "rd").replace(/\bplace$/, "pl");
}

export function matchingStreets(names, value) {
  const term = searchKey(value);
  if (!term) return [];
  const rank = key => key === term ? 0 : key.startsWith(term) ? 1 : 2;
  return Array.from(names, name => ({name, key: searchKey(name)}))
    .filter(({key}) => key.includes(term))
    .sort((a, b) => rank(a.key) - rank(b.key) || a.name.localeCompare(b.name))
    .slice(0, 12).map(({name}) => name);
}
