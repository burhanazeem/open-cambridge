import test from "node:test";
import assert from "node:assert/strict";
import { geometryJobs } from "./geometry-jobs.mjs";

const points = [[5, 7, 11]];
const buffers = { wood: {}, leaves: {}, shadows: null };
const validTrees = (output) => output.wood && output.leaves;
function harness(validate = validTrees, timeout) {
  const sent = [];
  let starts = 0;
  const worker = {
    postMessage(request) { sent.push(request); },
    terminate() { this.stopped = true; },
  };
  const run = geometryJobs(() => { starts++; return worker; }, validate, timeout);
  return { run, worker, sent, get starts() { return starts; } };
}

test("one worker keeps only the latest queued jump and pairs replies with the right block", async () => {
  const { run, worker, sent } = harness();
  const first = run(1, points);
  const obsolete = run(2, points);
  const latest = run(3, [[1, 2, 3, true]]);
  assert.equal(await obsolete, null);
  assert.deepEqual(sent, [{ id: 1, input: points }]);
  worker.onmessage({ data: { id: 1, output: buffers } });
  assert.equal(await first, buffers);
  assert.deepEqual(sent[1], { id: 3, input: [[1, 2, 3, true]] });
  const replacement = { ...buffers };
  worker.onmessage({ data: { id: 3, output: replacement } });
  assert.equal(await latest, replacement);
});

test("workers reuse their own session, validate against the input and fail independently", async () => {
  const trees = harness();
  const buildings = harness((output, input) => output.row === input.row);
  const treeJob = trees.run(1, []);
  const first = buildings.run(1, { row: 6156 });
  assert.deepEqual(trees.sent, [{ id: 1, input: [] }]);
  assert.deepEqual(buildings.sent, [{ id: 1, input: { row: 6156 } }]);
  const mesh = { row: 6156 };
  buildings.worker.onmessage({ data: { id: 1, output: mesh } });
  assert.equal(await first, mesh);
  const second = buildings.run(2, { row: 6157 });
  assert.equal(buildings.starts, 1);
  buildings.worker.onmessage({ data: { id: 2, output: mesh } });
  assert.equal(await second, null);
  assert.equal(buildings.run(3, {}), null);
  trees.worker.onmessage({ data: { id: 1, output: buffers } });
  assert.equal(await treeJob, buffers);
});

test("a blocked constructor falls back for the session", () => {
  let starts = 0;
  const run = geometryJobs(() => {
    starts++;
    throw new Error("workers are disabled");
  }, validTrees);
  assert.equal(starts, 0);
  assert.equal(run(1, points), null);
  assert.equal(run(2, points), null);
  assert.equal(starts, 1);
});

test("worker failures release waiting blocks for inline rendering", async () => {
  for (const fail of [
    (w) => w.onerror(),
    (w) => w.onmessageerror(),
    (w) => w.onmessage({ data: { id: 2, output: buffers } }),
    (w) => w.onmessage({ data: null }),
    (w) => w.onmessage({ data: { id: 1 } }),
    (w) => w.onmessage({ data: { id: 1, output: { wood: {} } } }),
    () => {}, // timeout
  ]) {
    const { run, worker, sent } = harness(validTrees, 10);
    const first = run(1, points);
    const second = run(2, points);
    fail(worker);
    assert.deepEqual(await Promise.all([first, second]), [null, null]);
    worker.onmessage({ data: { id: 1, output: buffers } });
    assert.equal(worker.stopped, true);
    assert.equal(await run(3, points), null);
    assert.equal(sent.length, 1);
  }
});

test("a duplicate reply cannot supply geometry to a later request", async () => {
  const { run, worker } = harness();
  const first = run(1, points);
  const second = run(2, points);
  const reply = { data: { id: 1, output: buffers } };
  worker.onmessage(reply);
  worker.onmessage(reply);
  assert.equal(await first, buffers);
  assert.equal(await second, null);
  assert.equal(worker.stopped, true);
});

test("a validator exception releases the active and queued jobs", async () => {
  const { run, worker } = harness(() => { throw new Error("bad mesh"); });
  const jobs = [run(1, {}), run(2, {})];
  worker.onmessage({ data: { id: 1, output: {} } });
  assert.deepEqual(await Promise.all(jobs), [null, null]);
  assert.equal(worker.stopped, true);
});

test("a failed post never leaves a block waiting", async () => {
  const { run, worker } = harness();
  worker.postMessage = () => { throw new Error("post failed"); };
  assert.equal(await run(1, points), null);
  assert.equal(worker.stopped, true);
});

test("only dispatched jobs transfer their packed model data", async () => {
  const { run, worker } = harness();
  const received = [];
  worker.postMessage = (data, transfer) => received.push(structuredClone(data, { transfer }));
  const inputs = [1, 2, 3].map(id => new Uint32Array([id]));
  const jobs = inputs.map((input, i) => run(i + 1, input, [input.buffer]));
  assert.equal(await jobs[1], null);
  assert.deepEqual(inputs.map(input => input.length), [0, 1, 1]);
  for (const id of [1, 3]) worker.onmessage({ data: { id, output: buffers } });
  assert.deepEqual(await Promise.all(jobs), [buffers, null, buffers]);
  assert.deepEqual(inputs.map(input => input.length), [0, 1, 0]);
  assert.deepEqual(received.map(({ id, input }) => [id, input[0]]), [[1, 1], [3, 3]]);
});

test("warming is optional and does not send or replace a job", async () => {
  const h = harness();
  assert.equal(h.starts, 0);
  assert.equal(h.run.warm(), true);
  assert.deepEqual(h.sent, []);
  const first = h.run(5, points);
  assert.equal(h.run.warm(), true);
  assert.equal(h.starts, 1);
  assert.deepEqual(h.sent, [{ id: 5, input: points }]);
  h.worker.onmessage({ data: { id: 5, output: buffers } });
  assert.equal(await first, buffers);
});

test("a worker that cannot start stays on the inline path", () => {
  let attempts = 0;
  const run = geometryJobs(() => { attempts++; throw Error("unavailable"); }, validTrees);
  assert.equal(run.warm(), false);
  assert.equal(run(1, points), null);
  assert.equal(attempts, 1);
});
