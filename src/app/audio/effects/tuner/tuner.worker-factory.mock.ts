export function createTunerWorker(): Worker {
  return {
    onmessage: null,
    postMessage() {},
    terminate() {}
  } as unknown as Worker;
}
