import type { Observable } from 'rxjs';
import type { AudioContext } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import type { PhaserSettings } from './phaser';
import { Phaser } from './phaser';

interface FilterState {
  type: string;
  frequency: { value: number };
  Q: { value: number };
  connections: unknown[];
}

interface PhaserInternals {
  splitter: { connections: unknown[] };
  filters: FilterState[];
  lfo: {
    osc: {
      type: string;
      frequency: { value: number };
      started: boolean;
      stopped: boolean;
    };
    minOffset: { offset: { value: number } };
    modOffset: { gain: { value: number } };
    depthNode: { gain: { value: number } };
    output: { connections: unknown[] };
  };
  wet: { gain: { value: number }; connections: unknown[] };
  dry: { gain: { value: number }; connections: unknown[] };
  merger: { connections: unknown[] };
}

const baseDefaults: PhaserSettings = {
  level: 0.5,
  depth: 1,
  rate: 1.9,
  active: false,
  stages: 4,
  minFrequency: 340.8,
  maxFrequency: 1160.2,
  type: 'triangle'
};

function createPhaser(settings: PhaserSettings = baseDefaults) {
  const context = new AudioContextMock();
  const phaser = new Phaser(context as unknown as AudioContext, 'phaser', {
    ...settings
  });
  return {
    context,
    phaser,
    internals: phaser as unknown as PhaserInternals
  };
}

function trackCompletion(observable: Observable<unknown>) {
  const complete = jest.fn();
  observable.subscribe({ complete });
  return complete;
}

describe('Phaser', () => {
  it('creates the configured number of allpass filters', () => {
    const { phaser, internals } = createPhaser();

    expect(internals.filters.length).toBe(4);
    internals.filters.forEach(filter => {
      expect(filter.type).toBe('allpass');
      expect(filter.Q.value).toBeCloseTo(Math.SQRT1_2, 7);
    });
    expect(internals.splitter.connections).toEqual([
      internals.filters[0],
      internals.dry
    ]);
    expect(internals.filters[0].connections).toEqual([internals.filters[1]]);
    expect(internals.filters[3].connections).toEqual([internals.wet]);
    expect(internals.wet.connections).toEqual([internals.merger]);
    expect(internals.dry.connections).toEqual([internals.merger]);
    expect(internals.lfo.output.connections).toEqual(
      internals.filters.map(filter => filter.frequency)
    );
    expect(phaser.takeSnapshot()).toEqual({
      model: 'phaser',
      params: {
        active: false,
        level: 0.5,
        rate: 1.9,
        depth: 1
      }
    });
  });

  it('configures the lfo type and frequency range', () => {
    const { internals } = createPhaser();

    expect(internals.lfo.osc.type).toBe('triangle');
    expect(internals.lfo.osc.frequency.value).toBe(1.9);
    expect(internals.lfo.minOffset.offset.value).toBe(340.8);
    expect(internals.lfo.modOffset.gain.value).toBeCloseTo(819.4, 8);
    expect(internals.lfo.depthNode.gain.value).toBe(1);
    expect(internals.lfo.osc.started).toBe(true);
  });

  it('uses lfo defaults when optional settings are omitted', () => {
    const { internals } = createPhaser({
      level: 0.5,
      depth: 1,
      rate: 1.9,
      active: false
    });

    expect(internals.filters).toEqual([]);
    expect(internals.splitter.connections).toEqual([
      internals.wet,
      internals.dry
    ]);
    expect(internals.lfo.osc.type).toBe('sine');
    expect(internals.lfo.minOffset.offset.value).toBe(0);
    expect(internals.lfo.modOffset.gain.value).toBe(1);
    expect(internals.lfo.osc.started).toBe(false);
  });

  it('mixes dry and wet levels and clamps the reported level', () => {
    const { phaser, internals } = createPhaser();

    phaser.level = 0.25;
    const mixed = phaser.takeSnapshot().params.level;
    const dry = internals.dry.gain.value;
    const wet = internals.wet.gain.value;
    phaser.level = 2;
    const high = phaser.takeSnapshot().params.level;
    phaser.level = -1;
    const low = phaser.takeSnapshot().params.level;

    expect(mixed).toBe(0.25);
    expect(dry).toBeCloseTo(0.75, 10);
    expect(wet).toBe(0.25);
    expect(high).toBe(1);
    expect(low).toBe(0);
  });

  it('clamps rate and updates the lfo oscillator', () => {
    const { phaser, internals } = createPhaser();

    phaser.rate = 5;
    const middle = {
      rate: phaser.takeSnapshot().params.rate,
      frequency: internals.lfo.osc.frequency.value
    };
    phaser.rate = 30;
    const high = {
      rate: phaser.takeSnapshot().params.rate,
      frequency: internals.lfo.osc.frequency.value
    };
    phaser.rate = -1;
    const low = phaser.takeSnapshot().params.rate;

    expect(middle).toEqual({ rate: 5, frequency: 5 });
    expect(high).toEqual({ rate: 20, frequency: 20 });
    expect(low).toBe(0);
  });

  it('clamps depth and updates lfo modulation depth', () => {
    const { phaser, internals } = createPhaser();

    phaser.depth = 0.25;
    const middle = {
      depth: phaser.takeSnapshot().params.depth,
      gain: internals.lfo.depthNode.gain.value
    };
    phaser.depth = 2;
    const high = {
      depth: phaser.takeSnapshot().params.depth,
      gain: internals.lfo.depthNode.gain.value
    };
    phaser.depth = -1;
    const low = phaser.takeSnapshot().params.depth;

    expect(middle).toEqual({ depth: 0.25, gain: 0.25 });
    expect(high).toEqual({ depth: 1, gain: 1 });
    expect(low).toBe(0);
  });

  it('toggles bypass and reports it in snapshots', () => {
    const { phaser } = createPhaser();

    phaser.active = true;
    const active = phaser.takeSnapshot().params.active;
    phaser.active = false;
    const bypassed = phaser.takeSnapshot().params.active;

    expect(active).toBe(true);
    expect(bypassed).toBe(false);
  });

  it('disposes lfo, nodes and observable streams', () => {
    const { phaser, internals } = createPhaser();
    const firstFilter = internals.filters[0];
    const dry = internals.dry;
    const output = internals.lfo.output;
    const osc = internals.lfo.osc;
    const completions = [
      phaser.level$,
      phaser.rate$,
      phaser.depth$,
      phaser.active$
    ].map(trackCompletion);

    phaser.dispose();

    expect(osc.stopped).toBe(true);
    expect(output.connections).toEqual([]);
    expect(dry.connections).toEqual([]);
    expect(firstFilter.connections).toEqual([]);
    completions.forEach(complete => {
      expect(complete).toHaveBeenCalled();
    });
  });
});
