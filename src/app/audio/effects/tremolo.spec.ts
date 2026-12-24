import type { Observable } from 'rxjs';
import type { AudioContext } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import type { TremoloSettings } from './tremolo';
import { Tremolo } from './tremolo';

interface TremoloInternals {
  lfo: {
    osc: {
      type: string;
      frequency: { value: number };
      periodicWave: {
        real: Float32Array;
        imag: Float32Array;
      } | null;
      started: boolean;
      stopped: boolean;
      connections: unknown[];
    };
    depthNode: { gain: { value: number } };
    output: { connections: unknown[] };
  };
  gainNode: { gain: { value: number }; connections: unknown[] };
  levelNode: { gain: { value: number }; connections: unknown[] };
}

const baseDefaults: TremoloSettings = {
  level: 0.5,
  rate: 4.2,
  depth: 50,
  active: false,
  wave: 0.5,
  type: 'sine'
};

function createTremolo(settings: TremoloSettings = baseDefaults) {
  const context = new AudioContextMock();
  const tremolo = new Tremolo(context as unknown as AudioContext, 'tremolo', {
    ...settings
  });
  return {
    context,
    tremolo,
    internals: tremolo as unknown as TremoloInternals
  };
}

function trackCompletion(observable: Observable<unknown>) {
  const complete = jest.fn();
  observable.subscribe({ complete });
  return complete;
}

describe('Tremolo', () => {
  it('creates the gain chain and applies default settings', () => {
    const { tremolo, internals } = createTremolo();

    expect(internals.gainNode.connections).toEqual([internals.levelNode]);
    expect(internals.lfo.output.connections).toEqual([internals.gainNode.gain]);
    expect(internals.lfo.osc.type).toBe('sine');
    expect(internals.lfo.osc.frequency.value).toBe(4.2);
    expect(internals.lfo.osc.started).toBe(true);
    expect(internals.lfo.osc.periodicWave).toBeNull();
    expect(internals.lfo.depthNode.gain.value).toBe(0.5);
    expect(internals.gainNode.gain.value).toBe(0);
    expect(internals.levelNode.gain.value).toBe(1);
    expect(tremolo.takeSnapshot()).toEqual({
      model: 'tremolo',
      params: {
        active: false,
        level: 0.5,
        rate: 4.2,
        depth: 50,
        wave: 0.5
      }
    });
  });

  it('uses default lfo options when wave and type are omitted', () => {
    const { tremolo, internals } = createTremolo({
      level: 0.5,
      rate: 3,
      depth: 50,
      active: false
    } as TremoloSettings);

    expect(internals.lfo.osc.type).toBe('sine');
    expect(internals.lfo.osc.periodicWave).toBeNull();
    expect(tremolo.takeSnapshot().params.wave).toBe(0);
    expect(tremolo.takeSnapshot().params.rate).toBe(3);
  });

  it('clamps level and maps it to twice the output gain', () => {
    const { tremolo, internals } = createTremolo();

    tremolo.level = 0.25;
    const middle = {
      level: tremolo.takeSnapshot().params.level,
      gain: internals.levelNode.gain.value
    };
    tremolo.level = 2;
    const high = {
      level: tremolo.takeSnapshot().params.level,
      gain: internals.levelNode.gain.value
    };
    tremolo.level = -1;
    const low = {
      level: tremolo.takeSnapshot().params.level,
      gain: internals.levelNode.gain.value
    };

    expect(middle).toEqual({ level: 0.25, gain: 0.5 });
    expect(high).toEqual({ level: 1, gain: 2 });
    expect(low).toEqual({ level: 0, gain: 0 });
  });

  it('clamps rate and updates the lfo oscillator', () => {
    const { tremolo, internals } = createTremolo();

    tremolo.rate = 5;
    const middle = {
      rate: tremolo.takeSnapshot().params.rate,
      frequency: internals.lfo.osc.frequency.value
    };
    tremolo.rate = 20;
    const high = {
      rate: tremolo.takeSnapshot().params.rate,
      frequency: internals.lfo.osc.frequency.value
    };
    tremolo.rate = -1;
    const low = tremolo.takeSnapshot().params.rate;

    expect(middle).toEqual({ rate: 5, frequency: 5 });
    expect(high).toEqual({ rate: 10, frequency: 10 });
    expect(low).toBe(0);
  });

  it('clamps depth and updates lfo depth', () => {
    const { tremolo, internals } = createTremolo();

    tremolo.depth = 25;
    const middle = {
      depth: tremolo.takeSnapshot().params.depth,
      gain: internals.lfo.depthNode.gain.value
    };
    tremolo.depth = 150;
    const high = {
      depth: tremolo.takeSnapshot().params.depth,
      gain: internals.lfo.depthNode.gain.value
    };
    tremolo.depth = -5;
    const low = tremolo.takeSnapshot().params.depth;

    expect(middle).toEqual({ depth: 25, gain: 0.25 });
    expect(high).toEqual({ depth: 100, gain: 1 });
    expect(low).toBe(0);
  });

  it('clamps wave and maps it to the trapezoid shape', () => {
    const { tremolo, internals } = createTremolo({
      ...baseDefaults,
      type: 'trapezoid'
    });
    const wave = jest.fn();
    tremolo.wave$.subscribe(wave);

    expect(internals.lfo.osc.periodicWave.real[1]).toBeCloseTo(0.83253908, 5);

    tremolo.wave = 0;
    const zero = {
      wave: tremolo.takeSnapshot().params.wave,
      value: internals.lfo.osc.periodicWave.real[1]
    };
    tremolo.wave = 1;
    const max = {
      wave: tremolo.takeSnapshot().params.wave,
      value: internals.lfo.osc.periodicWave.real[1]
    };
    tremolo.wave = 2;
    const high = tremolo.takeSnapshot().params.wave;
    tremolo.wave = -1;
    const low = tremolo.takeSnapshot().params.wave;

    expect(zero.wave).toBe(0);
    expect(zero.value).toBeCloseTo(0.81056947, 5);
    expect(max.wave).toBe(1);
    expect(max.value).toBeCloseTo(0.09979455, 5);
    expect(high).toBe(1);
    expect(low).toBe(0);
    expect(wave).toHaveBeenLastCalledWith(0);
  });

  it('toggles bypass and reports it in snapshots', () => {
    const { tremolo } = createTremolo();

    tremolo.active = true;
    const active = tremolo.takeSnapshot().params.active;
    tremolo.active = false;
    const bypassed = tremolo.takeSnapshot().params.active;

    expect(active).toBe(true);
    expect(bypassed).toBe(false);
  });

  it('disposes lfo, nodes and observable streams', () => {
    const { tremolo, internals } = createTremolo();
    const osc = internals.lfo.osc;
    const output = internals.lfo.output;
    const gainNode = internals.gainNode;
    const completions = [
      tremolo.level$,
      tremolo.rate$,
      tremolo.depth$,
      tremolo.wave$,
      tremolo.active$
    ].map(trackCompletion);

    tremolo.dispose();

    expect(osc.stopped).toBe(true);
    expect(output.connections).toEqual([]);
    expect(gainNode.connections).toEqual([]);
    completions.forEach(complete => {
      expect(complete).toHaveBeenCalled();
    });
  });
});
