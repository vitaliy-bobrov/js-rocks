import type { Observable } from 'rxjs';
import { of } from 'rxjs';
import type { AudioBuffer, AudioContext } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import type { ReverbSettings } from './reverb';
import { Reverb } from './reverb';

interface FilterState {
  frequency: { value: number };
  connections: unknown[];
}

interface ReverbInternals {
  splitter: { connections: unknown[] } | null;
  timeNode: { delayTime: { value: number }; connections: unknown[] } | null;
  toneNode: { nodes: unknown[]; filter: FilterState | null } | null;
  convolver: {
    buffer: AudioBuffer | null;
    connections: unknown[];
  } | null;
  makeUpGain: {
    gain: { value: number };
    connections: unknown[];
  } | null;
  wet: { gain: { value: number }; connections: unknown[] } | null;
  dry: { gain: { value: number }; connections: unknown[] } | null;
  merger: { connections: unknown[] } | null;
}

const baseDefaults: ReverbSettings = {
  level: 0.6,
  tone: 0.75,
  time: 5,
  active: false,
  type: 'Hall'
};

function createReverb(
  options: {
    buffer$?: Observable<AudioBuffer>;
    makeUpGain?: number;
    overrides?: Partial<ReverbSettings>;
  } = {}
) {
  const context = new AudioContextMock();
  const buffer = { duration: 1 } as unknown as AudioBuffer;
  const buffer$ = options.buffer$ ?? of(buffer);
  const makeUpGain = options.makeUpGain ?? 3;
  const reverb = new Reverb(
    context as unknown as AudioContext,
    'reverb',
    buffer$,
    makeUpGain,
    { ...baseDefaults, ...options.overrides }
  );
  return {
    context,
    reverb,
    buffer,
    internals: reverb as unknown as ReverbInternals
  };
}

function trackCompletion(observable: Observable<unknown>) {
  const complete = jest.fn();
  observable.subscribe({ complete });
  return complete;
}

describe('Reverb', () => {
  it('builds the wet and dry chains and loads the convolver buffer', () => {
    const { reverb, buffer, internals } = createReverb();

    expect(internals.convolver.buffer).toBe(buffer);
    expect(internals.convolver.connections).toHaveLength(1);
    expect(internals.makeUpGain.gain.value).toBe(3);
    expect(internals.wet.gain.value).toBe(0.6);
    expect(internals.dry.gain.value).toBe(0.4);
    expect(internals.timeNode.delayTime.value).toBe(0.005);
    expect(internals.toneNode.filter.frequency.value).toBeCloseTo(5778.125, 6);
    expect(internals.splitter.connections).toEqual([
      internals.timeNode,
      internals.dry
    ]);
    expect(internals.timeNode.connections).toEqual([
      internals.toneNode.nodes[0]
    ]);
    expect(internals.toneNode.nodes[0]).toBe(internals.toneNode.filter);
    expect(internals.toneNode.filter.connections).toEqual([
      internals.convolver
    ]);
    expect(internals.wet.connections).toEqual([internals.merger]);
    expect(internals.dry.connections).toEqual([internals.merger]);
    expect(reverb.type).toBe('Hall');
    expect(reverb.takeSnapshot()).toEqual({
      model: 'reverb',
      params: {
        active: false,
        tone: 0.75,
        time: 5,
        level: 0.6,
        type: 'Hall'
      }
    });
  });

  it('updates convolver buffer, make up gain and type', () => {
    const newBuffer = { duration: 3 } as unknown as AudioBuffer;
    const { reverb, internals } = createReverb();

    reverb.updateConvolver(of(newBuffer), 7, 'Plate');

    expect(reverb.type).toBe('Plate');
    expect(reverb.takeSnapshot().params.type).toBe('Plate');
    expect(internals.makeUpGain.gain.value).toBe(7);
    expect(internals.convolver.buffer).toBe(newBuffer);
    expect(internals.convolver.connections).toHaveLength(1);
  });

  it('clamps time and converts it to seconds', () => {
    const { reverb, internals } = createReverb();
    const time = jest.fn();
    reverb.time$.subscribe(time);

    reverb.time = 2;
    const middle = {
      time: reverb.takeSnapshot().params.time,
      seconds: internals.timeNode.delayTime.value
    };
    reverb.time = 20;
    const high = {
      time: reverb.takeSnapshot().params.time,
      seconds: internals.timeNode.delayTime.value
    };
    reverb.time = -1;
    const low = {
      time: reverb.takeSnapshot().params.time,
      seconds: internals.timeNode.delayTime.value
    };

    expect(time).toHaveBeenNthCalledWith(2, 2);
    expect(middle).toEqual({ time: 2, seconds: 0.002 });
    expect(high).toEqual({ time: 15, seconds: 0.015 });
    expect(low).toEqual({ time: 0, seconds: 0 });
  });

  it('clamps tone and updates the tone filter', () => {
    const { reverb, internals } = createReverb();
    const filter = internals.toneNode.filter;

    reverb.tone = 0.25;
    const quarter = {
      tone: reverb.takeSnapshot().params.tone,
      frequency: filter.frequency.value
    };
    reverb.tone = 2;
    const high = {
      tone: reverb.takeSnapshot().params.tone,
      frequency: filter.frequency.value
    };

    expect(quarter.tone).toBe(0.25);
    expect(quarter.frequency).toBeCloseTo(953.125, 6);
    expect(high.tone).toBe(1);
    expect(high.frequency).toBeCloseTo(10000, 6);
  });

  it('mixes dry and wet levels and clamps the reported level', () => {
    const { reverb, internals } = createReverb();

    reverb.level = 0.25;
    const mixed = reverb.takeSnapshot().params.level;
    const dry = internals.dry.gain.value;
    const wet = internals.wet.gain.value;
    reverb.level = 2;
    const high = reverb.takeSnapshot().params.level;
    reverb.level = -1;
    const low = reverb.takeSnapshot().params.level;

    expect(mixed).toBe(0.25);
    expect(dry).toBeCloseTo(0.75, 10);
    expect(wet).toBe(0.25);
    expect(high).toBe(1);
    expect(low).toBe(0);
  });

  it('toggles bypass and reports it in snapshots', () => {
    const { reverb } = createReverb();

    reverb.active = true;
    const active = reverb.takeSnapshot().params.active;
    reverb.active = false;
    const bypassed = reverb.takeSnapshot().params.active;

    expect(active).toBe(true);
    expect(bypassed).toBe(false);
  });

  it('disposes nodes, clears references and completes streams', () => {
    const { reverb, internals } = createReverb();
    const convolver = internals.convolver;
    const dry = internals.dry;
    const filter = internals.toneNode.filter;
    const completions = [
      reverb.time$,
      reverb.tone$,
      reverb.level$,
      reverb.active$
    ].map(trackCompletion);

    reverb.dispose();

    expect(convolver.buffer).toBeNull();
    expect(dry.connections).toEqual([]);
    expect(filter.connections).toEqual([]);
    expect(internals.splitter).toBeNull();
    expect(internals.timeNode).toBeNull();
    expect(internals.toneNode).toBeNull();
    expect(internals.convolver).toBeNull();
    expect(internals.wet).toBeNull();
    expect(internals.dry).toBeNull();
    expect(internals.merger).toBeNull();
    expect(internals.makeUpGain).toBeNull();
    completions.forEach(complete => {
      expect(complete).toHaveBeenCalled();
    });
  });
});
