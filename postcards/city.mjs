import { createMapSearch, dataFile, fallback } from "./library.mjs";

import { districtStops } from "../viewer/district-stops.mjs";
import { placeFor } from "../viewer/places.mjs";

export const starts = [
  ["Central Square", 2165, -4570, -30, 730],
  ["Harvard Square", -1880, -1610, 30, 700],
  ["Cambridgeport", 114, -6855, -30, 545],
  ["Inman Square", 3120, -1540, 30, 665],
  ["Harvard Yard", -1361, -1350, 150, 785],
  ["Kendall Square", 7010, -5630, 30, 1020],
  ["Porter Square", -1950, 3750, -60, 775],
  ["East Cambridge", 8880, -2530, 15, 725],
];

export function preset(index) {
  const [name, x, y, angle, span] = starts[index];
  return { x, y, angle, span, label: name, title: name, walk: pointLink(x, y) };
}

function streetTitle(label) {
  return label.replace(/^(?:rear )?\d+[^ ]*(?: 1\/2)?\s+/i, "") || "Cambridge";
}

// Fit the subject in the middle of the print. Tall subjects move down
// slightly on paper so their tops stay inside the frame.
function frame(b) {
  const [x0,y0,x1,y1] = bounds(b[3]);
  const h = b[6]?.[4] ?? b[1] ?? 0;
  const depth = ((x1-x0)*.5 + (y1-y0)*.866) * .635;
  const span = Math.min(1300, Math.max(555, (depth + h*.773)*2.42, Math.hypot(x1-x0,y1-y0)*1.25));
  const offset = Math.max(0, .39*h - .03*span) / .635;
  return { x: (x0+x1)/2 - offset*.5, y: (y0+y1)/2 + offset*.866, span };
}

function bounds(polys) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of polys) {
    const ring = p[0];
    for (let i = 0; i < ring.length; i += 2) {
      const x = ring[i] / 10, y = ring[i + 1] / 10;
      x0 = Math.min(x, x0); y0 = Math.min(y, y0);
      x1 = Math.max(x, x1); y1 = Math.max(y, y1);
    }
  }
  return [x0, y0, x1, y1];
}

// Walk tiles are keyed by footprint row, not the nonunique City ID.
// The buffers are the source geometry. Project copies only.
export function readTile(data, tile) {
  const u = new Uint32Array(data), f = new Float32Array(data);
  if (data.byteLength !== tile.bytes || u[0] !== tile.count) throw Error("Incomplete tile " + tile.id);
  const models = new Map();
  let at = 1;
  for (let i = 0; i < u[0]; i++) {
    const row = u[at], floor = f[at + 1], vertices = u[at + 2] * 3, indices = u[at + 3] * 3;
    at += 4;
    const v = f.subarray(at, at + vertices);
    at += vertices;
    const index = u.subarray(at, at + indices);
    at += indices;
    models.set(row, { vertices: v, floor, index });
  }
  if (at !== u.length) throw Error("Unexpected tile length");
  return models;
}

export async function loadCity() {
  const [sites, streets, addresses, index] = await Promise.all(
    ["sites.dat", "streets.json.gz", "addresses.json.gz", "tiles/index.json"].map(path => dataFile("../walk/" + path)),
  );
  return prepare(sites, streets, addresses, index, async tile => {
    const res = await fetch("../walk/tiles/" + tile.file);
    if (!res.ok) throw Error("Unavailable mesh");
    return readTile(await res.arrayBuffer(), tile);
  });
}

export function prepare({ P, B, water }, streets, addresses, index, load) {
  const catalog = new Map(index.tiles.map(t => [t.id, t]));
  const cache = new Map();
  function tiles(id) {
    if (!cache.has(id)) {
      const promise = load(catalog.get(id)).catch(() => { cache.delete(id); return new Map(); });
      cache.set(id, promise);
    }
    return cache.get(id);
  }
  const search = createMapSearch(P, B, addresses);
  const blocks = B.filter(b => b[2] !== "BORDER").map(b => ({ b, box: bounds(b[3]) }));
  const layers = {};
  for (const name of ["water", "roads", "drives", "parking", "islands", "walks", "markings"]) {
    layers[name] = (name === "water" ? water : streets[name]).map(poly => ({ poly, box: bounds([poly]) }));
  }
  const byRow = new Map(blocks.map(({ b }) => [b[4], b]));
  const district = new Map(districtStops.map(stop => {
    const building = byRow.get(stop.row);
    const loc = P[building[5][0]?.[0]]?.[2];
    return [stop.id, {
      ...frame(building), angle: stop.id === "reading" ? -20 : 30, loc, row: stop.row, label: stop.name, title: stop.name.split(" · ")[0],
      walk: "district=" + stop.id,
    }];
  }));
  const mit = placeFor("mit");
  const names = [
    ...starts.map((_,i) => preset(i)),
    { label: mit.title, title: "Stata Center", x: mit.origin[0], y: mit.origin[1], walk: "place=mit", span: 875 },
    ...district.values(),
  ];
  const plain = name => name.toLowerCase().replace(/[^a-z0-9]/g, "");
  function find(text) {
    const typed = text.trim().replace(/\bdrive$/i, "Dr").replace(/\bboulevard$/i, "Blvd")
      .replace(/\bparkway$/i, "Pkwy").replace(/\blane$/i, "Ln").replace(/\bplace$/i, "Pl");
    const key = plain(typed) === "harvarduniversity" ? "harvardyard" : plain(typed);
    const hall = ["cityhall", "cambridgecityhall"].includes(key);
    const library = ["publiclibrary", "cambridgepubliclibrary", "cambridgelibrary"].includes(key);
    const named = library ? [district.get("library"), district.get("reading")] :
      names.filter(n => /[a-z]/.test(key) && plain(n.label).includes(key)).sort((a,b) =>
        plain(a.label).indexOf(key) - plain(b.label).indexOf(key));
    const hits = search(hall ? "795 Massachusetts Ave" : typed, 7).map(hit => {
      const { label, lot, building, landmark, point } = hit;
      const p = P[lot];
      // A lot can contain several buildings. Only a unique, primary match
      // qualifies for a row link. A bare door can have no parcel at all.
      const candidates = !p || !building ? [] : blocks.filter(({ b }) =>
        b[0] === building && b[2] === "BLDG" && b[5][0]?.[0] === lot);
      const chosen = landmark || (candidates.length === 1 ? candidates[0].b : null);
      const center = chosen ? frame(chosen) : { x: point?.[0] ?? p[3], y: point?.[1] ?? p[4] };
      const title = landmark ? label : streetTitle(label);
      const walk = p ? p[2] + (chosen ? "~row-" + chosen[4] : "") : pointLink(center.x, center.y);
      const cityHall = hall && chosen?.[4] === 5030 && chosen[0] === "517-38";
      return { ...hit, ...center, label: cityHall ? "Cambridge City Hall" : label || "Lot " + p[1],
        mapLot: p?.[1], loc: p?.[2], row: chosen?.[4], title: cityHall ? "City Hall" : title, walk };
    });
    return [...named, ...hits].slice(0, 7);
  }
  async function nearby(x, y, span) {
    const r = span * .9 + 150;
    const inside = ({ box: [left, bottom, right, top] }) =>
      right >= x - r && left <= x + r && top >= y - r && bottom <= y + r;
    const local = blocks.filter(inside);
    const data = {};
    for (const [name, layer] of Object.entries(layers)) data[name] = layer.filter(inside).map(entry => entry.poly);
    data.trees = streets.trees.filter(([a,b]) => Math.abs(a / 10 - x) < r && Math.abs(b / 10 - y) < r);
    const ids = new Set(local.map(({ b }) => b[6]?.[3]).filter(Boolean));
    const loaded = new Map(await Promise.all([...ids].map(async id => [id, await tiles(id)])));
    let missing = 0;
    data.solids = local.map(({ b }) => {
      const model = loaded.get(b[6]?.[3])?.get(b[4]);
      if (b[6] && !model) missing++;
      return { b, mesh: model || fallback(b) };
    });
    for (const id of cache.keys()) if (cache.size > 8 && !ids.has(id)) cache.delete(id);
    return { ...data, missing };
  }
  // A row, building ID, primary parcel and address must all agree with
  // this snapshot, just as they do for the building notes in Walk.
  function locate({ row, building, parcel, address }) {
    const b = byRow.get(row);
    if (!b || b[2] !== "BLDG" || b[0] !== building) return null;
    const p = P[b[5][0]?.[0]];
    if (!p || p[2] !== parcel || p[0] !== address) return null;
    const [x0,y0,x1,y1] = bounds(b[3]);
    return {
      ...frame(b), cx: (x0+x1)/2, cy: (y0+y1)/2, label: address, row, loc: parcel,
      walk: parcel + "~row-" + row, title: streetTitle(address),
    };
  }
  return { nearby, find, district, locate };
}

export function pointLink(x, y) {
  return "point=" + Math.round(x) + "," + Math.round(y);
}
