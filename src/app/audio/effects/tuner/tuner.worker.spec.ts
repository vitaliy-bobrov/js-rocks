import type { TunerRequestMessage, TunerResponse } from './tuner.interface';

describe('tuner worker', () => {
  let messageListener: (event: TunerRequestMessage) => void;
  let postMessageSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.resetModules();
    const addEventListenerSpy = jest
      .spyOn(globalThis, 'addEventListener')
      .mockImplementation(() => undefined);
    postMessageSpy = jest
      .spyOn(globalThis, 'postMessage')
      .mockImplementation(() => undefined);

    // eslint-disable-next-line @typescript-eslint/no-require-imports -- reload the worker after resetModules
    require('./tuner.worker');

    const calls = addEventListenerSpy.mock.calls as unknown as [
      string,
      (event: TunerRequestMessage) => void
    ][];
    const messageCall = calls.find(([type]) => type === 'message');
    messageListener = messageCall[1];
    addEventListenerSpy.mockRestore();
  });

  afterEach(() => {
    postMessageSpy.mockRestore();
  });

  it('returns no note for a silent buffer', () => {
    const buffer = new Uint8Array(64);
    buffer.fill(128);
    const request: TunerRequestMessage = {
      data: { buffer, sampleRate: 44100 }
    };

    messageListener(request);

    const calls = postMessageSpy.mock.calls as unknown as [TunerResponse][];
    expect(calls[0][0]).toEqual({ note: null });
  });

  it('detects the pitch of a synthetic A4 tone', () => {
    const buffer = new Uint8Array(1024);
    for (let i = 0; i < buffer.length; i++) {
      buffer[i] = Math.round(
        128 + 127 * Math.sin((2 * Math.PI * 440 * i) / 44100)
      );
    }
    const request: TunerRequestMessage = {
      data: { buffer, sampleRate: 44100 }
    };

    messageListener(request);

    const calls = postMessageSpy.mock.calls as unknown as [TunerResponse][];
    const note = calls[0][0].note;
    expect(note.symbol).toBe('A');
    expect(note.frequency).toBeCloseTo(440, 5);
    expect(note.octave).toBe(4);
    expect(note.cents).toBe(-14);
  });
});
