import type { Observable } from 'rxjs';
import { BehaviorSubject, of } from 'rxjs';
import type { AudioBuffer, AudioContext } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import { Cabinet } from './cabinet';

interface CabinetInternals {
  convolver: { buffer: AudioBuffer | null; connections: unknown[] };
  makeUpGain: { gain: { value: number }; connections: unknown[] };
  bassNode: {
    type: string;
    frequency: { value: number };
    gain: { value: number };
    connections: unknown[];
  };
  midNode: {
    type: string;
    frequency: { value: number };
    Q: { value: number };
    gain: { value: number };
    connections: unknown[];
  };
  trebleNode: {
    type: string;
    frequency: { value: number };
    gain: { value: number };
    connections: unknown[];
  };
}

function createCabinet(
  options: {
    gain?: number;
    maxGain?: number;
    buffer$?: Observable<AudioBuffer>;
  } = {}
) {
  const context = new AudioContextMock();
  const buffer = { duration: 1 } as unknown as AudioBuffer;
  const buffer$ = options.buffer$ ?? of(buffer);
  const gain = options.gain ?? 2;
  const maxGain = options.maxGain ?? 10;
  const cabinet = new Cabinet(
    context as unknown as AudioContext,
    'cabinet',
    buffer$,
    gain,
    maxGain
  );

  return {
    context,
    cabinet,
    buffer,
    internals: cabinet as unknown as CabinetInternals
  };
}

function trackCompletion(observable: Observable<unknown>) {
  const complete = jest.fn();
  observable.subscribe({ complete });
  return complete;
}

describe('Cabinet', () => {
  it('creates the processor chain and sets convolver buffer', () => {
    const { cabinet, buffer, internals } = createCabinet({
      gain: 2,
      maxGain: 10
    });

    expect(internals.convolver.buffer).toBe(buffer);
    expect(internals.convolver.connections).toEqual([internals.makeUpGain]);
    expect(internals.bassNode.type).toBe('lowshelf');
    expect(internals.bassNode.frequency.value).toBe(320);
    expect(internals.midNode.type).toBe('peaking');
    expect(internals.midNode.frequency.value).toBe(1000);
    expect(internals.midNode.Q.value).toBeCloseTo(Math.SQRT1_2, 7);
    expect(internals.trebleNode.type).toBe('highshelf');
    expect(internals.trebleNode.frequency.value).toBe(3200);
    expect(cabinet.takeSnapshot()).toEqual({
      model: 'cabinet',
      params: {
        active: false,
        bass: 0.5,
        mid: 0.5,
        treble: 0.5,
        gain: 2
      }
    });
  });

  it('updates convolver buffer when the stream emits again', () => {
    const first = { duration: 1 } as unknown as AudioBuffer;
    const second = { duration: 2 } as unknown as AudioBuffer;
    const buffer$ = new BehaviorSubject(first);
    const { internals } = createCabinet({ buffer$ });

    buffer$.next(second);

    expect(internals.convolver.buffer).toBe(second);
  });

  it('clamps bass, mid and treble and emits their values', () => {
    const { cabinet, internals } = createCabinet();
    const bass = jest.fn();
    const mid = jest.fn();
    const treble = jest.fn();
    cabinet.bass$.subscribe(bass);
    cabinet.mid$.subscribe(mid);
    cabinet.treble$.subscribe(treble);

    cabinet.bass = 4;
    cabinet.bass = 20;
    cabinet.bass = -20;
    cabinet.mid = 3;
    cabinet.mid = 15;
    cabinet.mid = -15;
    cabinet.treble = 2;
    cabinet.treble = 15;
    cabinet.treble = -15;

    expect(bass).toHaveBeenNthCalledWith(2, 4);
    expect(bass).toHaveBeenNthCalledWith(3, 12);
    expect(bass).toHaveBeenNthCalledWith(4, -12);
    expect(mid).toHaveBeenNthCalledWith(2, 3);
    expect(mid).toHaveBeenNthCalledWith(3, 12);
    expect(mid).toHaveBeenNthCalledWith(4, -12);
    expect(treble).toHaveBeenNthCalledWith(2, 2);
    expect(treble).toHaveBeenNthCalledWith(3, 12);
    expect(treble).toHaveBeenNthCalledWith(4, -12);
    expect(internals.bassNode.gain.value).toBe(-12);
    expect(internals.midNode.gain.value).toBe(-12);
    expect(internals.trebleNode.gain.value).toBe(-12);
  });

  it('clamps make up gain to its configured range', () => {
    const { cabinet, internals } = createCabinet({ gain: 5, maxGain: 8 });
    const gain = jest.fn();
    cabinet.makeUpGain$.subscribe(gain);

    cabinet.gain = 6;
    cabinet.gain = 0;
    cabinet.gain = 20;

    expect(gain).toHaveBeenNthCalledWith(2, 6);
    expect(gain).toHaveBeenNthCalledWith(3, 1);
    expect(gain).toHaveBeenNthCalledWith(4, 8);
    expect(internals.makeUpGain.gain.value).toBe(8);
    expect(cabinet.takeSnapshot().params.gain).toBe(8);
  });

  it('toggles bypass and reports active state in snapshots', () => {
    const { cabinet } = createCabinet();

    cabinet.active = true;
    const activeSnapshot = cabinet.takeSnapshot();
    cabinet.active = false;
    const bypassedSnapshot = cabinet.takeSnapshot();

    expect(activeSnapshot.params.active).toBe(true);
    expect(bypassedSnapshot.params.active).toBe(false);
    expect(cabinet.takeSnapshot().model).toBe('cabinet');
  });

  it('updates convolver, gain limits and id', () => {
    const newBuffer = { duration: 3 } as unknown as AudioBuffer;
    const buffer$ = new BehaviorSubject(newBuffer);
    const { cabinet, internals } = createCabinet();

    cabinet.updateConvolver(buffer$, 7, 6, 'updated-cabinet');

    expect(cabinet.takeSnapshot().model).toBe('updated-cabinet');
    expect(cabinet.takeSnapshot().params.gain).toBe(6);
    expect(internals.convolver.buffer).toBe(newBuffer);
    expect(internals.convolver.connections).toEqual([internals.makeUpGain]);
  });

  it('clamps gain to at least one on convolver update', () => {
    const newBuffer = { duration: 3 } as unknown as AudioBuffer;
    const { cabinet } = createCabinet({ maxGain: 8 });

    cabinet.updateConvolver(of(newBuffer), 0.25, 8, 'quiet-cabinet');

    expect(cabinet.takeSnapshot().params.gain).toBe(1);
  });

  it('disposes audio nodes, convolver buffer and observable streams', () => {
    const { cabinet, internals } = createCabinet();
    const convolver = internals.convolver;
    const makeUpGain = internals.makeUpGain;
    const completions = [
      cabinet.bass$,
      cabinet.mid$,
      cabinet.treble$,
      cabinet.makeUpGain$,
      cabinet.active$
    ].map(trackCompletion);

    cabinet.dispose();

    expect(convolver.buffer).toBeNull();
    expect(convolver.connections).toEqual([]);
    expect(makeUpGain.connections).toEqual([]);
    completions.forEach(complete => {
      expect(complete).toHaveBeenCalled();
    });
  });
});
