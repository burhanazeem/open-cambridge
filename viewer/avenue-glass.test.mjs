import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { avenueGlass, displaySeed } from "./avenue-glass.mjs";
import { dispose } from "./dispose.js";
import { createLighting } from "./lighting.js";

// Record the draw operations so we can check deterministic artwork without
// requiring a browser, display or native canvas module in the offline suite.
function canvasMock(t) {
  const createElement = t.mock.fn(() => {
    const commands = [];
    const ctx = {};
    for (const key of [
      "fillRect",
      "rect",
      "clip",
      "rotate",
      "translate",
      "scale",
      "beginPath",
      "save",
      "restore",
      "fill",
      "ellipse",
    ]) {
      ctx[key] = (...args) => commands.push([key, ...args, ctx.fillStyle?.stops ?? ctx.fillStyle]);
    }
    ctx.createLinearGradient = ctx.createRadialGradient = (...args) => ({
      stops: [args],
      addColorStop(offset, color) {
        this.stops.push([offset, color]);
      },
    });
    return { getContext: () => ctx, commands };
  });
  globalThis.document = { createElement };
  t.after(() => {
    delete globalThis.document;
  });
  return createElement;
}

function block() {
  const model = new T.Mesh();
  const light = createLighting(
    new T.DirectionalLight(),
    new T.HemisphereLight(),
    model,
    new T.FogExp2(),
    new T.Color(),
  );
  const field = { texture: new T.Texture(), center: new T.Vector2(2187, 4507), span: 1600 };
  return { light, field };
}

test("shop displays remain in one illustrated family across adjacent panes", () => {
  const names = ["Pill Hardware", "Central Square Florist", "DUNKIN’", "Leader Bank"];
  for (const label of ["CÀ PHÊ COLLECTIVE", "CAFFÈ NERO", "JAHO"])
    assert.equal(displaySeed(label, 0.4), displaySeed("Cafe", 0.4));
  for (const [index, label] of names.entries()) {
    for (const seed of [0, 0.1, 0.5, 0.99, 1]) {
      assert.equal(Math.floor(Math.fround(displaySeed(label, seed)) * 4), index);
    }
    assert.notEqual(displaySeed(label, 0.1), displaySeed(label, 0.3));
  }
});

test("one atlas per active resolution, with ownership separate from the block height field", (t) => {
  const create = canvasMock(t);
  const { light, field } = block();
  const first = avenueGlass(T, light.windowSky, field, false);
  const second = avenueGlass(T, light.windowSky, field, false);
  const phone = avenueGlass(T, light.windowSky, field, true);
  const atlas = first.uniforms.bwInterior.value;
  const small = phone.uniforms.bwInterior.value;
  assert.equal(create.mock.callCount(), 2);
  assert.equal(atlas, second.uniforms.bwInterior.value);
  assert.notEqual(atlas, small);
  assert.equal(small.image.width, atlas.image.width / 2);
  assert.equal(small.image.height, atlas.image.height / 2);
  assert.equal(small.flipY, false);
  assert.equal(atlas.colorSpace, T.SRGBColorSpace);
  assert.equal(atlas.image.commands.filter(([op]) => op === "clip").length, 48);
  assert.equal(atlas.image.height, 12 * 160);
  assert.equal(phone.defines.COMPACT_GLASS, 1);
  const disposed = [];
  for (const texture of [atlas, small, field.texture])
    texture.addEventListener("dispose", () => disposed.push(texture));
  const firstBlock = new T.Group();
  firstBlock.add(new T.Mesh(new T.PlaneGeometry(), first));
  dispose(firstBlock);
  first.dispose();
  assert.equal(disposed.length, 0);
  second.dispose();
  phone.dispose();
  assert.deepEqual(disposed, [atlas, small]);
  const reloaded = avenueGlass(T, light.windowSky, field, false);
  assert.notEqual(reloaded.uniforms.bwInterior.value, atlas);
  assert.deepEqual(reloaded.uniforms.bwInterior.value.image.commands, atlas.image.commands);
  reloaded.dispose();
});

test("windows keep the live block and lighting references across preset changes", (t) => {
  canvasMock(t);
  const { light, field } = block();
  const material = avenueGlass(T, light.windowSky, field);
  assert.ok(material.fog);
  assert.equal(material.uniforms.roof.value, field.texture);
  assert.equal(material.uniforms.fieldCenter.value, field.center);
  assert.equal(material.uniforms.fieldSpan.value, field.span);
  light.set("morning", false);
  const before = material.uniforms.towardSun.value.clone();
  light.set("golden", false);
  assert.ok(before.distanceTo(material.uniforms.towardSun.value) > 1);
  light.set("rain", false);
  assert.equal(material.uniforms.dusk.value, 1);
  light.set("live", false, false, { name: "rain", offset: [50, -120, 84], nightFactor: 0.9 });
  assert.equal(material.uniforms.nightFactor.value, 0.9);
  material.dispose();
});
