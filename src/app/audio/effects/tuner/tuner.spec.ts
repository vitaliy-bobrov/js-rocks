import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import { Tuner } from './tuner';
import type { Note } from './tuner.interface';

interface WorkerState {
  onmessage: ((event: { data: { note?: Note | null } }) => void) | null;
  postMessage: (message: { buffer: Uint8Array; sampleRate: number }) => void;
  terminate: () => void;
}

interface TunerInternals {
  worker: WorkerState;
  preHPFilter: {
    type: string;
    frequency: { value: number };
    Q: { value: number };
    connections: unknown[];
  };
  analyserNode: {
    fftSize: number;
    connections: unknown[];
    getByteTimeDomainData: (buffer: Uint8Array) => void;
  };
}

const emptyNote: Note = {
  symbol: '',
  frequency: null,
  octave: null,
  cents: null
};

const noteA: Note = {
  symbol: 'A',
  frequency: 440,
  octave: 4,
  cents: 3
};

function createTuner() {
  const context = new AudioContextMock();
  const tuner = new Tuner(context, 'tuner', {
    active: false
  });
  return {
    context,
    tuner,
    internals: tuner as unknown as TunerInternals
  };
}

describe('Tuner', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('creates the analyser chain and worker listener', () => {
    const { tuner, internals } = createTuner();

    expect(internals.preHPFilter.type).toBe('highpass');
    expect(internals.preHPFilter.Q.value).toBeCloseTo(Math.SQRT1_2, 7);
    expect(internals.preHPFilter.frequency.value).toBe(20);
    expect(internals.analyserNode.fftSize).toBe(4096);
    expect(internals.preHPFilter.connections).toEqual([internals.analyserNode]);
    expect(typeof internals.worker.onmessage).toBe('function');
    expect(tuner.takeSnapshot()).toEqual({
      model: 'tuner',
      params: { active: false }
    });
  });

  it('ignores worker messages while bypassed', () => {
    const { tuner, internals } = createTuner();

    internals.worker.onmessage({ data: { note: noteA } });

    expect(tuner.note).toEqual(emptyNote);
  });

  it('updates and clears the note from worker messages', () => {
    const { tuner, internals } = createTuner();

    tuner.active = true;
    internals.worker.onmessage({ data: { note: noteA } });
    expect(tuner.note).toEqual(noteA);
    internals.worker.onmessage({ data: { note: null } });
    expect(tuner.note).toEqual(emptyNote);
    internals.worker.onmessage({ data: { note: undefined } });
    expect(tuner.note).toEqual(emptyNote);
    tuner.active = false;
    internals.worker.onmessage({ data: { note: noteA } });
    expect(tuner.note).toEqual(emptyNote);
    jest.advanceTimersByTime(300);
  });

  it('starts pitch detection when activated and posts analyser data', () => {
    const { context, tuner, internals } = createTuner();
    (context as unknown as { sampleRate: number }).sampleRate = 48000;
    const post = jest.spyOn(internals.worker, 'postMessage');

    tuner.active = true;
    jest.advanceTimersByTime(300);

    expect(tuner.active).toBe(true);
    expect(post).toHaveBeenCalledTimes(1);
    const message = post.mock.calls[0][0];
    expect(message.sampleRate).toBe(48000);
    expect(message.buffer).toBeInstanceOf(Uint8Array);
    expect(message.buffer.length).toBe(2048);
    expect(Array.from(message.buffer).every(value => value === 128)).toBe(true);

    tuner.active = false;
    jest.advanceTimersByTime(300);
  });

  it('stops posting analyser data after bypass', () => {
    const { tuner, internals } = createTuner();
    const post = jest.spyOn(internals.worker, 'postMessage');

    tuner.active = true;
    jest.advanceTimersByTime(300);
    tuner.active = false;
    jest.advanceTimersByTime(300);
    const callsAfterBypass = post.mock.calls.length;
    jest.advanceTimersByTime(900);

    expect(callsAfterBypass).toBeGreaterThanOrEqual(1);
    expect(post).toHaveBeenCalledTimes(callsAfterBypass);
  });

  it('terminates worker and stops pitch detection on disposal', () => {
    const { tuner, internals } = createTuner();
    const terminate = jest.spyOn(internals.worker, 'terminate');
    tuner.active = true;
    jest.advanceTimersByTime(300);
    tuner.active = false;
    jest.advanceTimersByTime(300);

    tuner.dispose();

    expect(terminate).toHaveBeenCalled();
    expect(tuner.input).toBeNull();
    expect(tuner.output).toBeNull();
    expect(internals.preHPFilter.connections).toEqual([]);
  });
});
