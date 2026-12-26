// Each geometry type owns its worker and keeps only the latest queued block.
// A null result lets Walk build inline if the block is still current.
export function geometryJobs(createWorker, validate, timeout = 1500) {
  let worker, current, next, timer, disabled = false;
  function stop() {
    if (disabled) return;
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
      worker.postMessage({ id: job.id, input: job.input }, job.transfer);
    } catch {
      stop();
    }
  }
  return (id, input, transfer = []) => {
    if (disabled) return null;
    if (!worker) {
      try {
        worker = createWorker();
        worker.onerror = worker.onmessageerror = stop;
        worker.onmessage = ({ data }) => {
          if (!current || data?.id !== current.id || data?.output == null) return stop();
          try {
            if (!validate(data.output, current.input)) return stop();
          } catch {
            return stop();
          }
          clearTimeout(timer);
          current.resolve(data.output);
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
      const job = { id, input, transfer, resolve };
      if (!current) return send(job);
      next?.resolve(null);
      next = job;
    });
  };
}
