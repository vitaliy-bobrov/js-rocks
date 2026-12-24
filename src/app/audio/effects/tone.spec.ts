import type { AudioContext } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import { MixedTone, StandardTone } from './tone';

interface FilterState {
  type: string;
  Q: { value: number };
  frequency: { value: number };
  connections: unknown[];
}

function createStandardTone(range?: [number, number]) {
  const context = new AudioContextMock();
  const tone = new StandardTone(context as unknown as AudioContext, range);
  const filter = (
    tone as unknown as {
      filter: FilterState;
    }
  ).filter;
  return { context, tone, filter };
}

interface MixedToneState {
  splitter: { connections: unknown[] };
  lowpassFilter: { feedforward: number[]; feedback: number[] };
  highpassFilter: {
    connections: unknown[];
    feedforward: number[];
    feedback: number[];
  };
  toneHighGain: { gain: { value: number }; connections: unknown[] };
  toneLowGain: { gain: { value: number } };
  merger: { connections: unknown[] };
}

function createMixedTone(range?: [number, number]) {
  const context = new AudioContextMock();
  const tone = new MixedTone(context as unknown as AudioContext, range);
  const state = tone as unknown as MixedToneState;
  return { context, tone, state };
}

describe('StandardTone', () => {
  it('creates a lowpass biquad filter with a default range', () => {
    const { tone, filter } = createStandardTone();

    expect(tone.nodes).toEqual([filter]);
    expect(filter.type).toBe('lowpass');
    expect(filter.Q.value).toBeCloseTo(Math.SQRT1_2, 7);
    expect(filter.frequency.value).toBe(350);
  });

  it('maps tone value to filter frequency using an exponential scale', () => {
    const { tone, filter } = createStandardTone();

    tone.tone = 0.5;
    const middle = filter.frequency.value;
    tone.tone = 1;

    expect(middle).toBeCloseTo(2762.5, 6);
    expect(filter.frequency.value).toBeCloseTo(10000, 6);
  });

  it('uses a custom frequency range', () => {
    const { tone, filter } = createStandardTone([100, 500]);

    tone.tone = 0.5;

    expect(filter.frequency.value).toBeCloseTo(200, 6);
  });

  it('disconnects and releases the filter on disposal', () => {
    const { tone, filter } = createStandardTone();
    (tone.nodes[0] as unknown as { connect: (node: unknown) => void }).connect(
      'target'
    );

    tone.dispose();

    expect(filter.connections).toEqual([]);
    expect((tone as unknown as { filter: unknown }).filter).toBeNull();
  });
});

describe('MixedTone', () => {
  it('exposes a lowpass chain in its node list', () => {
    const { tone, state } = createMixedTone();

    expect(tone.nodes).toEqual([
      state.splitter,
      state.lowpassFilter,
      state.toneLowGain,
      state.merger
    ]);
  });

  it('creates one pole filters with a default range', () => {
    const { state } = createMixedTone();

    expect(state.lowpassFilter.feedforward[0]).toBeCloseTo(0.07836172, 8);
    expect(state.lowpassFilter.feedforward[1]).toBe(0);
    expect(state.lowpassFilter.feedback[0]).toBe(1);
    expect(state.lowpassFilter.feedback[1]).toBeCloseTo(-0.92163828, 8);
    expect(state.highpassFilter.feedforward).toEqual([1, -1]);
    expect(state.highpassFilter.feedback[0]).toBe(1);
    expect(state.highpassFilter.feedback[1]).toBeCloseTo(-0.85752414, 8);
  });

  it('creates one pole filters with a custom range', () => {
    const { state } = createMixedTone([100, 2000]);

    expect(state.lowpassFilter.feedforward[0]).toBeCloseTo(0.01424759, 8);
    expect(state.highpassFilter.feedback[1]).toBeCloseTo(-0.71504829, 8);
  });

  it('connects the highpass chain internally', () => {
    const { state } = createMixedTone();

    expect(state.splitter.connections).toEqual([state.highpassFilter]);
    expect(state.highpassFilter.connections).toEqual([state.toneHighGain]);
    expect(state.toneHighGain.connections).toEqual([state.merger]);
  });

  it('updates high and low gain values from tone', () => {
    const { tone, state } = createMixedTone();

    tone.tone = 0.3;

    expect(state.toneHighGain.gain.value).toBe(0.3);
    expect(state.toneLowGain.gain.value).toBeCloseTo(0.7, 10);
  });

  it('disconnects internal nodes and nulls references on disposal', () => {
    const { tone, state } = createMixedTone();
    const internals = tone as unknown as Record<string, unknown>;
    const highpass = state.highpassFilter;
    const highGain = state.toneHighGain;

    tone.dispose();

    expect(highpass.connections).toEqual([]);
    expect(highGain.connections).toEqual([]);
    expect(internals.splitter).toBeNull();
    expect(internals.lowpassFilter).toBeNull();
    expect(internals.toneLowGain).toBeNull();
    expect(internals.highpassFilter).toBeNull();
    expect(internals.toneHighGain).toBeNull();
    expect(internals.merger).toBeNull();
  });
});
