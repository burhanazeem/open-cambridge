// Walk needs only the most recent block. Keep at most one job in flight and
// coalesce rapid jumps into one replacement. Null requests an inline build.
export function treeJobs(createWorker, timeout = 1500) {
  let worker, current, next, timer, disabled = false;
  function stop() {
    disabled = true;
    clearTimeout(timer);
    worker?.terminate();
    current?.resolve(null);
    next?.resolve(null);
    current = next = worker = null;
  }
  function send(job) {
    current = job;
    timer = setTimeout(stop, timeout);
    try {
      worker.postMessage({ id: job.id, points: job.points });
    } catch {
      stop();
    }
  }
  return (id, points) => {
    if (disabled || !points.length) return null;
    if (!worker) {
      try {
        worker = createWorker();
        worker.onerror = worker.onmessageerror = stop;
        worker.onmessage = ({ data }) => {
          if (!current || data?.id !== current.id || !data.buffers?.wood || !data.buffers.leaves) return stop();
          clearTimeout(timer);
          current.resolve(data.buffers);
          current = null;
          if (next) {
            const job = next;
            next = null;
            send(job);
          }
        };
      } catch {
        stop();
        return null;
      }
    }
    return new Promise((resolve) => {
      const job = { id, points, resolve };
      if (!current) return send(job);
      next?.resolve(null);
      next = job;
    });
  };
}
