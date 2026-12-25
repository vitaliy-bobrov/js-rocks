import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';

setupZonelessTestEnv();

// Global mocks for jsdom.
const mock = () => {
  let storage: Record<string, string> = {};
  return {
    getItem: (key: string) => (key in storage ? storage[key] : null),
    setItem: (key: string, value: string) => (storage[key] = value || ''),
    removeItem: (key: string) => Reflect.deleteProperty(storage, key),
    clear: () => (storage = {})
  };
};

Object.defineProperty(window, 'localStorage', { value: mock() });
Object.defineProperty(window, 'sessionStorage', { value: mock() });
Object.defineProperty(window, 'getComputedStyle', {
  value: () => ['-webkit-appearance']
});

Object.defineProperty(document.body.style, 'transform', {
  value: () => {
    return {
      enumerable: true,
      configurable: true
    };
  }
});

Object.defineProperty(navigator, 'mediaDevices', {
  configurable: true,
  value: {
    enumerateDevices: (): Promise<unknown[]> => Promise.resolve([]),
    getUserMedia: (): Promise<{ getAudioTracks: () => unknown[] }> =>
      Promise.resolve({ getAudioTracks: () => [] }),
    addEventListener: (): void => undefined
  }
});

Object.defineProperty(HTMLMediaElement.prototype, 'play', {
  configurable: true,
  value: (): Promise<void> => Promise.resolve()
});

Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
  configurable: true,
  value: (): void => undefined
});

Object.defineProperty(HTMLMediaElement.prototype, 'setSinkId', {
  configurable: true,
  value: (): Promise<void> => Promise.resolve()
});

Object.defineProperty(HTMLMediaElement.prototype, 'sinkId', {
  configurable: true,
  writable: true,
  value: ''
});

if (!('srcObject' in HTMLMediaElement.prototype)) {
  Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', {
    configurable: true,
    writable: true,
    value: null
  });
}
