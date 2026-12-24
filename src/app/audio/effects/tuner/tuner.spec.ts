import type { AudioContext } from 'standardized-audio-context';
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
  const tuner = new Tuner(context as unknown as AudioContext, 'tuner', {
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
    const note = jest.fn();
    tuner.note$.subscribe(note);

    internals.worker.onmessage({ data: { note: noteA } });

    expect(note).toHaveBeenLastCalledWith(emptyNote);
  });

  it('updates and clears the note from worker messages', () => {
    const { tuner, internals } = createTuner();
    const notes: Note[] = [];
    tuner.note$.subscribe(value => {
      notes.push(value);
    });
    const latest = () => notes[notes.length - 1];

    tuner.active = true;
    internals.worker.onmessage({ data: { note: noteA } });
    const activeNote = latest();
    internals.worker.onmessage({ data: { note: null } });
    const nullNote = latest();
    internals.worker.onmessage({ data: { note: undefined } });
    const undefinedNote = latest();
    tuner.active = false;
    const bypassedNote = latest();
    jest.advanceTimersByTime(300);

    expect(activeNote).toEqual(noteA);
    expect(nullNote).toEqual(emptyNote);
    expect(undefinedNote).toEqual(emptyNote);
    expect(bypassedNote).toEqual(emptyNote);
  });

  it('starts pitch detection when activated and posts analyser data', () => {
    const { context, tuner, internals } = createTuner();
    (context as unknown as { sampleRate: number }).sampleRate = 48000;
    const post = jest.spyOn(internals.worker, 'postMessage');
    const active = jest.fn();
    tuner.active$.subscribe(active);

    tuner.active = true;
    jest.advanceTimersByTime(300);

    expect(active).toHaveBeenLastCalledWith(true);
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

  it('terminates worker and completes streams on disposal', () => {
    const { tuner, internals } = createTuner();
    const terminate = jest.spyOn(internals.worker, 'terminate');
    const noteComplete = jest.fn();
    const activeComplete = jest.fn();
    tuner.note$.subscribe({ complete: noteComplete });
    tuner.active$.subscribe({ complete: activeComplete });
    tuner.active = true;
    jest.advanceTimersByTime(300);
    tuner.active = false;
    jest.advanceTimersByTime(300);

    tuner.dispose();

    expect(terminate).toHaveBeenCalled();
    expect(noteComplete).toHaveBeenCalled();
    expect(activeComplete).toHaveBeenCalled();
    expect(tuner.input).toBeNull();
    expect(tuner.output).toBeNull();
    expect(internals.preHPFilter.connections).toEqual([]);
  });
});
