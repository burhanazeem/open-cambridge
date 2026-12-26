// A single worker can serve overlapping requests for the same static asset.
// A failed or blocked job returns null so the caller can build it directly.
export function oneShotWorker(valid) {
  let pending;
  return launch => {
    if (pending) return pending;
    let worker;
    try {
      worker = launch();
    } catch {
      return null;
    }
    pending = new Promise(resolve => {
      const timer = setTimeout(() => resolve(null), 4000);
      worker.onmessage = ({ data }) => {
        clearTimeout(timer);
        resolve(valid(data) ? data : null);
      };
      worker.onerror = worker.onmessageerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
    }).finally(() => {
      worker.terminate();
      pending = null;
    });
    return pending;
  };
}
