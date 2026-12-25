import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import type { CompressorSettings } from './compressor';
import { Compressor } from './compressor';

interface CompressorInternals {
  compressor: {
    attack: { value: number };
    ratio: { value: number };
    threshold: { value: number };
    knee: { value: number };
    release: { value: number };
    connections: unknown[];
  };
  levelNode: {
    gain: { value: number };
    connections: unknown[];
  };
}

const baseDefaults: CompressorSettings = {
  level: 0.6,
  attack: 0.15,
  ratio: 4,
  threshold: 0.6,
  active: false
};

function createCompressor(overrides: Partial<CompressorSettings> = {}) {
  const context = new AudioContextMock();
  const compressor = new Compressor(context, 'compressor', {
    ...baseDefaults,
    ...overrides
  });
  return {
    context,
    compressor,
    internals: compressor as unknown as CompressorInternals
  };
}

describe('Compressor', () => {
  it('creates the processor chain and applies defaults', () => {
    const { compressor, internals } = createCompressor();

    expect(internals.compressor.connections).toEqual([internals.levelNode]);
    expect(internals.compressor.knee.value).toBe(30);
    expect(internals.compressor.release.value).toBe(0.25);
    expect(internals.compressor.attack.value).toBeCloseTo(0.15085, 8);
    expect(internals.compressor.ratio.value).toBe(4);
    expect(internals.compressor.threshold.value).toBeCloseTo(-24, 8);
    expect(internals.levelNode.gain.value).toBe(0.6);
    expect(compressor.takeSnapshot()).toEqual({
      model: 'compressor',
      params: {
        active: false,
        level: 0.6,
        attack: 0.15,
        ratio: 4,
        threshold: 0.6
      }
    });
  });

  it('clamps level and updates the level gain', () => {
    const { compressor, internals } = createCompressor();

    compressor.level = 0.25;
    expect(compressor.level).toBe(0.25);
    compressor.level = 2;
    expect(compressor.level).toBe(1);
    compressor.level = -1;
    expect(compressor.level).toBe(0);
    expect(internals.levelNode.gain.value).toBe(0);
    expect(compressor.takeSnapshot().params.level).toBe(0);
  });

  it('clamps attack and maps it to seconds', () => {
    const { compressor, internals } = createCompressor();

    compressor.attack = 0.5;
    const middle = {
      value: compressor.takeSnapshot().params.attack,
      time: internals.compressor.attack.value
    };
    compressor.attack = 2;
    const high = compressor.takeSnapshot().params.attack;
    compressor.attack = -1;
    const low = compressor.takeSnapshot().params.attack;

    expect(compressor.attack).toBe(0);
    expect(middle).toEqual({ value: 0.5, time: 0.5005 });
    expect(high).toBe(1);
    expect(low).toBe(0);
    expect(internals.compressor.attack.value).toBeCloseTo(0.001, 8);
  });

  it('clamps ratio and updates the compressor ratio', () => {
    const { compressor, internals } = createCompressor();

    compressor.ratio = 8;
    const middle = {
      value: compressor.takeSnapshot().params.ratio,
      node: internals.compressor.ratio.value
    };
    compressor.ratio = 0;
    const low = compressor.takeSnapshot().params.ratio;
    compressor.ratio = 30;
    const high = compressor.takeSnapshot().params.ratio;

    expect(compressor.ratio).toBe(20);
    expect(middle).toEqual({ value: 8, node: 8 });
    expect(low).toBe(1);
    expect(high).toBe(20);
    expect(internals.compressor.ratio.value).toBe(20);
  });

  it('clamps threshold and maps it to decibels', () => {
    const { compressor, internals } = createCompressor();

    compressor.threshold = 0.25;
    const middle = {
      value: compressor.takeSnapshot().params.threshold,
      node: internals.compressor.threshold.value
    };
    compressor.threshold = 2;
    const high = compressor.takeSnapshot().params.threshold;
    compressor.threshold = -1;
    const low = compressor.takeSnapshot().params.threshold;

    expect(compressor.threshold).toBe(0);
    expect(middle).toEqual({ value: 0.25, node: -45 });
    expect(high).toBe(1);
    expect(low).toBe(0);
    expect(internals.compressor.threshold.value).toBe(-60);
  });

  it('toggles bypass and reports it in snapshots', () => {
    const { compressor } = createCompressor();

    compressor.active = true;
    const active = compressor.takeSnapshot().params.active;
    compressor.active = false;
    const bypassed = compressor.takeSnapshot().params.active;

    expect(active).toBe(true);
    expect(bypassed).toBe(false);
  });

  it('disposes audio nodes', () => {
    const { compressor, internals } = createCompressor();
    const dynamics = internals.compressor;
    const levelNode = internals.levelNode;

    compressor.dispose();

    expect(dynamics.connections).toEqual([]);
    expect(levelNode.connections).toEqual([]);
  });
});
