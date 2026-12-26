import test from "node:test";
import assert from "node:assert/strict";
import { treeJobs } from "./tree-jobs.mjs";

const points = [[5, 7, 11]];
function harness(timeout) {
  const sent = [];
  const worker = {
    postMessage(request) { sent.push(request); },
    terminate() { this.stopped = true; },
  };
  const run = treeJobs(() => worker, timeout);
  return { run, worker, sent };
}

test("one worker keeps only the latest queued jump and pairs replies with the right block", async () => {
  const { run, worker, sent } = harness();
  const first = run(1, points);
  const obsolete = run(2, points);
  const latest = run(3, [[1, 2, 3, true]]);
  assert.equal(await obsolete, null);
  assert.deepEqual(sent, [{ id: 1, points }]);
  const buffers = { wood: {}, leaves: {}, shadows: null };
  worker.onmessage({ data: { id: 1, buffers } });
  assert.equal(await first, buffers);
  assert.deepEqual(sent[1], { id: 3, points: [[1, 2, 3, true]] });
  const replacement = { ...buffers };
  worker.onmessage({ data: { id: 3, buffers: replacement } });
  assert.equal(await latest, replacement);
});

test("empty blocks skip the worker and a blocked constructor falls back for the session", async () => {
  let starts = 0;
  const run = treeJobs(() => {
    starts++;
    throw new Error("workers are disabled");
  });
  assert.equal(await run(1, []), null);
  assert.equal(starts, 0);
  assert.equal(await run(2, points), null);
  assert.equal(await run(3, points), null);
  assert.equal(starts, 1);
});

test("worker failures release waiting blocks for inline rendering", async () => {
  for (const fail of [
    (w) => w.onerror(),
    (w) => w.onmessageerror(),
    (w) => w.onmessage({ data: { id: 99, buffers: {} } }),
    (w) => w.onmessage({ data: { id: 1 } }),
    (w) => w.onmessage({ data: { id: 1, buffers: { wood: {} } } }),
    () => {}, // timeout
  ]) {
    const { run, worker, sent } = harness(10);
    const first = run(1, points);
    const second = run(2, points);
    fail(worker);
    assert.deepEqual(await Promise.all([first, second]), [null, null]);
    assert.equal(worker.stopped, true);
    assert.equal(await run(3, points), null);
    assert.equal(sent.length, 1);
  }
});

test("a failed post never leaves a block waiting", async () => {
  const { run, worker } = harness();
  worker.postMessage = () => { throw new Error("post failed"); };
  assert.equal(await run(1, points), null);
  assert.equal(worker.stopped, true);
});
