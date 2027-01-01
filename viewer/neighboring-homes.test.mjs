import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { localCity, separateBuildings } from "./homes/select.mjs";
import { match } from "./homes/index.mjs";
import reviewed from "./homes/evidence/neighbors.json" with { type: "json" };
import shared from "./homes/evidence/shared-walls.json" with { type: "json" };
import rows from "./homes/rows.json" with { type: "json" };

test("Independent roof and frontage checks apply only to the reviewed pair", async () => {
  const { B, P } = await localCity(),
    byRow = new Map(B.map((b) => [b[4], b]));
  const selected = new Set(rows);
  const models = JSON.parse(readFileSync("walk/house-models/index.json")).rows;
  const details = JSON.parse(readFileSync("walk/house-details/index.json")).rows;
  // 60 Kirkland has a saved model. Its roof comes within 0.16 ft of
  // 56–58 Kirkland, so keep both existing exteriors pending joint review.
  for (const [n, id] of [[8642, "296-3"], [16773, "296-4"]]) {
    assert.equal(byRow.get(n)[0], id);
    assert.ok(selected.has(n) && !models[n] && !details[n], "Kirkland " + n);
  }
  const parts = JSON.parse(readFileSync("building-models/walk-parts.json"));
  const digest = (n) =>
    createHash("sha256")
      .update(readFileSync("building-models/specs/" + n + ".json"))
      .digest("hex");
  // These former automatic rows now have individual drawings. Retain
  // their original City clearances to the other houses on each lot.
  const courts = new Map([
    [655, [5975, 32.666]],
    [820, [808, 22.081]],
    [1295, [8576, 15.453]],
    [3887, [3869, 26.716]],
  ]);
  // These seven houses also have drawings now. Recheck all nine earlier
  // City gaps and both sets of trim, including three neighbors on Winter.
  const retained = new Map([
    [17475, [[4199, 55.788]]],
    [17701, [[5688, 9.278]]],
    [17747, [[4685, 32.332]]],
    [17749, [[4685, 32.467]]],
    [17750, [[4685, 32.552]]],
    [17794, [[6139, 37.405]]],
    [17918, [[6695, 73.671], [6766, 14.183], [6860, 7.212]]],
  ]);
  for (const [row, neighbors] of retained) {
    const b = byRow.get(row);
    assert.equal(models[row][0], b[0]);
    assert.equal(details[row].id, b[0]);
    assert.deepEqual(reviewed[row], [b[0], ...neighbors.map(([n, gap]) => [n, gap, digest(n)])]);
    assert.ok(!selected.has(row) && !match(b, P));
  }
  for (const [key, [id, ...pairs]] of Object.entries(reviewed)) {
    const b = byRow.get(+key),
      other = new Set(pairs.map(([n]) => n));
    assert.equal(b[0], id);
    assert.equal(other.size, pairs.length);
    // A detached outbuilding has no residential drawing of its own.
    // These City shells bound the shed lot at 138 Spring. Their checked
    // gaps to both models on the parcel keep the detached drawing eligible.
    const spring = (+key === 5305 && b[0] === "504-24") || (+key === 17142 && b[0] === "999-5031");
    if (spring) {
      assert.ok(!selected.has(+key) && b[5].some(([i]) => i === 4463));
      assert.deepEqual([...other], [5368, 5374]);
    }
    // 123 Otis crosses onto the shed lot at 117-119 Otis. Its gaps to both
    // models keep that detached drawing too.
    const otis = +key === 16645 && b[0] === "999-4977";
    if (otis) {
      assert.ok(!selected.has(+key) && b[5].some(([i]) => i === 2550));
      assert.deepEqual([...other], [6079, 6125]);
    }
    // The Amory rear houses have their own drawings. Retain the original
    // City-to-model checks as well as the clearance of their new steps.
    const amory = +key === 782 || +key === 825;
    if (amory) {
      const [front, gap, roof] = +key === 782 ? [6574, 8.738, "#898b89"] : [6691, 28.553, "#82675e"];
      assert.deepEqual(pairs, [[front, gap, digest(front)]]);
      assert.equal(models[front][0], byRow.get(front)[0]);
      assert.equal(models[key][0], id);
      assert.equal(models[key][3], roof);
      assert.equal(details[key].id, id);
      assert.equal(details[key].spec, +key === 782 ? "1657db3b92c7" : "84bfc8f324be");
      assert.ok(!selected.has(+key) && !match(b, P));
    }
    const court = courts.get(+key);
    if (court) {
      const [street, gap] = court;
      assert.deepEqual(pairs, [[street, gap, digest(street)]]);
      assert.ok(!selected.has(+key) && !match(b, P));
      if (+key === 1295) {
        assert.equal(models[street][0], "283-18");
        assert.equal(details[key].id, id);
        assert.equal(details[key].spec, "eaa53cd69cb8");
      }
      if (+key === 820) {
        assert.equal(models[key][2], "#46474a");
        assert.equal(details[key].spec, "200ae16fe464");
      }
    }
    assert.ok(selected.has(+key) || b[2] === "OUTBLDG" || spring || otis || amory || court || retained.has(+key), "Check selection of row " + key);
    if (!separateBuildings(b, other, digest, parts)) {
      const changed = pairs.filter(([n, , hash]) => hash !== digest(n)).map(([n]) => n);
      assert.fail("Recheck clearance for row " + key + " beside " + (changed.length ? changed : [...other]).join(", ") +
        " with viewer/homes/check_neighbors.py");
    }
    assert.ok(!separateBuildings(b, other, () => "changed", parts));
    assert.ok(!separateBuildings(b, new Set([...other, -1]), digest, parts));
    assert.ok(!separateBuildings(b, new Set([b[4]]), digest, parts));
    assert.ok(!separateBuildings({ 0: id + "a", 4: +key }, other, digest, parts));
    for (const n of other) {
      assert.ok(!separateBuildings(b, other, digest, { [n]: [{ type: "dormer" }] }));
      assert.ok(!selected.has(n));
      assert.ok(byRow.get(n)[5].some(([i]) => b[5].some(([j]) => i === j)));
    }
  }
  // One shared wing spans a #289 main and a #306 wing. Both gaps matter.
  assert.deepEqual(reviewed[5634].slice(1).map(([n]) => n), [520, 5663]);
  // These close wings keep their details beside bare models only.
  // Keep all three existing drawings at 203 Pemberton. Each is clear of
  // all four models, including the projecting trim under the north gables.
  for (const [n, id] of [[12306, "90-2"], [12312, "90-5"], [12314, "90-4"]]) {
    assert.ok(selected.has(n) && !details[n]);
    assert.equal(reviewed[n][0], id);
    assert.deepEqual(reviewed[n].slice(1).map(([row]) => row), [18078, 18079, 18080, 18081]);
  }
  for (const [wing, model, gap] of [[6279, 6250, 5.185], [7009, 6958, 3.084]]) {
    assert.ok(selected.has(wing));
    assert.deepEqual(reviewed[wing].slice(1), [[model, gap, digest(model)]]);
    assert.ok(!details[model]);
  }
  // 391 clears the two older models. Its gap to the new deck is under
  // one foot, so the existing reviews cannot clear the whole lot.
  assert.deepEqual(reviewed[391].slice(1).map(([n]) => n), [5055, 5069]);
  assert.ok(!separateBuildings(byRow.get(391), new Set([5055, 5069, 5062]), digest, parts));
  for (const n of [4338, 15735]) assert.ok(selected.has(n));
  // The two rear houses now have their own doors. Keep the three
  // neighboring City shells, even though they have saved records.
  for (const [wing, rear] of [[3808, 3811], [3817, 3811], [5560, 5571]]) {
    assert.ok(selected.has(wing) && !details[wing]);
    assert.ok(!selected.has(rear) && details[rear]);
    assert.deepEqual(reviewed[wing].slice(1).map(([n]) => n), [rear]);
  }
  for (const n of [3778, 4917, 5584, 5634, 6155, 6248, 6279, 6744, 6888, 7009, 8297, 9490, 11193, 11258, 14313, 14495, 14571, 15726, 16624]) {
    const finish = match(byRow.get(n), P);
    assert.ok(finish?.wing && !finish.spec, "Doorless wing " + n);
  }
  for (const n of [7062, 16836, 17585, 17611, 17616]) assert.ok(!selected.has(n));
});

test("The Putnam, Farrell and Ellery courts retain the street houses and sampled roof colors", () => {
  const models = JSON.parse(readFileSync("walk/house-models/index.json")).rows;
  const details = JSON.parse(readFileSync("walk/house-details/index.json")).rows;
  for (const [rear, id, roof, front, pairs] of [
    [655, "368-68", "#827367", 6027, [655, 5975]],
    [3887, "711-13", "#3a3d43", 3899, [3869, 3887]],
    [5644, "453-11", "#484c52", 5668, [5644]],
  ]) {
    assert.ok(!rows.includes(rear) && rows.includes(front));
    assert.equal(details[rear].id, id);
    assert.equal(models[rear][0], id);
    assert.equal(models[rear][3], roof);
    assert.deepEqual(reviewed[front].slice(1).map(([n]) => n), pairs);
    assert.ok(!models[front] && !details[front]);
  }
  assert.ok(models[5975] && models[3869] && details[3869]);
});

test("64 Prince faces the street and 14½ Cottage faces the court on their shared lots", () => {
  const models = JSON.parse(readFileSync("walk/house-models/index.json")).rows;
  const close = JSON.parse(readFileSync("walk/house-details/index.json")).rows;
  for (const [n, id, entrance] of [[4162, "693-4", "red entrance"], [4439, "660-14", "court door"]]) {
    const { spec } = JSON.parse(readFileSync("building-models/specs/" + n + ".json"));
    assert.ok(spec.parts.some(p => p.type === "door" && p.name === entrance && p.wall === "front"));
    assert.equal(models[n][0], id);
    assert.equal(close[n].id, id);
    assert.ok(!rows.includes(n) && !reviewed[n]);
  }
  // Keep 62 Prince and both outbuildings, and leave 14 Cottage on the automatic list.
  assert.ok(models[4147]);
  for (const n of [211, 219]) assert.deepEqual(reviewed[n].slice(1).map(([id]) => id), [4147, 4162]);
  assert.ok(rows.includes(4467) && reviewed[4467].some(pair => pair[0] === 4439));
});

test("Three rear homes have separate entrances and keep the street buildings", () => {
  const models = JSON.parse(readFileSync("walk/house-models/index.json")).rows;
  const close = JSON.parse(readFileSync("walk/house-details/index.json")).rows;
  for (const [n, id, sides] of [
    [368, "578-22", ["left", "front"]], [3924, "710-14", ["left", "right"]], [5153, "515-25", ["front"]],
  ]) {
    const { spec } = JSON.parse(readFileSync("building-models/specs/" + n + ".json"));
    assert.deepEqual(spec.parts.filter(p => p.type === "door").map(p => p.wall), sides);
    assert.equal(models[n][0], id);
    assert.equal(close[n].id, id);
    assert.ok(!rows.includes(n) && !reviewed[n]);
  }
  // Hamilton's street house keeps its City wall and automatic openings.
  assert.ok(rows.includes(3908) && !models[3908] && !close[3908]);
  assert.deepEqual(reviewed[3908].slice(1).map(([n, gap]) => [n, gap]), [[3924, 2.238]]);
  assert.ok(rows.includes(16610));
  assert.deepEqual(reviewed[16610].slice(1).map(([n]) => n), [5127, 5130, 5153]);
  assert.ok(models[4895] && models[5130]);
});

test("Kelly and Franklin have their own doors alongside the previous models", () => {
  const models = JSON.parse(readFileSync("walk/house-models/index.json")).rows;
  const close = JSON.parse(readFileSync("walk/house-details/index.json")).rows;
  for (const [n, id, sides] of [[4413, "670-7", ["front"]], [5062, "562-3", ["right", "back"]]]) {
    const { spec } = JSON.parse(readFileSync("building-models/specs/" + n + ".json"));
    assert.deepEqual(spec.parts.filter(p => p.type === "door").map(p => p.wall), sides);
    assert.equal(models[n][0], id);
    assert.equal(close[n].id, id);
    assert.ok(!rows.includes(n) && !reviewed[n]);
  }
  for (const [n, id] of [[3463, "670-14"], [5055, "562-4"], [5069, "562-2"]])
    assert.equal(models[n][0], id);
});

test("The new Porter end model leaves the Regent houses and shed clear", () => {
  const models = JSON.parse(readFileSync("walk/house-models/index.json")).rows;
  const drawings = JSON.parse(readFileSync("viewer/outbuildings/drawings.json"));
  // Row 18099 clips 178-114 and 178-132. It now has a model of its own,
  // replacing its earlier clearance check against the far end at 18103.
  assert.equal(models[18099][0], "100-12");
  assert.equal(models[18103][0], "100-22");
  assert.equal(reviewed[18099], undefined);
  for (const row of [12039, 12060, 12087, 2562]) {
    assert.equal(rows.includes(row), row !== 2562);
    assert.deepEqual(reviewed[row].slice(1).map(([n]) => n), [18099]);
  }
  assert.deepEqual(drawings[2562].slice(0, 3), ["999-2497", 1129, 12087]);
});

test("289 Elm keeps its openings while the neighboring model fails clearance", () => {
  const models = JSON.parse(readFileSync("walk/house-models/index.json")).rows;
  const colors = JSON.parse(readFileSync("viewer/homes/colors.json"));
  assert.ok(rows.includes(7236));
  assert.deepEqual(colors[7236], ["347-25", null, "3b4047"]);
  assert.ok(!models[18128]);
  assert.ok(!reviewed[7265]?.slice(1).some(([n]) => n === 18128));
});

test("Smith, Frost and Gorham keep fitted roofs while their close details await review", () => {
  const models = JSON.parse(readFileSync("walk/house-models/index.json")).rows;
  const details = JSON.parse(readFileSync("walk/house-details/index.json")).rows;
  for (const n of [18121, 18131, 18152]) {
    assert.ok(models[n], "Keep the surveyed shape of " + n);
    assert.ok(!details[n], "Recheck the openings and steps before restoring " + n);
  }
  assert.ok(!details[18128]);
  assert.equal(details[18160].id, models[18160][0]);
});

test("An attached house keeps its drawing only beside the exact models checked against its wall", () => {
  const b = { 0: "1-1", 4: 1 }, digest = n => "spec " + n;
  const clear = (walls, other = [2, 3], hash = digest, parts = {}, house = b) =>
    separateBuildings(house, new Set(other), hash, parts, { 1: ["1-1", ...walls] });
  const walls = [[2, 0, "spec 2"], [3, .3, "spec 3"]];
  assert.ok(clear(walls));
  assert.ok(!clear([]));
  assert.ok(!clear(walls.slice(1)));
  assert.ok(!clear([walls[0], [3, .31, "spec 3"]]));
  assert.ok(!clear(walls, [2, 3, 4]));
  assert.ok(!clear(walls, [1, 2]));
  assert.ok(!clear(walls, []));
  assert.ok(!clear(walls, [2, 3], n => n === 3 ? "changed" : digest(n)));
  assert.ok(!clear(walls, [2, 3], digest, { 3: [{ type: "dormer" }] }));
  assert.ok(!clear(walls, [2, 3], digest, {}, { 0: "1-1a", 4: 1 }));

  const spec = n => createHash("sha256").update(readFileSync("building-models/specs/" + n + ".json")).digest("hex");
  const selected = new Set(rows);
  for (const [key, [id, ...pairs]] of Object.entries(shared)) {
    const gaps = (reviewed[key] ?? [id]).slice(1), other = new Set([...pairs, ...gaps].map(([n]) => n));
    assert.equal(other.size, pairs.length + gaps.length, "Row " + key + " lists a model twice");
    assert.ok(selected.has(+key), "Check selection of row " + key);
    assert.ok(separateBuildings({ 0: id, 4: +key }, other, spec, {}), "Recheck the shared wall of row " + key);
  }
});
