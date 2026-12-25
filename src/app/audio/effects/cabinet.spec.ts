import type { AudioBuffer } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import { Cabinet } from './cabinet';

interface CabinetInternals {
  convolver: { buffer: AudioBuffer | null; connections: unknown[] };
  makeUpGainNode: { gain: { value: number }; connections: unknown[] };
  bassNode: {
    type: string;
    frequency: { value: number };
    gain: { value: number };
    connections: unknown[];
  };
  midNode: {
    type: string;
    frequency: { value: number };
    Q: { value: number };
    gain: { value: number };
    connections: unknown[];
  };
  trebleNode: {
    type: string;
    frequency: { value: number };
    gain: { value: number };
    connections: unknown[];
  };
}

async function createCabinet(
  options: {
    gain?: number;
    maxGain?: number;
    buffer?: Promise<AudioBuffer>;
  } = {}
) {
  const context = new AudioContextMock();
  const buffer = { duration: 1 } as unknown as AudioBuffer;
  const bufferPromise = options.buffer ?? Promise.resolve(buffer);
  const gain = options.gain ?? 2;
  const maxGain = options.maxGain ?? 10;
  const cabinet = new Cabinet(context, 'cabinet', bufferPromise, gain, maxGain);
  await Promise.resolve();

  return {
    context,
    cabinet,
    buffer,
    internals: cabinet as unknown as CabinetInternals
  };
}

describe('Cabinet', () => {
  it('creates the processor chain and sets convolver buffer', async () => {
    const { cabinet, buffer, internals } = await createCabinet({
      gain: 2,
      maxGain: 10
    });

    expect(internals.convolver.buffer).toBe(buffer);
    expect(internals.convolver.connections).toEqual([internals.makeUpGainNode]);
    expect(internals.bassNode.type).toBe('lowshelf');
    expect(internals.bassNode.frequency.value).toBe(320);
    expect(internals.midNode.type).toBe('peaking');
    expect(internals.midNode.frequency.value).toBe(1000);
    expect(internals.midNode.Q.value).toBeCloseTo(Math.SQRT1_2, 7);
    expect(internals.trebleNode.type).toBe('highshelf');
    expect(internals.trebleNode.frequency.value).toBe(3200);
    expect(cabinet.takeSnapshot()).toEqual({
      model: 'cabinet',
      params: {
        active: false,
        bass: 0.5,
        mid: 0.5,
        treble: 0.5,
        gain: 2
      }
    });
  });

  it('updates the convolver buffer through a new promise', async () => {
    const newBuffer = { duration: 3 } as unknown as AudioBuffer;
    const { cabinet, internals } = await createCabinet();

    cabinet.updateConvolver(
      Promise.resolve(newBuffer),
      7,
      6,
      'updated-cabinet'
    );
    await Promise.resolve();

    expect(internals.convolver.buffer).toBe(newBuffer);
    expect(cabinet.takeSnapshot().model).toBe('updated-cabinet');
    expect(cabinet.takeSnapshot().params.gain).toBe(6);
    expect(internals.convolver.connections).toEqual([internals.makeUpGainNode]);
  });

  it('clamps bass, mid and treble values', async () => {
    const { cabinet, internals } = await createCabinet();

    cabinet.bass = 4;
    expect(cabinet.bass).toBe(4);
    cabinet.bass = 20;
    expect(cabinet.bass).toBe(12);
    cabinet.bass = -20;
    expect(cabinet.bass).toBe(-12);
    cabinet.mid = 3;
    expect(cabinet.mid).toBe(3);
    cabinet.mid = 15;
    expect(cabinet.mid).toBe(12);
    cabinet.mid = -15;
    expect(cabinet.mid).toBe(-12);
    cabinet.treble = 2;
    expect(cabinet.treble).toBe(2);
    cabinet.treble = 15;
    expect(cabinet.treble).toBe(12);
    cabinet.treble = -15;
    expect(cabinet.treble).toBe(-12);
    expect(internals.bassNode.gain.value).toBe(-12);
    expect(internals.midNode.gain.value).toBe(-12);
    expect(internals.trebleNode.gain.value).toBe(-12);
  });

  it('clamps make up gain to its configured range', async () => {
    const { cabinet, internals } = await createCabinet({ gain: 5, maxGain: 8 });

    cabinet.gain = 6;
    expect(cabinet.makeUpGain).toBe(6);
    cabinet.gain = 0;
    expect(cabinet.makeUpGain).toBe(1);
    cabinet.gain = 20;
    expect(cabinet.makeUpGain).toBe(8);
    expect(internals.makeUpGainNode.gain.value).toBe(8);
    expect(cabinet.takeSnapshot().params.gain).toBe(8);
  });

  it('toggles bypass and reports active state in snapshots', async () => {
    const { cabinet } = await createCabinet();

    cabinet.active = true;
    const activeSnapshot = cabinet.takeSnapshot();
    cabinet.active = false;
    const bypassedSnapshot = cabinet.takeSnapshot();

    expect(activeSnapshot.params.active).toBe(true);
    expect(bypassedSnapshot.params.active).toBe(false);
    expect(cabinet.active).toBe(false);
    expect(cabinet.takeSnapshot().model).toBe('cabinet');
  });

  it('clamps gain to at least one on convolver update', async () => {
    const newBuffer = { duration: 3 } as unknown as AudioBuffer;
    const { cabinet } = await createCabinet({ maxGain: 8 });

    cabinet.updateConvolver(
      Promise.resolve(newBuffer),
      0.25,
      8,
      'quiet-cabinet'
    );

    expect(cabinet.takeSnapshot().params.gain).toBe(1);
  });

  it('disposes audio nodes and convolver buffer', async () => {
    const { cabinet, internals } = await createCabinet();
    const convolver = internals.convolver;
    const makeUpGain = internals.makeUpGainNode;

    cabinet.dispose();

    expect(convolver.buffer).toBeNull();
    expect(convolver.connections).toEqual([]);
    expect(makeUpGain.connections).toEqual([]);
  });
});
