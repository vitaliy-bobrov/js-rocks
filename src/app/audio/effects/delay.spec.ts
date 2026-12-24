import type { Observable } from 'rxjs';
import type { AudioContext } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import type { DelaySettings } from './delay';
import { Delay } from './delay';

interface DelayInternals {
  splitNode: { connections: unknown[] };
  preDelayLP: {
    type: string;
    frequency: { value: number };
    Q: { value: number };
    connections: unknown[];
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
  mergeNode: { connections: unknown[] };
}

const baseDefaults: DelaySettings = {
  level: 0.5,
  time: 160,
  feedback: 45,
  active: false,
  feedbackCutoff: 2200
};

function createDelay(overrides: Partial<DelaySettings> = {}) {
  const context = new AudioContextMock();
  const delay = new Delay(context as unknown as AudioContext, 'delay', {
    ...baseDefaults,
    ...overrides
  });
  return {
    context,
    delay,
    internals: delay as unknown as DelayInternals
  };
}

function trackCompletion(observable: Observable<unknown>) {
  const complete = jest.fn();
  observable.subscribe({ complete });
  return complete;
}

describe('Delay', () => {
  it('creates the processor, feedback and dry chains', () => {
    const { internals } = createDelay();

    expect(internals.splitNode.connections).toEqual([
      internals.preDelayLP,
      internals.dry
    ]);
    expect(internals.preDelayLP.type).toBe('lowpass');
    expect(internals.preDelayLP.frequency.value).toBe(2200);
    expect(internals.preDelayLP.Q.value).toBeCloseTo(Math.SQRT2, 7);
    expect(internals.preDelayLP.connections).toEqual([internals.delayNode]);
    expect(internals.delayNode.connections).toEqual([
      internals.wet,
      internals.feedbackNode
    ]);
    expect(internals.feedbackNode.connections).toEqual([internals.delayNode]);
    expect(internals.wet.connections).toEqual([internals.mergeNode]);
    expect(internals.dry.connections).toEqual([internals.mergeNode]);
    expect(internals.delayNode.delayTime.value).toBe(0.16);
    expect(internals.feedbackNode.gain.value).toBe(0.45);
    expect(internals.wet.gain.value).toBe(0.5);
    expect(internals.dry.gain.value).toBe(0.5);
  });

  it('falls back to a 10 kHz feedback cutoff', () => {
    const { internals } = createDelay({ feedbackCutoff: undefined });

    expect(internals.preDelayLP.frequency.value).toBe(10000);
  });

  it('mixes dry and wet levels and clamps the reported level', () => {
    const { delay, internals } = createDelay();

    delay.level = 0.25;
    const mixed = delay.takeSnapshot().params.level;
    const dry = internals.dry.gain.value;
    const wet = internals.wet.gain.value;
    delay.level = 2;
    const high = delay.takeSnapshot().params.level;
    delay.level = -1;
    const low = delay.takeSnapshot().params.level;

    expect(mixed).toBe(0.25);
    expect(dry).toBeCloseTo(0.75, 10);
    expect(wet).toBe(0.25);
    expect(high).toBe(1);
    expect(low).toBe(0);
  });

  it('clamps time in milliseconds and converts it to seconds', () => {
    const { delay, internals } = createDelay();
    const time = jest.fn();
    delay.time$.subscribe(time);

    delay.time = 250;
    const middle = {
      time: delay.takeSnapshot().params.time,
      seconds: internals.delayNode.delayTime.value
    };
    delay.time = 5000;
    const high = {
      time: delay.takeSnapshot().params.time,
      seconds: internals.delayNode.delayTime.value
    };
    delay.time = -10;
    const low = {
      time: delay.takeSnapshot().params.time,
      seconds: internals.delayNode.delayTime.value
    };

    expect(time).toHaveBeenNthCalledWith(2, 250);
    expect(middle).toEqual({ time: 250, seconds: 0.25 });
    expect(high).toEqual({ time: 1000, seconds: 1 });
    expect(low).toEqual({ time: 0, seconds: 0 });
  });

  it('clamps feedback percentage and updates the feedback gain', () => {
    const { delay, internals } = createDelay();
    const feedback = jest.fn();
    delay.feedback$.subscribe(feedback);

    delay.feedback = 25;
    const middle = {
      feedback: delay.takeSnapshot().params.feedback,
      gain: internals.feedbackNode.gain.value
    };
    delay.feedback = 200;
    const high = delay.takeSnapshot().params.feedback;
    delay.feedback = -5;
    const low = delay.takeSnapshot().params.feedback;

    expect(feedback).toHaveBeenNthCalledWith(2, 25);
    expect(middle).toEqual({ feedback: 25, gain: 0.25 });
    expect(high).toBe(99);
    expect(low).toBe(0);
    expect(internals.feedbackNode.gain.value).toBe(0);
  });

  it('toggles bypass and reports it in snapshots', () => {
    const { delay } = createDelay();

    delay.active = true;
    const active = delay.takeSnapshot().params.active;
    delay.active = false;
    const bypassed = delay.takeSnapshot().params.active;

    expect(active).toBe(true);
    expect(bypassed).toBe(false);
  });

  it('disposes nodes and observable streams', () => {
    const { delay, internals } = createDelay();
    const splitNode = internals.splitNode;
    const feedbackNode = internals.feedbackNode;
    const dry = internals.dry;
    const completions = [
      delay.level$,
      delay.time$,
      delay.feedback$,
      delay.active$
    ].map(trackCompletion);

    delay.dispose();

    expect(splitNode.connections).toEqual([]);
    expect(feedbackNode.connections).toEqual([]);
    expect(dry.connections).toEqual([]);
    completions.forEach(complete => {
      expect(complete).toHaveBeenCalled();
    });
  });
});
