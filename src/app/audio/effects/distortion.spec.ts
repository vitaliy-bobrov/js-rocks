import type { Observable } from 'rxjs';
import type { AudioContext } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import type { DistortionSettings, DistortionTuningOptions } from './distortion';
import { Distortion } from './distortion';

interface DistortionInternals {
  preFilter: {
    type: string;
    frequency: { value: number };
    Q: { value: number };
    connections: unknown[];
  };
  waveSharper: {
    curve: Float32Array | null;
    oversample: string;
    connections: unknown[];
  };
  postFilter: {
    type: string;
    frequency: { value: number };
    Q: { value: number };
    connections: unknown[];
  };
  toneNode: {
    nodes: unknown[];
    filter?: {
      frequency: { value: number };
      connections: unknown[];
    };
    toneHighGain?: { gain: { value: number } };
    toneLowGain?: { gain: { value: number } };
  };
  levelNode: {
    gain: { value: number };
    connections: unknown[];
  };
}

const baseDefaults: DistortionSettings = {
  level: 0.5,
  distortion: 0.5,
  tone: 0.5,
  active: false
};

function createDistortion(
  tunings: DistortionTuningOptions = { curveType: 'blues' },
  overrides: Partial<DistortionSettings> = {}
) {
  const context = new AudioContextMock();
  const distortion = new Distortion(
    context as unknown as AudioContext,
    'distortion',
    { ...baseDefaults, ...overrides },
    tunings
  );
  return {
    context,
    distortion,
    internals: distortion as unknown as DistortionInternals
  };
}

function trackCompletion(observable: Observable<unknown>) {
  const complete = jest.fn();
  observable.subscribe({ complete });
  return complete;
}

describe('Distortion', () => {
  it('creates the default standard tone chain and applies defaults', () => {
    const { distortion, internals } = createDistortion();

    expect(internals.preFilter.type).toBe('bandpass');
    expect(internals.waveSharper.oversample).toBe('4x');
    expect(internals.preFilter.frequency.value).toBeCloseTo(1870.828693, 6);
    expect(internals.preFilter.Q.value).toBeCloseTo(0.19386826, 7);
    expect(internals.postFilter.type).toBe('lowpass');
    expect(internals.postFilter.frequency.value).toBe(10000);
    expect(internals.postFilter.Q.value).toBeCloseTo(Math.SQRT1_2, 7);
    expect(internals.toneNode.nodes.length).toBe(1);
    expect(internals.preFilter.connections).toEqual([internals.waveSharper]);
    expect(internals.waveSharper.connections).toEqual([internals.postFilter]);
    expect(internals.postFilter.connections).toEqual(internals.toneNode.nodes);
    expect(internals.waveSharper.curve.length).toBe(44100);
    expect(internals.waveSharper.curve[11025]).toBe(-1);
    expect(internals.waveSharper.curve[33075]).toBe(1);
    expect(distortion.takeSnapshot()).toEqual({
      model: 'distortion',
      params: {
        active: false,
        distortion: 0.5,
        tone: 0.5,
        level: 0.5
      }
    });
  });

  it('creates a custom mixed tone chain and uses custom tunings', () => {
    const { internals } = createDistortion({
      curveType: 'cubic',
      preFilterRange: [33, 5000],
      toneControlType: 'mixed',
      toneRange: [234, 1063],
      postFilter: 8000
    });

    expect(internals.preFilter.frequency.value).toBeCloseTo(406.20192, 6);
    expect(internals.preFilter.Q.value).toBeCloseTo(0.08178013, 7);
    expect(internals.postFilter.frequency.value).toBe(8000);
    expect(internals.toneNode.nodes.length).toBe(4);
    expect(internals.toneNode.toneHighGain.gain.value).toBe(0.5);
    expect(internals.toneNode.toneLowGain.gain.value).toBe(0.5);
    expect(internals.waveSharper.curve[11025]).toBe(-0.6875);
  });

  it('clamps distortion amount and updates the wave shaper curve', () => {
    const { distortion, internals } = createDistortion({
      curveType: 'cubic'
    });

    distortion.distortion = 0.25;
    const middle = {
      amount: distortion.takeSnapshot().params.distortion,
      curve: internals.waveSharper.curve
    };
    distortion.distortion = 5;
    const high = distortion.takeSnapshot().params.distortion;
    distortion.distortion = -1;
    const low = distortion.takeSnapshot().params.distortion;

    expect(middle.amount).toBe(0.25);
    expect(middle.curve).toBeInstanceOf(Float32Array);
    expect(middle.curve.length).toBe(44100);
    expect(middle.curve[11025]).toBe(-0.6875);
    expect(high).toBe(1);
    expect(low).toBe(0);
  });

  it('clamps standard tone and updates the tone filter', () => {
    const { distortion, internals } = createDistortion();
    const filter = internals.toneNode.filter;

    distortion.tone = 0.25;
    const quarter = {
      tone: distortion.takeSnapshot().params.tone,
      frequency: filter.frequency.value
    };
    distortion.tone = 2;
    const high = {
      tone: distortion.takeSnapshot().params.tone,
      frequency: filter.frequency.value
    };

    expect(quarter.tone).toBe(0.25);
    expect(quarter.frequency).toBeCloseTo(953.125, 6);
    expect(high.tone).toBe(1);
    expect(high.frequency).toBeCloseTo(10000, 6);
  });

  it('clamps mixed tone and updates both tone gains', () => {
    const { distortion, internals } = createDistortion({
      curveType: 'blues',
      toneControlType: 'mixed'
    });

    distortion.tone = 0.25;

    expect(distortion.takeSnapshot().params.tone).toBe(0.25);
    expect(internals.toneNode.toneHighGain.gain.value).toBe(0.25);
    expect(internals.toneNode.toneLowGain.gain.value).toBeCloseTo(0.75, 8);
  });

  it('clamps level and updates the level gain', () => {
    const { distortion, internals } = createDistortion();

    distortion.level = 0.25;
    const middle = distortion.takeSnapshot().params.level;
    distortion.level = 2;
    const high = distortion.takeSnapshot().params.level;
    distortion.level = -1;
    const low = distortion.takeSnapshot().params.level;

    expect(middle).toBe(0.25);
    expect(high).toBe(1);
    expect(low).toBe(0);
    expect(internals.levelNode.gain.value).toBe(0);
  });

  it('toggles bypass and reports it in snapshots', () => {
    const { distortion } = createDistortion();

    distortion.active = true;
    const active = distortion.takeSnapshot().params.active;
    distortion.active = false;
    const bypassed = distortion.takeSnapshot().params.active;

    expect(active).toBe(true);
    expect(bypassed).toBe(false);
  });

  it('clears the curve and disposes tone and observable streams', () => {
    const { distortion, internals } = createDistortion();
    const filter = internals.toneNode.filter;
    const waveSharper = internals.waveSharper;
    const completions = [
      distortion.level$,
      distortion.distortion$,
      distortion.tone$,
      distortion.active$
    ].map(trackCompletion);

    distortion.dispose();

    expect(waveSharper.curve).toEqual(new Float32Array(2));
    expect(filter.connections).toEqual([]);
    expect(internals.toneNode.filter).toBeNull();
    completions.forEach(complete => {
      expect(complete).toHaveBeenCalled();
    });
  });
});
