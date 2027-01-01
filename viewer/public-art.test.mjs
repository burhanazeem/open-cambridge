import { drawPerimeters } from "./perimeters.js";
import { castBronze, reliefKey } from "./valve-reliefs.mjs";
import { studies, site, approach, makeSculpture, releaseSculpture } from "./public-art-models.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import * as T from "three";
import { createTerrain, drapeGeometry } from "./terrain.js";
import { artLinks, cardFor, CATEGORIES, existed, family, filterItems, lead, longDate, mapItems, poemStatus, renderCard,
  showArt } from "./public-art.js";
import { artStop, groupMarkers, plateShape, short, seeded, setType, slabPoint, slabShape, stampRows, walkPublicArt, wear }
  from "./walk-public-art.js";
import { labelMaterials } from "./label-materials.mjs";
import { artLink, pavementCloseup, pointViewLink } from "./links.mjs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const data = JSON.parse(read("data/public-art.json")), items = mapItems(data);
const poem = (n) => items.find((i) => i.key === "CAC.POEM." + n);
const inCity = ([x, y]) => x > -12500 && x < 11500 && y > -9500 && y < 9500;

test("every mapped record becomes one item inside the city, and unmapped poems are left out", () => {
  assert.equal(items.length, 37 + 423);
  assert.equal(new Set(items.map((i) => i.key)).size, items.length);
  assert.ok(items.every((i) => CATEGORIES[i.category] && inCity(i.at) && inCity(i.stand) && i.name && i.by && i.year));
  assert.equal(items.filter((i) => i.drawn).length, 35);
  assert.equal(poem("038"), undefined);
  // The two that the City filled in keep a marker and a card, but have no panel to draw.
  assert.deepEqual(items.filter((i) => i.poem && !i.drawn).map((i) => i.key), ["CAC.POEM.002", "CAC.POEM.018"]);
});

test("filters split the records by group and by indoors or outdoors", () => {
  const count = (state) => filterItems(items, state).length, groups = ["poetry", "sculpture", "murals", "other"];
  assert.equal(count({}), 460);
  assert.equal(count({ group: "poetry" }), 37);
  assert.equal(groups.reduce((n, group) => n + count({ group }), 0), 460);
  assert.equal(count({ outdoors: true }), 37 + 354);
  assert.ok(filterItems(items, { group: "murals" }).every((i) => ["mural", "mosaic"].includes(i.category)));
  // The page's buttons name exactly these groups.
  const buttons = [...read("baseline.html").matchAll(/data-art="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(buttons, ["all", ...groups]);
  assert.deepEqual([...new Set(Object.values(CATEGORIES).map((c) => c.group))], groups);
});

test("a poem card carries the whole poem and the City's own account of its condition", () => {
  const card = cardFor(poem("031"), data);
  assert.equal(card.title, "Double Walker");
  assert.equal(card.byline, "Laura Deford, 2020");
  assert.deepEqual(card.verse, data.poems.find((p) => p.poem_id === "CAC.POEM.031").poem_text.split("\n"));
  assert.equal(card.status, "Excellent condition at the City's last visit, May 21, 2025.");
  assert.match(card.photo.page, /^https:\/\/www\.cambridgema\.gov\//);
  assert.equal(poemStatus({ condition: "Gone/Filled in by DPW", status: "Retired", date_of_last_visit: "2022-05-02" }),
    "No longer here. The City recorded it filled in, May 2, 2022.");
  assert.match(cardFor(poem("002"), data).status, /^No longer here/);
  assert.equal(longDate("2022-13-02x"), null);
});

test("a photo link that shows another poem is labeled and never shown as this one", () => {
  for (const key of ["012", "020"]) {
    const card = cardFor(poem(key), data);
    assert.equal(card.photo.picture, null);
    assert.equal(card.photo.label, "City photo of another stamp");
    assert.ok(card.more.notes.some((n) => n.startsWith("The City's photo link for this record")));
  }
});

test("a work's card says the marker is a spot, not the work, and keeps the record in the drawer", () => {
  const work = items.find((i) => i.key === "CAC.80.09"), card = cardFor(work, data);
  assert.equal(card.title, "Beat the Belt");
  assert.equal(card.status, "Outdoors, permanent collection");
  assert.match(card.note, /not the work itself/);
  assert.ok(card.more.rows.some(([k, v]) => k === "Accession" && v === "CAC.80.09"));
  assert.ok(card.more.notes.some((n) => n.includes("beside the nearest wall")));
  const indoor = items.find((i) => i.indoors);
  assert.match(cardFor(indoor, data).note, /^This work is inside/);
  assert.deepEqual(artLinks(indoor, true), []);
  assert.deepEqual(artLinks(work, true), [["Walk here", "walk.html?art=1#art=CAC.80.09"]]);
  assert.match(artLinks(work, false)[0][1], /^baseline\.html#x=-439\.8&y=-7638\.3&w=520&art=1&work=CAC\.80\.09$/);
});

// Enough of a page to render a card and paint a canvas.
function fakePage(t) {
  const make = (tag) => ({
    tag, children: [], attributes: {}, style: {},
    setAttribute(k, v) { this.attributes[k] = v; },
    removeAttribute(k) { delete this[k]; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    replaceWith() {}, remove() { this.removed = true; }, querySelector: () => null,
    getContext: () => pen,
  });
  const pixels = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
  const pen = new Proxy({ measureText: (s) => ({ width: 55 * s.length }), getImageData: (_x, _y, w, h) => pixels(w, h),
    createImageData: pixels, createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true });
  const head = make("head");
  head.append = (link) => { head.children.push(link); link.onload(); };
  globalThis.document = { createElement: make, createElementNS: (_ns, tag) => make(tag), getElementById: () => null, head };
  globalThis.Path2D = class {};
  globalThis.ImageData = class { constructor(w, h) { Object.assign(this, pixels(w, h)); } };
  t.after(() => { delete globalThis.document; delete globalThis.Path2D; delete globalThis.ImageData; });
  return make;
}
const all = (node) => [node, ...node.children.filter((c) => c?.children).flatMap(all)];
const words = (node) => all(node).map((n) => n.textContent).filter(Boolean);

test("cards are built as text, a missing photo leaves no gap, and neighbors are one tap away", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const make = fakePage(t), box = make("div"), hostile = { ...cardFor(poem("031"), data), title: "<img src=x>" };
  renderCard(box, hostile, [["Open on Atlas", "baseline.html#art=1"]]);
  assert.equal(all(box).find((n) => n.tag === "h2").textContent, "<img src=x>");
  assert.ok(all(box).every((n) => !("innerHTML" in n)));
  const figure = all(box).find((n) => n.tag === "figure"), img = all(box).find((n) => n.tag === "img");
  assert.match(img.alt, /^City photo of the poem Double Walker/);
  // The space is held until the photo arrives, then given back if it never does.
  assert.ok(img.src && figure.className !== "ready");
  t.mock.timers.tick(12001);
  assert.ok(figure.removed && !img.src);
  box.children = [];
  renderCard(box, hostile);
  const [shown, picture] = ["figure", "img"].map((tag) => all(box).find((n) => n.tag === tag));
  picture.onload();
  t.mock.timers.tick(60000);
  assert.ok(shown.className === "ready" && !shown.removed);
  const links = all(box).filter((n) => n.tag === "a" && /^https:/.test(n.href));
  assert.ok(links.length >= 3 && links.every((a) => a.rel === "noopener noreferrer"));
  // Each stanza is a paragraph and each printed line keeps its row.
  box.children = [];
  renderCard(box, cardFor(poem("036"), data));
  const verse = all(box).find((n) => n.className === "artVerse");
  assert.deepEqual(verse.children.map((p) => p.children.length), [4, 4]);
  box.children = [];
  let chosen;
  showArt(box, [poem("031"), poem("036")], data, { choose: (item) => (chosen = item) });
  assert.equal(chosen, poem("031"));
  all(box).find((n) => n.tag === "button").onclick();
  assert.equal(chosen, poem("036"));
  assert.ok(words(box).includes("Callings"));
});

test("the printed verse keeps the punctuation of every mapped City poem", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const make = fakePage(t);
  for (const item of items.filter(i => i.poem)) {
    const box = make("div");
    renderCard(box, cardFor(item, data));
    const verse = all(box).find(n => n.className === "artVerse");
    const lines = all(verse).filter(n => n.tag === "span").map(n => n.textContent);
    assert.deepEqual(lines, item.record.poem_text.split("\n").filter(line => line.trim()), item.key);
  }
});

test("nothing newer than the Time Machine's date is shown", () => {
  const on = (text) => new Date(text + "T17:00:00Z");
  assert.ok(existed(poem("031"), null));
  const installed = poem("031").record.poem_installed_date;
  assert.ok(!existed(poem("031"), on("2010-06-01")));
  assert.ok(existed(poem("031"), on("2027-01-01")) && installed > "2015");
  const belt = items.find((i) => i.key === "CAC.80.09");
  assert.ok(!existed(belt, on("1979-12-30")) && existed(belt, on("1980-07-01")));
  assert.equal(items.filter((i) => existed(i, on("1900-01-01"))).filter((i) => i.poem).length, 0);
});

test("stamped rows keep the poem's own lines and leave out the word Untitled", () => {
  const rows = stampRows(poem("031").record);
  assert.equal(rows[0], "Double Walker");
  assert.deepEqual(rows.slice(-3), ["Laura Deford", null, "2020"]);
  assert.equal(rows.filter(Boolean).length, 5 + 3);
  assert.ok(!stampRows(poem("001").record).includes("Untitled"));
});

test("the lettering of every poem fits inside its panel at a size a walker can read", () => {
  for (const item of items.filter((i) => i.drawn)) {
    const { size } = item.record.slab, rows = stampRows(item.record);
    const type = setType(size, rows, (r) => r.length * 0.56);
    assert.ok(type.left + type.wide <= size[0] - 0.2, item.key + " across");
    assert.ok(type.top + type.tall <= size[1] - 0.2, item.key + " along");
    assert.ok(type.em >= 0.13, item.key + " lettering is " + type.em.toFixed(3) + " ft");
  }
});

test("wear follows the City's condition and a panel is the same on every visit", () => {
  const by = (condition, status = "Displayed") => wear({ condition, status });
  assert.ok(by("Excellent Condition") < by("Good Condition"));
  assert.ok(by("Mild Degradation") < by("Poor Condition"));
  assert.ok(by("Poor Condition", "Retired") <= 0.8);
  const [a, b] = [seeded("CAC.POEM.031"), seeded("CAC.POEM.031")];
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
  assert.notEqual(seeded("CAC.POEM.031")(), seeded("CAC.POEM.036")());
});

test("a panel follows the hill under it at sidewalk height, facing the way it was placed", () => {
  const { slab } = poem("031").record, level = ([x, y]) => 12 + 0.06 * (x - slab.at[0]) - 0.03 * (y - slab.at[1]);
  const { position, uv, index } = slabShape(slab, level);
  assert.equal(position.length / 3, uv.length / 2);
  for (let i = 0; i < position.length; i += 3) {
    const above = position[i + 1] - level([position[i], -position[i + 2]]);
    assert.ok(above > 0.39 && above < 0.43, "panel sits " + above);
  }
  // Seen from above, triangles turn counterclockwise, so the panel is lit and visible.
  const [a, b, c] = index.slice(0, 3).map((i) => position.slice(3 * i, 3 * i + 3));
  assert.ok((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0);
  // From the last line to the title is the panel's full length in the direction of slab.up.
  const foot = slabPoint(slab, 0.5, 0), head = slabPoint(slab, 0.5, 1), up = (slab.up * Math.PI) / 180;
  const along = (head[0] - foot[0]) * Math.sin(up) + (head[1] - foot[1]) * Math.cos(up);
  assert.ok(Math.abs(along - slab.size[1]) < 1e-6);
});

test("a link stands the reader below the last line, looking up the page", () => {
  const { slab } = poem("031").record;
  for (const phone of [false, true]) {
    const stop = artStop(poem("031"), { phone }), dx = slab.at[0] - stop.x, dy = slab.at[1] - stop.y;
    const ahead = dx * Math.sin(stop.yaw) + dy * Math.cos(stop.yaw), reach = Math.hypot(dx, dy);
    assert.ok(ahead > reach * 0.999 && reach > slab.size[1] / 2 + 3 && reach < (phone ? 14 : 9));
    assert.ok(stop.tilt < -0.5 && stop.tilt > -1.05);
  }
  const work = items.find((i) => i.key === "CAC.15.03");
  // Blocked everywhere but one side, the view comes from that side and faces the marker.
  const stop = artStop(work, { street: [work.stand[0], work.stand[1] + 40], clear: ([x]) => x < work.stand[0] - 5 });
  assert.ok(stop.x < work.stand[0] - 5);
  const dx = work.stand[0] - stop.x, dy = work.stand[1] - stop.y;
  assert.ok(Math.abs(Math.sin(stop.yaw) - dx / Math.hypot(dx, dy)) < 1e-9);
});

test("the 390px portrait camera frames all four corners above the poem sheet", () => {
  const terrain = createTerrain(JSON.parse(read("data/terrain.json")));
  const cam = new T.PerspectiveCamera(73, 390/844, 0.1, 1450);
  for (const item of items.filter((i) => i.drawn)) {
    const { x, y, yaw, tilt } = artStop(item, { phone: true });
    const eye = terrain.elevationAt(x, y) + 5.75;
    cam.position.set(x, eye, -y);
    cam.lookAt(x + Math.sin(yaw), eye + Math.tan(tilt), -y - Math.cos(yaw));
    cam.updateMatrixWorld();
    for (const u of [0,1]) for (const v of [0,1]) {
      const [a,b] = slabPoint(item.record.slab, u, v);
      const p = new T.Vector3(a, terrain.elevationAt(a,b)+0.399, -b).project(cam);
      assert.ok(Math.abs(p.x)<0.99 && p.y>0.065 && p.y<1, item.key + " " + p.toArray());
    }
  }
});

test("parts of one work share a family, and a whole work leads its marker", () => {
  const spiral = items.filter((i) => i.name.startsWith("Spiral") && i.by === "David Phillips");
  assert.ok(spiral.length > 20);
  assert.equal(new Set(spiral.map(family)).size, 1);
  const group = groupMarkers(spiral).find((g) => g.items.some((i) => i.key === "CAC.97.02"));
  assert.equal(group.items[0].name, "Spiral");
  assert.ok(lead(poem("031"), spiral[0]) < 0);
  const outdoors = filterItems(items, { outdoors: true });
  assert.equal(groupMarkers(outdoors).reduce((n, g) => n + g.items.length, 0), outdoors.length);
});

test("Walk draws nearby panels and markers, keeps indoor works off the street and frees them when off", async (t) => {
  fakePage(t);
  t.mock.method(globalThis, "fetch", async () => Response.json(data));
  const scene = new T.Scene(), slab = poem("031").record.slab;
  let when = null, solid = Infinity;
  const art = await walkPublicArt(T, scene, { level: () => 20, street: ([x, y]) => [x + 20, y], labels: labelMaterials, date: () => when });
  art.visible = true;
  for (let i = 0; i < 2000 && !art.counts.fine; i++) art.update(...slab.at);
  assert.ok(art.counts.panels >= 1 && art.counts.fine >= 1 && art.counts.markers >= 1);
  const mesh = art.group.children[0].children.find((m) => m.userData.item);
  const mat = mesh.material;
  assert.equal(mat.normalMap, mat.map);
  assert.equal(mat.roughnessMap, mat.map);
  assert.ok(mat.map.image.data.byteLength * 4/3 < 6.1 * 1024**2);
  assert.ok(mat.map.image.data.some((v, i) => i % 4 === 0 && v !== 128));
  const shader = { fragmentShader: T.ShaderLib.standard.fragmentShader };
  mat.onBeforeCompile(shader);
  for (const part of ["stampTexel.b", "stampTexel.rg", "stampTexel.a"]) assert.ok(shader.fragmentShader.includes(part));
  const rain = { pavement: (m) => m.clone() };
  art.look({ rain });
  assert.equal(mesh.material.map, mat.map);
  assert.throws(() => art.reflect(() => {
    assert.equal(art.group.children[0].visible, false);
    throw Error("mirror interrupted");
  }), /mirror interrupted/);
  assert.equal(art.group.children[0].visible, true);
  art.look({});
  assert.equal(mesh.material, mat);
  let freed = 0;
  mesh.geometry.addEventListener("dispose", () => freed++);
  mesh.material.map.addEventListener("dispose", () => freed++);
  // Looking straight down at the panel finds the poem, unless a wall is nearer.
  scene.updateMatrixWorld(true);
  const ray = new T.Raycaster(new T.Vector3(slab.at[0], 26, -slab.at[1]), new T.Vector3(0, -1, 0));
  assert.equal(art.pick(ray, () => solid)[0], art.find("CAC.POEM.031"));
  solid = 1;
  assert.equal(art.pick(ray, () => solid), null);
  // Geometry shows the City's shapes without the illustration. Markers stay.
  art.look({ geometry: true });
  assert.equal(art.group.children[0].visible, false);
  art.look({ geometry: false });
  // Before the poem was stamped, neither its panel nor its marker is there.
  when = new Date("2005-06-01T12:00:00Z");
  for (let i = 0; i < 4; i++) art.update(...slab.at);
  assert.equal(art.counts.panels, 0);
  assert.equal(art.pick(ray), null);
  assert.equal(freed, 2);
  when = null;
  art.update(...slab.at);
  art.visible = false;
  assert.deepEqual(art.counts, { panels: 0, fine: 0, markers: 0, signs: 0 });
  assert.equal(art.pick(ray), null);
  // Standing at an indoor work never puts a marker there.
  art.visible = true;
  for (const item of items.filter((i) => i.indoors)) {
    art.update(...item.at);
    assert.ok(!art.withNeighbors(item).some((i) => i !== item && i.indoors));
  }
  assert.equal(art.items.filter((i) => i.indoors).length, 69);
});

test("all inserts sit just above the same measured triangles as the paving", () => {
  const terrain = createTerrain(JSON.parse(read("data/terrain.json")));
  let cut = 0;
  for (const { record, key } of items) {
    if (!record.slab && !record.plate) continue;
    const shape = record.slab ? slabShape(record.slab, () => 0, 1, 1) : plateShape(record.plate, () => 0);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(shape.position, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(shape.uv, 2));
    geometry.setIndex(shape.index);
    const draped = drapeGeometry(geometry, terrain);
    const pos = draped.attributes.position, index = draped.index.array;
    if (pos.count > shape.position.length/3) cut++;
    // Test triangle interiors as well as vertices. A panel spanning a crease
    // can otherwise touch all four corners and still disappear in the middle.
    for (let i = 0; i < index.length; i += 3) {
      const mean = (axis) => (pos[axis](index[i]) + pos[axis](index[i+1]) + pos[axis](index[i+2]))/3;
      const above = mean("getY") - terrain.elevationAt(mean("getX"), -mean("getZ")) - 0.39;
      assert.ok(above > 0.002 && above < 0.014, key + " clearance " + above);
    }
    draped.dispose();
  }
  assert.ok(cut > 0);
});

test("plate footprints keep the recorded diameter and follow sloping ground", () => {
  const item = items.find((i) => i.record.plate);
  const plate = item.record.plate, grade = ([x, y]) => 12 + 0.03*x + 0.12*y;
  const { position } = plateShape(plate, grade);
  let radius = 0;
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i], y = -position[i+2];
    radius = Math.max(radius, Math.hypot(x-plate.at[0], y-plate.at[1]));
    const lift = position[i+1] - grade([x, y]);
    assert.ok(lift > 0.39 && lift < 0.405);
  }
  assert.ok(Math.abs(radius*24 - 8) < 1e-8);
  assert.deepEqual(artStop(item).focus, plate.at);
  assert.match(cardFor(item, data).note, /recorded diameter/);
  assert.equal(items.find((i) => i.name === "Quake").record.plate, undefined);
});

test("the bronze finish is loaded near a plate and released on departure", async (t) => {
  fakePage(t);
  t.mock.method(globalThis, "fetch", async () => Response.json(data));
  const art = await walkPublicArt(T, new T.Scene(), { level: () => 0, street: () => null, labels: labelMaterials });
  const item = items.find((i) => i.key === "CAC.02.01h");
  art.visible = true;
  art.update(...item.record.plate.at);
  const disk = art.group.children[0].children.find((m) => m.userData.item?.key === item.key);
  const { map } = disk.material;
  assert.equal(map.colorSpace, T.SRGBColorSpace);
  assert.ok(map.image.data.length < 150000);
  let disposed = 0;
  map.addEventListener("dispose", () => disposed++);
  art.update(30000, 30000);
  assert.equal(disposed, 1);
  assert.equal(disk.material.map, null);
});

test("street signs keep words whole and at most one fits the camera", async (t) => {
  const pen = { measureText: (s) => ({ width: s.length }) };
  assert.equal(short(pen, "Untitled (Bollard with arms crossed)", 15), "Bollard with…");
  fakePage(t);
  t.mock.method(globalThis, "fetch", async () => Response.json(data));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(61, 1, 0.1, 500);
  const art = await walkPublicArt(T, scene, { level: () => 0, street: () => null, labels: labelMaterials });
  art.visible = true;
  const [x, y] = poem("030").stand;
  camera.position.set(x, 5, -y+40);
  art.update(x, y-40);
  art.frame(camera);
  assert.equal(art.counts.signs, 1);
  camera.rotation.x = Math.PI/2;
  art.frame(camera);
  assert.equal(art.counts.signs, 0);
  art.update(x+1000, y+1000);
  assert.equal(art.counts.fine, 0);
});

test("a street link can carry the layer the way the parcel map writes it", () => {
  const to = (hash, search = "") => artLink("https://example.org/walk.html" + search + hash)?.href.split("/").pop();
  assert.equal(to("#F_A~row-7&art=1"), "walk.html?art=1#F_A~row-7");
  assert.equal(to("#art=CAC.POEM.031"), "walk.html?art=1#art=CAC.POEM.031");
  assert.equal(to("#art=CAC.POEM.031", "?art=1"), undefined);
  assert.equal(to("#F_A"), undefined);
  assert.ok(pointViewLink("#art=CAC.POEM.031", {}).startsWith("#art=CAC.POEM.031"));
});

test("pavement links frame all stamps and plates unless a third-person view is requested", () => {
  const ordinary = new URLSearchParams(), third = new URLSearchParams("view=third");
  assert.equal(items.filter(i => pavementCloseup(i, ordinary)).length, 35 + 14);
  assert.equal(pavementCloseup(poem("031"), ordinary), true);
  assert.equal(pavementCloseup(poem("002"), ordinary), false);
  assert.equal(pavementCloseup(items.find(i => i.record.plate), ordinary), true);
  assert.ok(items.every(i => !pavementCloseup(i, third)));
});

test("the street view fetches the layer only when it is asked for", () => {
  const source = read("viewer/walk.js"), bundle = read("walk/app.js"), page = read("walk.html");
  assert.ok(!/^import[^;]*public-art/m.test(source));
  const [, module] = /artModule = "([^"]+)"/.exec(source);
  assert.ok(bundle.includes(module), "the bundle names the same module");
  // The records and the drawing code stay out of the bundle, its packs and the page.
  const packs = readdirSync(new URL("../walk/packs/", import.meta.url)).map((f) => read("walk/packs/" + f)).join("\n");
  assert.ok(!(bundle + packs).includes("public-art.json") && !(bundle + packs).includes("artVerse") && !page.includes("public-art"));
  assert.ok(page.includes('id="publicArt"'));
  assert.ok(!/from "three"/.test(read("viewer/walk-public-art.js")));
});

test("all mapped valve covers have independent relief paths and two opposite key pockets", (t) => {
  fakePage(t);
  const plates = items.filter(i => i.record.plate);
  assert.equal(plates.length, 14);
  assert.equal(reliefKey("CAC.02.01s"), null);
  assert.equal(reliefKey("CAC.99.01h"), null);
  const drawings = new Set();
  for (const item of plates) {
    const key = reliefKey(item.key), paths = [], pockets = [];
    globalThis.Path2D = class { constructor(d) { paths.push(d); } };
    const canvas = () => {
      const c = document.createElement("canvas"), g = c.getContext("2d");
      return { getContext: () => new Proxy(g, { get(o,k) {
        if (k === "ellipse") return (...args) => {
          paths.push(args);
          if (args[1] === -89) pockets.push(args);
        };
        return o[k];
      } }) };
    };
    const render = () => {
      const steps = castBronze(key,64,seeded(key),canvas);
      let result;
      do result = steps.next(); while (!result.done);
      return result.value;
    };
    const image = render();
    assert.equal(pockets.length,2);
    assert.ok(paths.length > 4,item.key);
    drawings.add(JSON.stringify(paths));
    assert.deepEqual(image,render());
    assert.equal(image.color.length,64*64*4);
    assert.equal(image.normal.length,image.color.length);
    assert.ok(new Set(image.normal.filter((_,i)=>i%4===3)).size > 5);
  }
  assert.equal(drawings.size,14);
});

test("detailed metal maps replace coarse maps together, then leave on a geometry change", async (t) => {
  fakePage(t);
  t.mock.method(globalThis,"fetch",async () => Response.json(data));
  const art = await walkPublicArt(T,new T.Scene(),{level:()=>0,street:()=>null,labels:labelMaterials});
  const item = art.find("CAC.02.01h"), at = item.record.plate.at;
  art.visible = true;
  art.update(...at);
  const metal = art.group.children[0].children.find(m=>m.userData.item===item).material;
  let freed = 0;
  const watch = () => {
    for (const map of [metal.map,metal.normalMap]) map.addEventListener("dispose",()=>freed++);
  };
  watch();
  for (let i=0;i<100 && !art.counts.fine;i++) art.update(...at);
  assert.equal(freed,2);
  assert.equal(metal.normalMap.image.width,512);
  assert.equal(metal.map.image.width,512);
  watch();
  art.look({geometry:true});
  assert.equal(freed,4);
  assert.equal(metal.normalMap,null);
  assert.equal(art.counts.panels,0);
});

test("inspection keeps a plate above the phone card and releases the camera on movement", async (t) => {
  const make = fakePage(t);
  t.mock.timers.enable({apis:["setTimeout"]});
  t.mock.method(globalThis,"fetch",async () => Response.json(data));
  for (const phone of [true,false]) {
    const art = await walkPublicArt(T,new T.Scene(),{phone,level:()=>0,street:()=>null,labels:labelMaterials});
    const item = art.find("CAC.02.01h"), stop = art.stop(item);
    art.visible = true;
    art.show(make("div"),[item]);
    const cam = new T.PerspectiveCamera(phone?73:61,phone?390/844:1232/920,.35,1450);
    art.inspect(cam,stop,stop,phone);
    cam.updateMatrixWorld();
    const [x,y] = stop.focus;
    const center = new T.Vector3(x,.39,-y).project(cam);
    assert.ok(phone ? center.y>.3 && center.y<.59 : center.x>.1 && center.x<.4);
    cam.position.set(1,2,3);
    art.inspect(cam,{x:stop.x+.1,y:stop.y},stop,phone);
    art.inspect(cam,stop,{...stop,yaw:stop.yaw+.1},phone);
    assert.deepEqual(cam.position.toArray(),[1,2,3]);
  }
});

test("photo studies fit recorded inch dimensions with lecterns outside, feet on the grade", () => {
  assert.equal(Object.keys(studies).length,7);
  for (const key of Object.keys(studies)) {
    const item = items.find(i=>i.key===key);
    assert.ok(item.record.photo && !item.indoors);
    const {x,y,u,v,stand,across,floor} = site(item);
    assert.ok((stand[0]-x)*u-(stand[1]-y)*v > across+1);
    const model = makeSculpture(T,item,()=>0);
    const bounds = new T.Box3();
    for (const {geometry} of model.children) {
      geometry.computeBoundingBox();
      bounds.union(geometry.boundingBox);
      assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
    }
    const size = bounds.getSize(new T.Vector3()).multiplyScalar(12);
    const dims = item.record.dimensions.match(/\d+(\.\d+)?/g).map(Number);
    const actual = [size.y,size.x,size.z];
    dims.forEach((value,i)=>assert.ok(Math.abs(value-actual[i])<.001,key));
    assert.equal(bounds.min.y,0);
    releaseSculpture(model);
    const level = ([a,b]) => 20 + .03*(a-x) - .02*(b-y);
    const graded = makeSculpture(T,item,level);
    graded.updateMatrixWorld();
    let feet = 0;
    const low = Math.min(...graded.children.map(mesh =>
      Math.min(...mesh.geometry.attributes.inches.array.filter((_,i)=>i%3===1))));
    for (const mesh of graded.children) {
      const {inches,position} = mesh.geometry.attributes;
      for (let i=0;i<position.count;i++) if (inches.getY(i)===low) {
        const p = mesh.localToWorld(new T.Vector3().fromBufferAttribute(position,i));
        assert.ok(Math.abs(p.y-level([p.x,-p.z])-floor)<.00001,key);
        feet++;
      }
    }
    assert.ok(feet,key);
    releaseSculpture(graded);
  }
});

test("Spiral visitors face the bronze from outside the granite on desktop and phone", () => {
  const boulder = items.find(i=>i.key==="CAC.97.02.1");
  const model = makeSculpture(T,boulder,()=>0);
  model.updateMatrixWorld();
  const down = new T.Vector3(0,-1,0);
  for (const key of ["CAC.97.02.1","CAC.97.02"]) for (const phone of [false,true]) {
    const item = items.find(i=>i.key===key);
    const stop = approach(item,phone,()=>true);
    const feet = new T.Raycaster(new T.Vector3(stop.x,6,-stop.y),down);
    assert.equal(feet.intersectObject(model,true).length,0);
    const [x,y] = stop.focus;
    const target = new T.Raycaster(new T.Vector3(x,6,-y),down);
    assert.ok(target.intersectObject(model,true).length);
  }
  releaseSculpture(model);
});

test("Quake spans an open walking route and its pick, date, and teardown follow the layer", async (t) => {
  fakePage(t);
  t.mock.method(globalThis,"fetch",async () => Response.json(data));
  let when = null;
  const scene = new T.Scene();
  const art = await walkPublicArt(T,scene,{level:()=>0,street:()=>null,date:()=>when,labels:labelMaterials});
  const item = art.find("CAC.15.03"), {x,y,u,v} = site(item);
  assert.match(cardFor(item,data).note,/3D illustration/);
  const group = art.group.getObjectByName("Public art studies");
  art.visible = true;
  art.update(x,y);
  scene.updateMatrixWorld();
  const model = group.children[0];
  const up = new T.Raycaster(new T.Vector3(x,1,-y),new T.Vector3(0,1,0));
  assert.equal(art.pick(up)[0],item);
  assert.equal(art.pick(up,()=>1),null);
  for (const d of [-4,0,4]) {
    const ray = new T.Raycaster(new T.Vector3(x+u*d,6,-y+v*d),new T.Vector3(0,1,0));
    assert.ok(ray.intersectObject(model,true)[0].distance>3);
  }
  let freed = 0;
  for (const m of model.children) for (const resource of [m.geometry,m.material])
    resource.addEventListener("dispose",()=>freed++);
  when = new Date("2014-12-01T12:00:00Z");
  art.update(x,y);
  assert.equal(group.children.length,0);
  assert.equal(freed,model.children.length*2);
  when = null;
  for (const off of [()=>art.reground(),()=>art.update(30000,30000),()=>art.look({geometry:true}),()=>{art.visible=false;}]) {
    art.look({});
    art.update(x,y);
    assert.equal(group.children.length,1);
    off();
    assert.equal(group.children.length,0);
  }
});

test("cast relief packs smooth high points and rough cavities into the same normal map", (t) => {
  fakePage(t);
  const size=64;
  let scan=0;
  // Synthetic raised ridge flanked by two recesses at four blur scales.
  const canvas=()=>({getContext:()=>new Proxy(document.createElement("canvas").getContext("2d"),{
    get(o,key) {
      if(key!=="getImageData") return o[key];
      return ()=>{
        const data=new Uint8ClampedArray(4*size*size), radius=++scan;
        if(radius<=4) for(let i=0;i<size*size;i++) {
          const dist=Math.abs(i%size-32);
          data[4*i]=dist<6 ? 237-radius*18 : dist<10 ? radius*14 : 96;
        }
        return {data};
      };
    }
  })});
  const steps=castBronze("h",size,seeded("h"),canvas);
  let frame;
  do frame=steps.next(); while(!frame.done);
  const {color,normal}=frame.value, crest=4*(32*size+32), groove=crest+28;
  assert.ok(normal[crest+3]>=66 && normal[crest+3]<102);
  assert.ok(normal[groove+3]>normal[crest+3]+52);
  assert.ok(color[crest]>color[groove]);
  assert.ok(normal[crest-20]<128 && normal[crest+20]>128);
});

test("library settings follow grade, leave room for poems and disappear with the artwork", async (t) => {
  fakePage(t);
  t.mock.method(globalThis,"fetch",async()=>Response.json(data));
  let when=null;
  const level=([x,y])=>.02*x-.015*y;
  const art=await walkPublicArt(T,new T.Scene(),{level,street:()=>null,date:()=>when,labels:labelMaterials});
  const group=art.group.getObjectByName("Public art surroundings");
  art.visible=true;
  for(const id of ["030","031","036"]) {
    const item=poem(id), slab=item.record.slab;
    art.update(...slab.at);
    group.updateMatrixWorld(true);
    const setting=group.getObjectByName("Setting "+item.key);
    assert.ok(setting?.getObjectByName(id==="030"?"bricks":id==="031"?"lamp":"details"));
    const down = new T.Raycaster(new T.Vector3(slab.at[0],level(slab.at)+10,-slab.at[1]),new T.Vector3(0,-1,0));
    assert.deepEqual(down.intersectObject(setting,true),[]);
    let released=0;
    for(const mesh of setting.children) {
      const {position,uv}=mesh.geometry.attributes;
      assert.equal(uv.count,position.count);
      assert.ok(mesh.geometry.index.array.every(i=>i<position.count));
      if (mesh.name==="details") assert.equal(mesh.geometry.attributes.color.count,position.count);
      for(let i=0;i<position.count;i++) {
        const p=mesh.localToWorld(new T.Vector3().fromBufferAttribute(position,i));
        const rise=p.y-level([p.x,-p.z])-.39;
        assert.ok(rise>-.25 && rise<4);
        if(id==="036") assert.ok(Math.abs(position.getX(i))>slab.size[0]/2-.43);
      }
      for(const r of [mesh.geometry,mesh.material]) r.addEventListener("dispose",()=>released++);
    }
    when=new Date("2001-01-01T12:00:00Z");
    art.update(...slab.at);
    assert.equal(released,setting.children.length*2);
    assert.ok(!setting.parent);
    when=null;
  }
  art.update(...poem("030").record.slab.at);
  art.visible=false;
  assert.equal(group.children.length,0);
});

test("transmission is local to the curved polycarbonate at close range", async (t) => {
  fakePage(t);
  t.mock.method(globalThis,"fetch",async()=>Response.json(data));
  const art=await walkPublicArt(T,new T.Scene(),{level:()=>0,street:()=>null,labels:labelMaterials});
  art.visible=true;
  const model=art.group.getObjectByName("Public art studies");
  for(const key of ["CAC.17.02.1","CAC.17.02.2"]) {
    const item=art.find(key),[x,y]=item.at;
    art.update(x,y);
    const parts=model.children.find(m=>m.children[0].userData.item===item).children;
    const blue=parts.map(m=>m.material).filter(m=>m.isMeshPhysicalMaterial);
    assert.equal(blue.length,1);
    assert.ok(blue[0].clearcoat && blue[0].transmission);
    art.update(x+64,y);
    assert.equal(blue[0].transmission,0);
    art.update(x,y);
    assert.ok(blue[0].transmission);
  }
  art.look({geometry:true});
  assert.equal(art.group.getObjectByName("Public art surroundings").children.length,0);
});

test("only the four garden spans of the library fence can be hidden", () => {
  const group=new T.Group(), mat=new T.MeshBasicMaterial();
  const line=[73388,-26967,73193,-26938,73267,-26517,73674,-26586];
  drawPerimeters(group,{walls:[],fences:[[164,"FENCE",0,line]]},7318,-2675,{solid:{mat}});
  assert.equal(group.children.length,2);
  const a=group.children.find(mesh=>mesh.userData.libraryFrontage);
  assert.ok(a && a.count);
  // Project the centers of the bars onto the long Sixth Street segment.
  const length=Math.hypot(7.4,42.1), m=new T.Matrix4();
  for(const mesh of group.children) {
    for(let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,m);
      const x=m.elements[12]-7319.3,y=-m.elements[14]+2693.8;
      const along=(x*7.4+y*42.1)/length;
      const across=(x*42.1-y*7.4)/length;
      assert.equal(mesh===a,Math.abs(across)<.01 && along>-.01 && along<length*4/6-.01);
    }
    mesh.geometry.dispose();
  }
  mat.dispose();
});

test("the library grilles follow the selected sky even if the viewer stands still", async t => {
  fakePage(t);
  t.mock.method(globalThis,"fetch",async()=>Response.json(data));
  const art=await walkPublicArt(T,new T.Scene(),{level:()=>0,street:()=>null,labels:labelMaterials});
  const at=poem("031").record.slab.at;
  art.visible=true;
  art.look({light:"blueHourEmber"});
  art.update(...at);
  const lamp=art.group.getObjectByName("lamp").material;
  assert.ok(art.libraryGarden);
  assert.equal(lamp.emissiveIntensity,1);
  assert.ok(lamp.emissive.r>lamp.emissive.g && lamp.emissive.g>lamp.emissive.b);
  for(const light of ["springAfterRain","day","morning","autumn"]) {
    art.look({light,night:1});
    assert.equal(lamp.emissiveIntensity,0);
  }
  art.look({light:"golden"});
  assert.ok(lamp.emissiveIntensity>0 && lamp.emissiveIntensity<.2);
  for (const light of ["rain","lateNight"]) {
    art.look({light});
    assert.equal(lamp.emissiveIntensity,1);
  }
  for(const light of ["live","time"]) for(const night of [0,.24,.63,1]) {
    art.look({light,night});
    assert.equal(lamp.emissiveIntensity,night);
  }
  art.update(0,0);
  assert.ok(!art.libraryGarden);
  art.update(...at);
  assert.ok(art.libraryGarden);
  art.visible=false;
  assert.ok(!art.libraryGarden);
});

test("Sacramento Field paving joins on grade, reaches both foundations and unloads", async t => {
  fakePage(t);
  t.mock.method(globalThis,"fetch",async()=>Response.json(data));
  const level=([x,y])=>.032*x-.025*y;
  const art=await walkPublicArt(T,new T.Scene(),{level,street:()=>null,labels:labelMaterials});
  art.visible=true;
  art.update(...art.find("CAC.17.02.1").at);
  art.group.updateMatrixWorld(true);
  const seams=[];
  let resources=0,freed=0;
  for(const side of [-1,1]) {
    const key="CAC.17.02."+(side===-1?1:2);
    const group=art.group.getObjectByName("Setting "+key);
    const mesh=group.getObjectByName("asphalt");
    const {position}=mesh.geometry.attributes;
    const seam=[];
    for(let i=0;i<position.count;i++) {
      const p=mesh.localToWorld(new T.Vector3().fromBufferAttribute(position,i));
      assert.ok(Math.abs(p.y-level([p.x,-p.z])-site(art.find(key)).floor)<.00001);
      if(Math.abs(position.getX(i)-side*studies[key].halfPath)<.00001) seam.push(p);
    }
    assert.ok(seam.length>8);
    seams.push(seam);
    for(const x of [-2,2]) for(const z of [-1,.5,2,6]) {
      const from=group.localToWorld(new T.Vector3(x,3,z));
      const hits=new T.Raycaster(from,new T.Vector3(0,-1,0)).intersectObject(group,true);
      const ground=hits.find(hit=>hit.object.name!=="shade");
      assert.equal(ground.object.name,z<1?"details":"asphalt");
      assert.ok(Math.abs(ground.point.y-level([from.x,-from.z])-.39)<.00001);
    }
    for(const child of group.children) for(const r of [child.geometry,child.material]) {
      resources++;
      r.addEventListener("dispose",()=>freed++);
    }
  }
  for(const p of seams[0]) assert.ok(seams[1].some(q=>q.distanceTo(p)<.00001));
  art.visible=false;
  assert.equal(freed,resources);
  assert.equal(art.group.getObjectByName("Public art surroundings").children.length,0);
});

test("the gate casting crowns the opening, flares over the piers and tapers at both tips", () => {
  const model=makeSculpture(T,items.find(i=>i.key==="CAC.03.01a"),()=>0);
  const casting=model.children.find(m=>m.material.customProgramCacheKey()==="art-casting");
  const {inches}=casting.geometry.attributes;
  function section(x) {
    const ys=[];
    for(let i=0;i<inches.count;i++) if(Math.abs(inches.getX(i)-x)<.6) ys.push(inches.getY(i));
    assert.ok(ys.length);
    const top=Math.max(...ys), bottom=Math.min(...ys);
    return {top,bottom,depth:top-bottom};
  }
  const center=section(0);
  for(const side of [-1,1]) {
    const pier=section(side*31),tip=section(side*48);
    assert.ok(center.top>pier.top && pier.top>tip.top);
    assert.ok(center.bottom>pier.bottom+6 && tip.bottom>pier.bottom+3);
    assert.ok(tip.depth<.5*pier.depth && center.depth<pier.depth);
  }
  let freed=0;
  for(const r of [casting.material,casting.geometry]) r.addEventListener("dispose",()=>freed++);
  releaseSculpture(model);
  assert.equal(freed,2);
});

test("plain copy and quiet styles", () => {
  const css = read("viewer/public-art.css");
  assert.ok(!/border-left|gradient|text-shadow|box-shadow:[^n]/.test(css));
  for (const file of ["viewer/public-art-sites.mjs", "viewer/public-art-models.mjs", "viewer/valve-reliefs.mjs", "viewer/public-art.css", "viewer/public-art.js", "viewer/walk-public-art.js", "viewer/public-art.test.mjs"])
    assert.ok(!/[\u2013\u2014\r]/.test(read(file)), file);
  // Poems and City titles are quotations. Everything written here is plain.
  const quoted = new Set([...data.poems.flatMap((p) => [p.poem_text, p.title, p.author, p.location_description]),
    ...data.works.flatMap((w) => Object.values(w))].map(String));
  for (const item of items) {
    const card = cardFor(item, data), own = [card.kicker, card.status, card.note, card.more.footer, ...card.more.notes];
    for (const text of own) assert.ok(!text || quoted.has(text) || !/[\u2013\u2014]|undefined|null|NaN/.test(text), text);
  }
});
