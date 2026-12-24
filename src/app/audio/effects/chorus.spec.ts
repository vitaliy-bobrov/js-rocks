import type { Observable } from 'rxjs';
import type { AudioContext } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import type { ChorusSettings } from './chorus';
import { Chorus } from './chorus';

interface ChorusInternals {
  splitter: { connections: unknown[] };
  eqNode: {
    nodes: unknown[];
    filter: {
      frequency: { value: number };
      connections: unknown[];
    } | null;
  };
  lfo: {
    osc: {
      frequency: { value: number };
      stopped: boolean;
      connections: unknown[];
    };
    divider: { gain: { value: number }; connections: unknown[] };
    depthNode: { gain: { value: number } };
    output: { connections: unknown[] };
  };
  delayNode: {
    delayTime: { value: number };
    connections: unknown[];
  };
  feedbackNode: {
    gain: { value: number };
    connections: unknown[];
  };
  wet: { gain: { value: number }; connections: unknown[] };
  dry: { gain: { value: number }; connections: unknown[] };
  merger: { connections: unknown[] };
  feedbackSub$: Observable<number>;
  delaySub$: Observable<number>;
}

const baseDefaults: ChorusSettings = {
  level: 0.5,
  eq: 0.5,
  rate: 4,
  depth: 60,
  feedback: 0.4,
  delay: 0.0045,
  active: false,
  type: 'sine'
};

function createChorus(overrides: Partial<ChorusSettings> = {}) {
  const context = new AudioContextMock();
  const chorus = new Chorus(context as unknown as AudioContext, 'chorus', {
    ...baseDefaults,
    ...overrides
  });
  return {
    context,
    chorus,
    internals: chorus as unknown as ChorusInternals
  };
}

function trackCompletion(observable: Observable<unknown>) {
  const complete = jest.fn();
  observable.subscribe({ complete });
  return complete;
}

describe('Chorus', () => {
  it('creates the wet, dry and feedback signal chains', () => {
    const { chorus, internals } = createChorus();
    const filter = internals.eqNode.filter;

    expect(internals.splitter.connections).toEqual([filter, internals.dry]);
    expect(filter.connections).toEqual([internals.delayNode]);
    expect(internals.delayNode.connections).toEqual([
      internals.wet,
      internals.feedbackNode
    ]);
    expect(internals.feedbackNode.connections).toEqual([internals.delayNode]);
    expect(internals.wet.connections).toEqual([internals.merger]);
    expect(internals.dry.connections).toEqual([internals.merger]);
    expect(internals.lfo.osc.connections).toEqual([internals.lfo.divider]);
    expect(internals.lfo.divider.connections).toEqual([
      internals.lfo.depthNode
    ]);
    expect(internals.lfo.output.connections).toEqual([
      internals.delayNode.delayTime
    ]);
    expect(internals.lfo.osc.stopped).toBe(false);
    expect(chorus.takeSnapshot().model).toBe('chorus');
  });

  it('applies the default settings on creation', () => {
    const { chorus } = createChorus();

    const snapshot = chorus.takeSnapshot();

    expect(snapshot.params).toMatchObject({
      active: false,
      level: 0.5,
      eq: 0.5,
      rate: 4,
      depth: 60,
      feedback: 0.4
    });
    expect(snapshot.params.delay).toBeCloseTo(0.0004041662, 12);
  });

  it('mixes dry and wet levels and clamps the reported level', () => {
    const { chorus, internals } = createChorus();

    chorus.level = 0.25;
    const mixed = chorus.takeSnapshot().params.level;
    const dry = internals.dry.gain.value;
    const wet = internals.wet.gain.value;
    chorus.level = 2;
    const high = chorus.takeSnapshot().params.level;
    chorus.level = -1;
    const low = chorus.takeSnapshot().params.level;

    expect(mixed).toBe(0.25);
    expect(dry).toBeCloseTo(0.75, 10);
    expect(wet).toBe(0.25);
    expect(high).toBe(1);
    expect(low).toBe(0);
  });

  it('clamps eq and updates the standard tone filter', () => {
    const { chorus, internals } = createChorus();
    const filter = internals.eqNode.filter;

    chorus.eq = 0.25;
    const quarter = {
      value: filter.frequency.value,
      eq: chorus.takeSnapshot().params.eq
    };
    chorus.eq = 2;
    const high = {
      value: filter.frequency.value,
      eq: chorus.takeSnapshot().params.eq
    };

    expect(quarter.value).toBeCloseTo(953.125, 6);
    expect(quarter.eq).toBe(0.25);
    expect(high.value).toBeCloseTo(10000, 6);
    expect(high.eq).toBe(1);
  });

  it('clamps rate and updates the lfo oscillator', () => {
    const { chorus, internals } = createChorus();

    chorus.rate = 8;
    const eight = {
      rate: chorus.takeSnapshot().params.rate,
      frequency: internals.lfo.osc.frequency.value
    };
    chorus.rate = 50;
    const high = {
      rate: chorus.takeSnapshot().params.rate,
      frequency: internals.lfo.osc.frequency.value
    };
    chorus.rate = -1;
    const low = {
      rate: chorus.takeSnapshot().params.rate,
      frequency: internals.lfo.osc.frequency.value
    };

    expect(eight).toEqual({ rate: 8, frequency: 8 });
    expect(high).toEqual({ rate: 20, frequency: 20 });
    expect(low).toEqual({ rate: 0, frequency: 0 });
  });

  it('clamps depth and scales lfo modulation by the delay time', () => {
    const { chorus, internals } = createChorus();
    const delay = chorus.takeSnapshot().params.delay;

    chorus.depth = 25;
    const quarter = {
      depth: chorus.takeSnapshot().params.depth,
      gain: internals.lfo.depthNode.gain.value
    };
    chorus.depth = 150;
    const high = {
      depth: chorus.takeSnapshot().params.depth,
      gain: internals.lfo.depthNode.gain.value
    };
    chorus.depth = -5;
    const low = chorus.takeSnapshot().params.depth;

    expect(quarter.depth).toBe(25);
    expect(quarter.gain).toBeCloseTo(delay * 0.25, 12);
    expect(high.depth).toBe(100);
    expect(high.gain).toBeCloseTo(delay, 12);
    expect(low).toBe(0);
  });

  it('clamps feedback and updates the feedback gain', () => {
    const { chorus, internals } = createChorus();

    chorus.feedback = 0.75;
    const middle = chorus.takeSnapshot().params.feedback;
    chorus.feedback = 2;
    const high = chorus.takeSnapshot().params.feedback;
    chorus.feedback = -1;
    const low = chorus.takeSnapshot().params.feedback;

    expect(middle).toBe(0.75);
    expect(high).toBe(0.99);
    expect(low).toBe(0);
    expect(internals.feedbackNode.gain.value).toBe(0);
  });

  it('maps clamped delay to seconds and recalculates depth', () => {
    const { chorus, internals } = createChorus();

    chorus.delay = 0.5;
    const middle = {
      delay: chorus.takeSnapshot().params.delay,
      time: internals.delayNode.delayTime.value,
      gain: internals.lfo.depthNode.gain.value
    };
    chorus.delay = 5;
    const high = chorus.takeSnapshot().params.delay;
    chorus.delay = -1;
    const low = chorus.takeSnapshot().params.delay;

    expect(middle.delay).toBeCloseTo(0.001264911064067352, 12);
    expect(middle.time).toBeCloseTo(0.001264911064067352, 12);
    expect(middle.gain).toBeCloseTo(0.0007589466384404112, 12);
    expect(high).toBeCloseTo(0.004, 12);
    expect(low).toBeCloseTo(0.0004, 12);
  });

  it('toggles bypass and reports it in snapshots', () => {
    const { chorus } = createChorus();

    chorus.active = true;
    const active = chorus.takeSnapshot().params.active;
    chorus.active = false;
    const bypassed = chorus.takeSnapshot().params.active;

    expect(active).toBe(true);
    expect(bypassed).toBe(false);
  });

  it('disposes audio nodes and observable streams', () => {
    const { chorus, internals } = createChorus();
    const filter = internals.eqNode.filter;
    const feedbackNode = internals.feedbackNode;
    const dry = internals.dry;
    const osc = internals.lfo.osc;
    const completions = [
      chorus.level$,
      chorus.eq$,
      chorus.rate$,
      chorus.depth$,
      internals.feedbackSub$,
      internals.delaySub$,
      chorus.active$
    ].map(trackCompletion);

    chorus.dispose();

    expect(filter.connections).toEqual([]);
    expect(feedbackNode.connections).toEqual([]);
    expect(dry.connections).toEqual([]);
    expect(osc.stopped).toBe(true);
    completions.forEach(complete => {
      expect(complete).toHaveBeenCalled();
    });
  });
});
