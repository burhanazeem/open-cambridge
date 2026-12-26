// Offline coverage audit. Run from viewer/ with node coverage.cjs after npm ci.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { parseArgs } = require("node:util");
const { values: args } = parseArgs({
  options: {
    root: { type: "string" },
    commercial: { type: "string" },
    housing: { type: "string" },
    out: { type: "string" },
    check: { type: "boolean" },
    batch: { type: "string" },
    page: { type: "string" },
    size: { type: "string" },
  },
});
const root = path.resolve(args.root || path.join(__dirname, ".."));
const viewer = path.join(root, "viewer");
const out = path.resolve(args.out || path.join(root, "data"));
const url = "https://burhanazeem.github.io/open-cambridge/walk.html#";
const buildingFile = "building-detail.csv",
  streetFile = "street-coverage.csv";
const read = (p) => fs.readFileSync(path.join(root, p));
const csvValue = (v) => {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
};
function csv(rows, fields = Object.keys(rows[0])) {
  return (
    [fields.join(","), ...rows.map((row) => fields.map((k) => csvValue(row[k])).join(","))].join("\n") +
    "\n"
  );
}
const num = (v) => (v ? 1 : 0);
const sum = (rows, f) => rows.reduce((n, r) => n + (Number(f(r)) || 0), 0);
const cmp = (a, b) => (a === b ? 0 : a < b ? -1 : 1);

// Bundle only the local scene builders. Instrument the selected entry plan
// without changing any of its decisions. No Canvas, imagery or GPU required.
async function loadRenderer() {
  const esbuild = createRequire(path.join(viewer, "package.json"))("esbuild");
  const result = await esbuild.build({
    stdin: {
      resolveDir: viewer,
      contents: `
      export * as T from 'three';
      export {houses,ensureTiles,hasModel} from './houses.js';
      export {readCity} from './context.js';
      export {addPilot} from './pilot.js';`,
    },
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
    plugins: [
      {
        name: "coverage",
        setup(build) {
          build.onResolve({ filter: /^\.\/(entry|facades)\.js$/ }, (args) => {
            if (path.basename(args.importer) === "houses.js")
              return { path: args.path, namespace: "audit" };
          });
          build.onLoad({ filter: /.*/, namespace: "audit" }, ({ path: name }) => ({
            resolveDir: viewer,
            contents:
              name === "./facades.js"
                ? `
          export {FACADE_KINDS} from './facades.js';
          export function facadeCanvas(){return null}
        `
                : `
          import {planEntry as plan,addEntry} from './entry.js';
          export {addEntry};
          export function planEntry(params){
            const site=plan(params);
            if(site)params.b.auditEntry={
              mapped_porch_used:+(site.porch?.kind==='porches'),
              mapped_stair_used:+!!site.step, mapped_deck_used:+(site.porch?.kind==='decks'),
              hood_or_canopy:+!!site.roof, porch_posts:+!!site.posts,
              bay_trim_count:site.bays?.length||0
            };
            return site;
          }
        `,
          }));
        },
      },
    ],
  });
  return import(
    "data:text/javascript;base64," + Buffer.from(result.outputFiles[0].contents).toString("base64")
  );
}

async function loadSnapshot(api) {
  // Intercept relative data reads used by the browser and reject other requests.
  const saved = globalThis.fetch;
  try {
    globalThis.fetch = async (relative) => {
      const file = String(relative).split("?")[0];
      assert(/^walk\/[a-zA-Z0-9_.\/-]+$/.test(file) && !file.includes(".."), "Unexpected file " + file);
      return new Response(read(file));
    };
    const data = await api.readCity();
    const { tiles } = JSON.parse(read("walk/tiles/index.json"));
    for (const {
      bbox: [a, b, c, d],
    } of tiles)
      assert.equal(await api.ensureTiles((a + c) / 2, (b + d) / 2), 0, "Missing or corrupt mesh tile");
    assert.equal(
      sum(data.B, (b) => api.hasModel(b[4])),
      sum(tiles, (t) => t.count),
      "Unmatched mesh rows",
    );
    return data;
  } finally {
    globalThis.fetch = saved;
  }
}

function finite(a, row) {
  for (let i = 0; i < a.length; i++)
    if (!Number.isFinite(a[i])) throw Error("Non-finite buffer on row " + row);
}
function checkMesh(mesh, row) {
  const g = mesh.geometry;
  assert(g.attributes.position.count > 0, "Missing vertices on row " + row);
  for (const v of Object.values(g.attributes)) finite(v.array, row);
  if (g.index)
    for (const n of g.index.array) assert(n < g.attributes.position.count, "Bad index on row " + row);
  if (mesh.isInstancedMesh) {
    finite(mesh.instanceMatrix.array, row);
    finite(mesh.instanceColor.array, row);
    assert.equal(mesh.userData.instances.length, mesh.count);
    for (const id of mesh.userData.instances) assert.equal(id, row, "Incorrect instance row");
  } else if (mesh.userData.rows) {
    assert.equal(mesh.userData.rows.length, (g.index?.count || g.attributes.position.count) / 3);
    for (const id of mesh.userData.rows) assert.equal(id, row, "Incorrect triangle row");
  }
}
function pilotSet(api) {
  const group = new api.T.Group();
  const ids = api.addPilot(group, 0, 0, Infinity);
  const built = new Set(),
    materials = new Set();
  for (const mesh of group.children) {
    const id = mesh.userData.bldgID;
    checkMesh(mesh, id);
    built.add(id);
    mesh.geometry.dispose();
    materials.add(mesh.material);
  }
  for (const m of materials) {
    m.map?.dispose();
    m.dispose();
  }
  group.clear();
  assert.deepEqual(built, ids);
  assert.equal(ids.size, 304, "Pilot cohort changed");
  return ids;
}
const noGuide = {
  mapped_porch_used: 0,
  mapped_stair_used: 0,
  mapped_deck_used: 0,
  hood_or_canopy: 0,
  porch_posts: 0,
  bay_trim_count: 0,
};
function closeView(api, group, b, skip, mats, streets) {
  const row = b[4],
    pilot = skip.has(b[0]);
  if (pilot)
    return {
      close_layout: "pilot",
      window_bays: "",
      glass_planes: "",
      trim_instances: "",
      entry_added: "",
      shop_bays: "",
      shop_planes: "",
      shop_doors: "",
      ...Object.fromEntries(Object.keys(noGuide).map((k) => [k, ""])),
    };
  const [w, s, e, n] = b.box;
  api.houses(group, [b], skip, mats, false, streets, (w + e) / 2, (s + n) / 2);
  if (args.commercial) b.workAudit = group.userData.commercialDetails?.get(row);
  const housing = group.userData.housingDetails?.get(row);
  if (args.housing && housing) {
    const count = test => sum(group.children.filter(test), m => m.count);
    b.housingAudit = {
      pitch: housing.pitch, attic: housing.attic, sash: housing.sash, frame: housing.frame,
      trim: count(m => m.name === "Residential roof trim"),
      profiles: count(m => m.userData.windowProfile),
      shakes: group.children.some(m => m.material.name === "Painted cedar shakes"),
      estimate: group.userData.heightAdjustments.get(row)?.housing ?
        group.userData.heightAdjustments.get(row).peak : null,
      ...housing.profile,
    };
  }
  let panes = 0,
    trim = 0,
    entries = 0,
    body = 0;
  for (const mesh of group.children) {
    checkMesh(mesh, row);
    if (mesh.isInstancedMesh) {
      if (mesh.name === "Glazing") panes += mesh.count;
      else if (mesh.name === "Architectural trim") trim += mesh.count;
      else if (!mesh.userData.commercialWalls && !mesh.userData.commercialRoof &&
          !["Residential roof trim", "Residential wall trim"].includes(mesh.name))
        throw Error("New relief category " + mesh.name);
      mesh.dispose();
    } else if (mesh.name === "Illustrated entry") entries++;
    else body++;
    mesh.geometry.dispose();
  }
  group.clear();
  const { bays = 0, panes: shopPlanes = 0, doors = 0 } = b.shop || {};
  const curtain = group.userData.commercialDetails?.get(row)?.walls?.panes ?? 0;
  assert.equal(panes, b.windows * 2 + shopPlanes + curtain, "Glazing count mismatch on row " + row);
  assert(
    !bays || (!entries && doors === 1 && bays <= 4 && shopPlanes >= 2 * bays && shopPlanes <= 6 * bays),
  );
  assert.equal(entries, num(b.auditEntry), "Entry emission mismatch on row " + row);
  assert(panes === curtain || b.detailed);
  const label = bays
    ? "shop"
    : panes
      ? "windows"
      : trim
        ? "trim_only"
        : b.detailed
          ? "no_relief"
          : body
            ? "standard"
            : "empty";
  return {
    close_layout: label,
    window_bays: b.windows,
    glass_planes: panes,
    trim_instances: trim,
    shop_bays: bays,
    shop_planes: shopPlanes,
    shop_doors: doors,
    entry_added: entries,
    ...(b.auditEntry || noGuide),
  };
}

// Group by the label from the largest parcel intersection. An address is
// never inferred from the closest named path. Preserve unmatched records.
const streetAliases = new Map([
  ["Gray Gdns E", "Gray Gardens East"],
  ["Gray Gdns W", "Gray Gardens West"],
]);
const streetPrefix =
  /^(?:Rear\s+)?\d+(?:\.\d+)?[a-zA-Z]*(?:-\d+(?:\.\d+)?[a-zA-Z]*)*(?:\s+1\/2)?(?:\s+[AR])?\s+/i;
function streetOf(raw, names) {
  const address = String(raw || "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\s+#\d+$/, "")
    .replace(/(Kendall Sq)-\d+$/i, "$1");
  const numbered = streetPrefix.test(address);
  const label = address
    .replace(streetPrefix, "")
    .replace(/ Street$/i, " St")
    .replace(/ Court$/i, " Ct");
  const street = streetAliases.get(label) || names.get(label.toLowerCase()) || label;
  return {
    street,
    address,
    address_kind: !address ? "missing" : numbered ? "numbered" : "street_only",
  };
}
function describe(api, b, P, pilots, names, close) {
  const [bid, , type, , row, matches, mesh, record, evidence, hint] = b;
  const p = P[matches[0]?.[0]],
    overlap = matches[0]?.[1];
  const addr = streetOf(p?.[0], names),
    f = b.entryFeatures;
  const pilot = pilots.has(bid),
    main = p?.main === b;
  assert.equal(api.hasModel(row), !!mesh, "Mesh metadata mismatch on row " + row);
  const flags = [];
  if (!p) flags.push("no_parcel");
  else if (!addr.address) flags.push("no_address");
  if (addr.address_kind === "street_only") flags.push("no_number");
  if (overlap < 85) flags.push("low_overlap");
  if (p && !main) flags.push("secondary");
  if (mesh && record?.[3] > Number(mesh[0]?.slice(0, 4))) flags.push("newer_record");
  const zero = /^0\s/.test(addr.address);
  if (zero) flags.push("zero_number");
  const ready =
    !pilot &&
    type === "BLDG" &&
    main &&
    overlap >= 85 &&
    addr.address_kind === "numbered" &&
    !zero &&
    p?.[2] &&
    !hint;
  return {
    ...addr,
    building_row: row,
    building_id: bid,
    feature_type: type,
    original_pilot: num(pilot),
    loc_id: p?.[2] || "",
    walk_url: p?.[2] ? url + encodeURIComponent(p[2]) : "",
    primary_overlap_pct: overlap ?? "",
    parcel_matches: matches.length,
    main_on_parcel: num(main),
    mesh_matched: num(mesh),
    mesh_date: mesh?.[0] || "",
    assessment_link: evidence?.[3] || "",
    parcel_use: b.use || "",
    assessor_style: record?.[1] || "",
    wall_family: record?.[0] || "",
    reported_stories: record?.[2] ?? "",
    residential_levels: evidence?.[2] ?? "",
    roof_form: evidence?.[0] || "",
    roof_cover: evidence?.[1] || "",
    porch_polygons: f?.porches?.length || 0,
    stair_polygons: f?.steps?.length || 0,
    deck_polygons: f?.decks?.length || 0,
    ...close,
    site_hint: num(hint),
    batch_candidate: num(ready),
    flags: flags.join("|"),
  };
}
function aggregate(street, rows) {
  const all = rows.filter((r) => r.feature_type === "BLDG");
  const added = all.filter((r) => !r.original_pilot);
  const count = (f) => sum(all, (r) => num(f(r)));
  const newer = (f) => sum(added, (r) => num(f(r)));
  return {
    street,
    bldg: all.length,
    numbered_bldg: count((r) => r.address_kind === "numbered"),
    street_only_bldg: count((r) => r.address_kind === "street_only"),
    pilot_bldg: all.length - added.length,
    pilot_other: rows.length - all.length,
    nonpilot_bldg: added.length,
    mesh_matched: count((r) => r.mesh_matched),
    wall_records: count((r) => r.wall_family),
    story_records: count((r) => r.reported_stories),
    roof_form_records: count((r) => r.roof_form),
    wall_story_roof: count((r) => r.wall_family && r.reported_stories && r.roof_form),
    porch_matched: count((r) => r.porch_polygons),
    stair_matched: count((r) => r.stair_polygons),
    porch_or_stair_matched: count((r) => r.porch_polygons || r.stair_polygons),
    deck_matched: count((r) => r.deck_polygons),
    new_relief_bldg: newer((r) => r.window_bays || r.trim_instances),
    new_window_bldg: newer((r) => r.window_bays),
    new_window_bays: sum(added, (r) => r.window_bays),
    new_entry_bldg: newer((r) => r.entry_added),
    shop_bldg: newer((r) => r.shop_bays),
    shop_bays: sum(added, (r) => r.shop_bays),
    shop_doors: sum(added, (r) => r.shop_doors),
    new_window_and_entry: newer((r) => r.window_bays && r.entry_added),
    new_porch_used: newer((r) => r.mapped_porch_used),
    new_stair_used: newer((r) => r.mapped_stair_used),
    new_deck_used: newer((r) => r.mapped_deck_used),
    new_canopies: newer((r) => r.hood_or_canopy),
    new_with_posts: newer((r) => r.porch_posts),
    new_with_bay_trim: newer((r) => r.bay_trim_count),
    new_either_detail: newer((r) => r.entry_added || r.window_bays || r.trim_instances),
    new_without_detail: newer((r) => !r.entry_added && !r.window_bays && !r.trim_instances),
    site_hints: newer((r) => r.site_hint),
    batch_candidates: newer((r) => r.batch_candidate),
  };
}
function sortAddress(a, b) {
  const first = (r) =>
    r.address_kind === "numbered" ? Number.parseFloat(r.address.replace(/^Rear /i, "")) : Infinity;
  return (
    cmp(a.street === "", b.street === "") ||
    cmp(a.street.toLowerCase(), b.street.toLowerCase()) ||
    cmp(a.street, b.street) ||
    cmp(first(a), first(b)) ||
    cmp(a.address, b.address) ||
    cmp(a.building_row, b.building_row)
  );
}
async function build() {
  const api = await loadRenderer();
  const { P, B, streets } = await loadSnapshot(api);
  const pilots = pilotSet(api);
  const names = new Map(streets.paths.map(([name]) => [name.toLowerCase(), name]));
  const group = new api.T.Group();
  const mats = Object.fromEntries(
    ["boards", "brick", "shingle", "glass", "solid"].map((k) => [
      k,
      { mat: new api.T.MeshLambertMaterial() },
    ]),
  );
  const records = [];
  for (const b of B) {
    if (b[2] !== "BLDG" && !pilots.has(b[0])) continue;
    const close = closeView(api, group, b, pilots, mats, streets);
    records.push(describe(api, b, P, pilots, names, close));
  }
  if (args.commercial) {
    const report = B.filter(b => b.business).map(b => ({
      row:b[4], id:b[0], pilot:pilots.has(b[0]), audit:b.workAudit ?? null,
    }));
    fs.writeFileSync(args.commercial, JSON.stringify(report) + "\n");
  }
  if (args.housing) {
    const report = B.filter(b => b.housingShare > 0).map(b => ({
      row:b[4], id:b[0], share:b.housingShare, eligible:b.housing,
      pilot:pilots.has(b[0]), audit:b.housingAudit ?? null,
    }));
    fs.writeFileSync(args.housing, JSON.stringify(report) + "\n");
  }
  records.sort(sortAddress);
  assert.equal(new Set(records.map((r) => r.building_row)).size, records.length);
  assert.equal(
    sum(records, (r) => r.original_pilot),
    pilots.size,
    "Pilot IDs must match uniquely",
  );
  const groups = new Map();
  for (const r of records) {
    if (!groups.has(r.street)) groups.set(r.street, []);
    groups.get(r.street).push(r);
  }
  const streetsOut = [...groups].map(([street, rows]) => aggregate(street, rows));
  const total = aggregate("All", records);
  for (const k of Object.keys(total))
    if (k !== "street")
      assert.equal(
        sum(streetsOut, (r) => r[k]),
        total[k],
        k,
      );
  if (!args.check) fs.mkdirSync(out, { recursive: true });
  for (const [name, data] of [
    [buildingFile, records],
    [streetFile, streetsOut],
  ]) {
    const file = path.join(out, name),
      bytes = csv(data);
    if (args.check) {
      if (fs.readFileSync(file, "utf8") !== bytes) throw Error("Coverage file differs " + name);
    } else fs.writeFileSync(file, bytes);
  }
  console.log(
    JSON.stringify(
      {
        groups: streetsOut.filter((r) => r.street).length,
        total,
        addressed: aggregate(
          "Addressed",
          records.filter((r) => r.address),
        ),
        unassigned: aggregate("Unassigned", groups.get("") || []),
      },
      null,
      2,
    ),
  );
}

// Batches reuse an existing CSV, require no renderer or account, and never publish.
function parseLine(s) {
  const row = [];
  let field = "",
    quoted = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '"') {
      if (quoted && s[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (s[i] === "," && !quoted) {
      row.push(field);
      field = "";
    } else field += s[i];
  }
  assert(!quoted, "Unclosed CSV field");
  return [...row, field];
}
function batch() {
  const page = Number(args.page || 1),
    size = Number(args.size || 12);
  for (const n of [page, size]) assert(Number.isSafeInteger(n) && n > 0, "Expected positive integers");
  const [header, ...lines] = fs
    .readFileSync(path.join(out, buildingFile), "utf8")
    .trimEnd()
    .split(/\r?\n/);
  const keys = parseLine(header),
    target = args.batch.toLowerCase();
  const rows = [];
  for (const s of lines) {
    const values = parseLine(s);
    assert.equal(keys.length, values.length);
    const r = Object.fromEntries(keys.map((k, i) => [k, values[i]]));
    if (r.batch_candidate === "1" && (target === "*" || r.street.toLowerCase() === target))
      rows.push(r);
  }
  const view = rows.slice((page - 1) * size, page * size);
  console.error(
    rows.length
      ? view.length +
          " of " +
          rows.length +
          " candidates on page " +
          page +
          " of " +
          Math.ceil(rows.length / size)
      : "No eligible rows for this street",
  );
  process.stdout.write(
    csv(view, [
      "building_row",
      "building_id",
      "loc_id",
      "street",
      "address",
      "walk_url",
      "parcel_use",
      "assessor_style",
      "wall_family",
      "reported_stories",
      "roof_form",
      "porch_polygons",
      "stair_polygons",
      "window_bays",
      "entry_added",
      "shop_bays",
      "flags",
    ]),
  );
}
if (args.batch) batch();
else
  build().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
