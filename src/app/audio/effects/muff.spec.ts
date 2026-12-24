import type { Observable } from 'rxjs';
import type { AudioContext } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import type { MuffSettings, MuffTuningOptions } from './muff';
import { Muff } from './muff';

interface FilterState {
  feedforward: number[];
  feedback: number[];
  connections: unknown[];
}

interface MuffInternals {
  boostNode: { gain: { value: number }; connections: unknown[] };
  preLowpass: FilterState;
  preHighpass: FilterState;
  waveSharper1Stage: { curve: Float32Array; connections: unknown[] };
  postLowpass1Stage: FilterState;
  postHighpass1Stage: FilterState;
  waveSharper2Stage: { curve: Float32Array; connections: unknown[] };
  postLowpass2Stage: FilterState;
  postHighpass2Stage: FilterState;
  toneNode: {
    nodes: unknown[];
    toneHighGain: { gain: { value: number } } | null;
    toneLowGain: { gain: { value: number } } | null;
    lowpassFilter: FilterState | null;
    highpassFilter: FilterState | null;
    merger: { connections: unknown[] } | null;
  };
  levelNode: { gain: { value: number }; connections: unknown[] };
}

const baseDefaults: MuffSettings = {
  level: 0.5,
  sustain: 0.5,
  tone: 0.5,
  active: false
};

function createMuff(
  tunings: MuffTuningOptions = { curveType: 'blues' },
  overrides: Partial<MuffSettings> = {}
) {
  const context = new AudioContextMock();
  const muff = new Muff(
    context as unknown as AudioContext,
    'muff',
    { ...baseDefaults, ...overrides },
    tunings
  );
  return {
    context,
    muff,
    internals: muff as unknown as MuffInternals
  };
}

function trackCompletion(observable: Observable<unknown>) {
  const complete = jest.fn();
  observable.subscribe({ complete });
  return complete;
}

describe('Muff', () => {
  it('merges default tunings and builds the clipping chain', () => {
    const { muff, internals } = createMuff();

    expect(internals.boostNode.gain.value).toBe(1);
    expect(internals.preHighpass.feedforward).toEqual([1, -1]);
    expect(internals.preHighpass.feedback[1]).toBeCloseTo(-0.96438104, 7);
    expect(internals.preLowpass.feedforward[0]).toBeCloseTo(Math.PI, 7);
    expect(internals.preLowpass.feedback[1]).toBeCloseTo(Math.PI - 1, 7);
    expect(internals.toneNode.nodes.length).toBe(4);
    expect(internals.toneNode.toneHighGain.gain.value).toBe(0.5);
    expect(internals.toneNode.toneLowGain.gain.value).toBe(0.5);
    expect(internals.toneNode.lowpassFilter.feedforward[0]).toBeCloseTo(
      0.03561896,
      7
    );
    expect(internals.waveSharper1Stage.curve.length).toBe(44100);
    expect(internals.waveSharper2Stage.curve.length).toBe(44100);
    expect(internals.waveSharper1Stage.curve[33075]).toBeCloseTo(0.84176075, 6);
    expect(internals.waveSharper2Stage.curve[33075]).toBeCloseTo(0.99989104, 6);
    expect(internals.boostNode.connections).toEqual([internals.preLowpass]);
    expect(internals.preLowpass.connections).toEqual([internals.preHighpass]);
    expect(internals.postHighpass2Stage.connections).toEqual([
      internals.toneNode.nodes[0]
    ]);
    expect(internals.toneNode.nodes[3]).toBe(internals.toneNode.merger);
    expect(internals.toneNode.merger.connections).toEqual([
      internals.levelNode
    ]);
    expect(muff.takeSnapshot()).toEqual({
      model: 'muff',
      params: {
        active: false,
        level: 0.5,
        sustain: 0.5,
        tone: 0.5
      }
    });
  });

  it('applies custom tuning ranges and boost', () => {
    const { internals } = createMuff({
      curveType: 'arch',
      boost: 16.7,
      preFilterRange: [3.84, 1215.3],
      toneRange: [482.39, 1206.27],
      postFilterRanges: [55, 1780, 94, 1170]
    });

    expect(internals.boostNode.gain.value).toBeCloseTo(6.83911647, 7);
    expect(internals.preLowpass.feedforward[0]).toBeCloseTo(0.17315091, 7);
    expect(internals.preHighpass.feedback[1]).toBeCloseTo(-0.99945289, 7);
    expect(internals.postLowpass1Stage.feedforward).toEqual([1, -1]);
    expect(internals.postLowpass1Stage.feedback[1]).toBeCloseTo(-0.99216383, 7);
    expect(internals.postHighpass1Stage.feedforward[0]).toBeCloseTo(
      0.25360703,
      7
    );
    expect(internals.postLowpass2Stage.feedback[1]).toBeCloseTo(-0.98660727, 7);
    expect(internals.postHighpass2Stage.feedforward[0]).toBeCloseTo(
      0.16669675,
      7
    );
    expect(internals.toneNode.lowpassFilter.feedforward[0]).toBeCloseTo(
      0.06872893,
      7
    );
    expect(internals.toneNode.highpassFilter.feedback[1]).toBeCloseTo(
      -0.82813565,
      7
    );
  });

  it('clamps sustain and regenerates both clipping curves', () => {
    const { muff, internals } = createMuff({ curveType: 'driver' });

    expect(internals.waveSharper1Stage.curve[33075]).toBeCloseTo(0.77654868, 6);
    expect(internals.waveSharper2Stage.curve[33075]).toBeCloseTo(0.85612535, 6);

    muff.sustain = 2;
    const high = {
      sustain: muff.takeSnapshot().params.sustain,
      first: internals.waveSharper1Stage.curve[33075],
      second: internals.waveSharper2Stage.curve[33075]
    };
    muff.sustain = -1;
    const low = {
      sustain: muff.takeSnapshot().params.sustain,
      first: internals.waveSharper1Stage.curve[33075]
    };

    expect(high.sustain).toBe(1);
    expect(high.first).toBeCloseTo(0.85612535, 6);
    expect(high.second).toBeCloseTo(0.91597337, 6);
    expect(low.sustain).toBe(0);
    expect(low.first).toBeCloseTo(0.5, 6);
  });

  it('clamps tone and updates both mixed tone gains', () => {
    const { muff, internals } = createMuff();

    muff.tone = 0.25;
    const quarter = {
      tone: muff.takeSnapshot().params.tone,
      high: internals.toneNode.toneHighGain.gain.value,
      low: internals.toneNode.toneLowGain.gain.value
    };
    muff.tone = 2;
    const high = {
      tone: muff.takeSnapshot().params.tone,
      high: internals.toneNode.toneHighGain.gain.value,
      low: internals.toneNode.toneLowGain.gain.value
    };
    muff.tone = -1;
    const low = muff.takeSnapshot().params.tone;

    expect(quarter).toEqual({ tone: 0.25, high: 0.25, low: 0.75 });
    expect(high).toEqual({ tone: 1, high: 1, low: 0 });
    expect(low).toBe(0);
  });

  it('clamps level and updates the level gain', () => {
    const { muff, internals } = createMuff();

    muff.level = 0.25;
    const middle = muff.takeSnapshot().params.level;
    muff.level = 2;
    const high = muff.takeSnapshot().params.level;
    muff.level = -1;
    const low = muff.takeSnapshot().params.level;

    expect(middle).toBe(0.25);
    expect(high).toBe(1);
    expect(low).toBe(0);
    expect(internals.levelNode.gain.value).toBe(0);
  });

  it('toggles bypass and reports it in snapshots', () => {
    const { muff } = createMuff();

    muff.active = true;
    const active = muff.takeSnapshot().params.active;
    muff.active = false;
    const bypassed = muff.takeSnapshot().params.active;

    expect(active).toBe(true);
    expect(bypassed).toBe(false);
  });

  it('clears curves and disposes tone and observable streams', () => {
    const { muff, internals } = createMuff();
    const firstWave = internals.waveSharper1Stage;
    const secondWave = internals.waveSharper2Stage;
    const boostNode = internals.boostNode;
    const toneNode = internals.toneNode;
    const completions = [
      muff.sustain$,
      muff.tone$,
      muff.level$,
      muff.active$
    ].map(trackCompletion);

    muff.dispose();

    expect(firstWave.curve).toEqual(new Float32Array(2));
    expect(secondWave.curve).toEqual(new Float32Array(2));
    expect(boostNode.connections).toEqual([]);
    expect(toneNode.toneHighGain).toBeNull();
    expect(toneNode.toneLowGain).toBeNull();
    completions.forEach(complete => {
      expect(complete).toHaveBeenCalled();
    });
  });
});
