// Keep the published run immutable. Waiting follows real Cambridge time.
// Once aboard, only this replay's monotonic clock and timetable advance.
export const rates = [1, 2, 5, 10, 30];
export function subwayClock(run, waiting) {
  let speed = 1, anchor = null, base = run.departure, last = base, next = 1;
  const replay = now => base + (anchor === null ? 0 : Math.max(0, now - anchor)) * speed;
  return {
    get rate() { return speed; },
    get waiting() { return waiting; },
    start(now) { anchor ??= now; },
    skip(now) {
      if (!waiting) return;
      waiting = false;
      anchor = now;
    },
    setRate(rate, now) {
      if (waiting || !rates.includes(rate) || rate === speed) return;
      if (anchor !== null) {
        base = replay(now);
        anchor = now;
      }
      speed = rate;
    },
    step(wall, now, end) {
      if (waiting) {
        if (wall < run.departure) return wall;
        waiting = false;
        base = wall;
        anchor = now;
      }
      const target = Math.min(run.calls[end].arrival, replay(now));
      // Even a very slow frame must show the train at each intermediate
      // platform before continuing. Keep elapsed time for the next frame.
      const station = run.calls[next];
      if (next <= end && target >= station.arrival) {
        last = station.arrival;
        next++;
      } else last = Math.max(last, target);
      return last;
    },
  };
}
