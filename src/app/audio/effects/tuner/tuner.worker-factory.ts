export function createTunerWorker(): Worker {
  return new Worker(new URL('./tuner.worker', import.meta.url), {
    type: 'module'
  });
}
