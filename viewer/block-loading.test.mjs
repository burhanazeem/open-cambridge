import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Group } from "three";
import { parkTraffic, traffic, yieldTraffic } from "./harvard-square-now.js";
import { ensureTiles, hasModel } from "./houses.js";
import { memorialRecords } from "./memorial-layer.mjs";
import { disposeActor } from "./vehicles.js";

test("staging or dropping another Harvard block cannot redirect the visible cars", t => {
  const visible = new Group(), staged = new Group();
  const release = group => group.children.slice().forEach(disposeActor);
  t.after(() => { release(visible); release(staged); });
  const [eye] = traffic(1);
  parkTraffic(visible, 1);
  parkTraffic(staged, 1);
  yieldTraffic(eye, visible);
  assert.equal(visible.children[0].visible, false);
  assert.equal(staged.children[0].visible, true);
  yieldTraffic(null, new Group());
  assert.equal(visible.children[0].visible, false);
  release(staged);
  yieldTraffic(null, visible);
  assert.equal(visible.children[0].visible, true);
});

// Drive the first deadline by hand, including the case where headers arrive
// but the body never finishes. Subsequent requests must use fresh signals.
function stalledRequest(t, retry, body) {
  const controller = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => controller.signal, { times: 1 });
  const request = t.mock.method(globalThis, "fetch", async (url, { signal } = {}) => {
    if (controller.signal.aborted) {
      signal.throwIfAborted();
      return retry(url);
    }
    const wait = () => new Promise((_, reject) =>
      signal.addEventListener("abort", () => reject(signal.reason), { once: true }));
    return body ? { ok: true, [body]: wait } : wait();
  });
  return async () => {
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(request.mock.callCount(), 1, "concurrent loads share a request");
    assert.equal(request.mock.calls[0].arguments[1].signal, controller.signal);
    assert.equal(timeout.mock.calls[0].arguments[0], 8000);
    controller.abort(new DOMException("Timed out", "TimeoutError"));
  };
}

test("a stalled tile body falls back for both callers and can be retried", async t => {
  const expire = stalledRequest(t, url => new Response(readFileSync(new URL("../" + url, import.meta.url))), "arrayBuffer");
  const load = () => ensureTiles(-12450, 7250); // Only tile C-1.
  const pending = Promise.all([load(), load()]);
  await expire();
  assert.deepEqual(await pending, [1, 1]);
  assert.equal(hasModel(12455), false);
  assert.equal(await load(), 0);
  assert.equal(hasModel(12455), true);
});

test("a stalled Memorial request falls back to city models and can be retried", async t => {
  const expire = stalledRequest(t, () => Response.json([[42, "example"]]));
  const warning = t.mock.method(console, "warn", () => {});
  const pending = memorialRecords();
  assert.equal(memorialRecords(), pending);
  await expire();
  assert.equal(await pending, null);
  assert.equal(warning.mock.calls[0].arguments[0].name, "TimeoutError");
  assert.deepEqual((await memorialRecords()).get(42), [42, "example"]);
});
