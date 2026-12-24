export function createTunerWorker(): Worker {
  return {
    onmessage: null,
    // eslint-disable-next-line @typescript-eslint/no-empty-function -- Test double.
    postMessage() {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function -- Test double.
    terminate() {}
  } as unknown as Worker;
}
