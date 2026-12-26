import { test } from "node:test";
import assert from "node:assert/strict";
import { finishNow, runSlices } from "./slices.mjs";

test("a sliced build and a forced build publish the same complete result", async () => {
  function* build() {
    const values = [];
    for (let i = 0; i < 12; i++) {
      values.push(i);
      yield;
    }
    return values;
  }
  let pauses = 0;
  const result = await runSlices(build(), () => true, () => pauses++, 0);
  assert.equal(pauses, 12);
  assert.deepEqual(result, finishNow(build()));
});

test("a newer camera supersedes work even while waiting on a worker", async () => {
  let current = true, disposed = 0;
  function* build() {
    try {
      const reply = yield Promise.resolve(7);
      assert.equal(reply, 7);
      yield Promise.resolve().then(() => current = false);
      assert.fail("published a stale block");
    } finally {
      disposed++;
    }
  }
  await runSlices(build(), () => current);
  assert.equal(disposed, 1);
});

test("the default slice resumes at background priority and also works without a task scheduler", async t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "scheduler");
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "scheduler", previous);
    else delete globalThis.scheduler;
  });
  const calls = [];
  function* build() {
    yield;
    return 42;
  }
  const scheduler = {
    async postTask(callback, { priority }) {
      calls.push(priority);
      callback();
    },
  };
  for (const value of [scheduler, undefined]) {
    Object.defineProperty(globalThis, "scheduler", { value, configurable: true });
    assert.equal(await runSlices(build(), () => true, undefined, 0), 42);
  }
  assert.deepEqual(calls, ["background"]);
});
