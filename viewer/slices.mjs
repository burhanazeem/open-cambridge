// The other viewers and forced camera changes need the complete mesh now.
// Walk can instead pause at the same checkpoints while the old block is visible.
export function finishNow(steps) {
  let result;
  do result = steps.next(); while (!result.done);
  return result.value;
}

function resumeLater() {
  // Yield to input and painting before resuming another batch. Ordinary
  // background tasks avoid the minimum delay of repeated nested timers.
  if (globalThis.scheduler?.postTask)
    return globalThis.scheduler.postTask(() => {}, { priority: "background" });
  return new Promise(resolve => setTimeout(resolve, 0));
}

// A bare yield is a budget checkpoint. A promise waits for a worker. Always
// close a superseded iterator so its finally can release the unfinished block.
export async function runSlices(steps, current, pause = resumeLater, budget = 5) {
  let deadline = performance.now() + budget;
  let input;
  try {
    while (current()) {
      const { value, done } = steps.next(input);
      if (done) return value;
      input = undefined;
      if (value) input = await value;
      if (performance.now() >= deadline && current()) {
        await pause();
        deadline = performance.now() + budget;
      }
    }
  } finally {
    steps.return();
  }
}
