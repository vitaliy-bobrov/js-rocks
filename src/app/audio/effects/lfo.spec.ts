import type { AudioContext, IAudioNode } from 'standardized-audio-context';
import {
  AudioContext as AudioContextMock,
  PeriodicWave
} from 'standardized-audio-context';
import { LFO } from './lfo';

interface OscillatorState {
  type: string;
  frequency: { value: number };
  periodicWave: {
    real: Float32Array;
    imag: Float32Array;
    disableNormalization: boolean;
  } | null;
  started: boolean;
  stopped: boolean;
  connections: unknown[];
  start: () => void;
  stop: () => void;
  setPeriodicWave: (wave: unknown) => void;
}

interface LfoState {
  osc: OscillatorState;
  divider: { gain: { value: number }; connections: unknown[] };
  offsetNode: {
    started: boolean;
    stopped: boolean;
    connections: unknown[];
  };
  depthNode: { gain: { value: number }; connections: unknown[] };
  modOffset: { gain: { value: number }; connections: unknown[] };
  minOffset: {
    offset: { value: number };
    started: boolean;
    stopped: boolean;
    connections: unknown[];
  };
  output: { connections: unknown[] };
  started: boolean;
}

function createLfo(
  type?: 'sine' | 'square' | 'sawtooth' | 'triangle' | 'custom' | 'trapezoid',
  min?: number,
  max?: number
) {
  const context = new AudioContextMock();
  const lfo = new LFO(context as unknown as AudioContext, type, min, max);
  const state = lfo as unknown as LfoState;
  return { context, lfo, state };
}

describe('LFO', () => {
  it('recognizes allowed oscillator types', () => {
    expect(LFO.isAllowedType('sine')).toBe(true);
    expect(LFO.isAllowedType('square')).toBe(true);
    expect(LFO.isAllowedType('sawtooth')).toBe(true);
    expect(LFO.isAllowedType('triangle')).toBe(true);
    expect(LFO.isAllowedType('trapezoid')).toBe(false);
    expect(LFO.isAllowedType('custom')).toBe(false);
  });

  it('creates the default oscillator and signal chain', () => {
    const { state } = createLfo();

    expect(state.osc.type).toBe('sine');
    expect(state.osc.frequency.value).toBe(0.5);
    expect(state.divider.gain.value).toBe(0.5);
    expect(state.depthNode.gain.value).toBe(1);
    expect(state.minOffset.offset.value).toBe(0);
    expect(state.modOffset.gain.value).toBe(1);
    expect(state.osc.connections).toEqual([state.divider]);
    expect(state.offsetNode.connections).toEqual([state.divider]);
    expect(state.divider.connections).toEqual([state.depthNode]);
    expect(state.depthNode.connections).toEqual([state.modOffset]);
    expect(state.minOffset.connections).toEqual([state.output]);
    expect(state.modOffset.connections).toEqual([state.output]);
    expect(state.output.connections).toEqual([]);
  });

  it('creates an allowed oscillator type and custom output range', () => {
    const { state } = createLfo('square', 1, 5);

    expect(state.osc.type).toBe('square');
    expect(state.minOffset.offset.value).toBe(1);
    expect(state.modOffset.gain.value).toBe(4);
  });

  it('falls back to the default oscillator type for custom waves', () => {
    const { state } = createLfo('custom');

    expect(state.osc.type).toBe('sine');
  });

  it('updates oscillator rate and modulation depth', () => {
    const { lfo, state } = createLfo();

    lfo.rate = 2.5;
    lfo.depth = 0.25;

    expect(state.osc.frequency.value).toBe(2.5);
    expect(state.depthNode.gain.value).toBe(0.25);
  });

  it('ignores wave changes for regular oscillator types', () => {
    const { lfo, state } = createLfo('sine');

    lfo.wave = 0.5;

    expect(state.osc.periodicWave).toBeNull();
  });

  it('ignores wave changes for unsupported wave types', () => {
    const { lfo, state } = createLfo('custom');

    lfo.wave = 0.5;

    expect(state.osc.periodicWave).toBeNull();
  });

  it('creates a periodic wave for a trapezoid oscillator', () => {
    const { lfo, state } = createLfo('trapezoid');

    lfo.wave = 0.5;

    expect(state.osc.periodicWave).toBeInstanceOf(PeriodicWave);
    expect(state.osc.periodicWave.real.length).toBe(2048);
    expect(state.osc.periodicWave.imag.length).toBe(2048);
    expect(state.osc.periodicWave.real[0]).toBe(0);
    expect(state.osc.periodicWave.real[1]).toBeCloseTo(0.8105695, 5);
    expect(state.osc.periodicWave.real[2]).toBe(0);
    expect(state.osc.periodicWave.imag.every(value => value === 0)).toBe(true);
    expect(state.osc.periodicWave.disableNormalization).toBe(true);
  });

  it('starts oscillators only on the first connection', () => {
    const { context, lfo, state } = createLfo();
    const destination =
      context.createGain() as unknown as IAudioNode<AudioContext>;
    const other = context.createGain() as unknown as IAudioNode<AudioContext>;
    const startSpy = jest.spyOn(state.osc, 'start');

    lfo.connect(destination);
    lfo.connect(other);

    expect(state.output.connections).toEqual([destination, other]);
    expect(state.osc.started).toBe(true);
    expect(state.offsetNode.started).toBe(true);
    expect(state.minOffset.started).toBe(true);
    expect(startSpy).toHaveBeenCalledTimes(1);
  });

  it('disposes a stopped lfo without stopping oscillators', () => {
    const { lfo, state } = createLfo();

    lfo.dispose();

    expect(state.osc.stopped).toBe(false);
    expect(state.offsetNode.stopped).toBe(false);
    expect(state.minOffset.stopped).toBe(false);
    expect(state.started).toBe(false);
    expect(state.osc.connections).toEqual([]);
    expect(state.offsetNode.connections).toEqual([]);
    expect(state.divider.connections).toEqual([]);
    expect(state.depthNode.connections).toEqual([]);
    expect(state.modOffset.connections).toEqual([]);
    expect(state.minOffset.connections).toEqual([]);
    expect(state.output.connections).toEqual([]);
  });

  it('stops oscillators when disposing a running lfo', () => {
    const { context, lfo, state } = createLfo();
    const destination =
      context.createGain() as unknown as IAudioNode<AudioContext>;
    lfo.connect(destination);

    lfo.dispose();

    expect(state.osc.stopped).toBe(true);
    expect(state.offsetNode.stopped).toBe(true);
    expect(state.minOffset.stopped).toBe(true);
    expect(state.started).toBe(false);
    expect(state.output.connections).toEqual([]);
  });
});
