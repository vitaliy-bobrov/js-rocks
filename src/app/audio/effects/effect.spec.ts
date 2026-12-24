import type { Active } from '@audio/interfaces/active.interface';
import type { AudioContext, IAudioNode } from 'standardized-audio-context';
import { AudioContext as AudioContextMock } from 'standardized-audio-context';
import { Effect } from './effect';

interface TestSettings extends Active {
  level: number;
}

class TestEffect extends Effect<TestSettings> {
  protected defaults: TestSettings = { active: false, level: 0.5 };
  level = 0;

  constructor(
    context: AudioContext,
    id: string,
    nodes: IAudioNode<AudioContext>[] = []
  ) {
    super(context, id);
    this.processor = nodes;
    this.connectNodes(nodes);
  }

  getProcessor() {
    return this.processor;
  }

  runApplyDefaults() {
    this.applyDefaults();
  }
}

function createEffect() {
  const context = new AudioContextMock();
  const effect = new TestEffect(
    context as unknown as AudioContext,
    'test-effect',
    []
  );
  return { context, effect };
}

function createEffectWithNodes(count: number) {
  const context = new AudioContextMock();
  const nodes = Array.from(
    { length: count },
    () => context.createGain() as unknown as IAudioNode<AudioContext>
  );
  const effect = new TestEffect(
    context as unknown as AudioContext,
    'test-effect',
    nodes
  );
  return { context, effect, nodes };
}

function connections(node: unknown) {
  return (node as { connections: unknown[] }).connections;
}

function stoppableNode(context: AudioContextMock) {
  const node = context.createGain() as unknown as IAudioNode<AudioContext> & {
    stop: jest.Mock;
  };
  node.stop = jest.fn();
  return node;
}

describe('Effect', () => {
  it('creates input and output gains and reads context timing', () => {
    const { context, effect } = createEffect();
    (
      context as unknown as { currentTime: number; sampleRate: number }
    ).currentTime = 2.5;
    (
      context as unknown as { currentTime: number; sampleRate: number }
    ).sampleRate = 48000;

    const input = effect.input;
    const output = effect.output;

    expect(input).toBeDefined();
    expect(output).toBeDefined();
    expect(effect.currentTime).toBe(2.5);
    expect(effect.sampleRate).toBe(48000);
  });

  it('emits initial inactive state', () => {
    const { effect } = createEffect();
    const active = jest.fn();

    effect.active$.subscribe(active);

    expect(active).toHaveBeenCalledWith(false);
  });

  it('enables a not yet initialized effect by wiring the processor chain', () => {
    const { effect, nodes } = createEffectWithNodes(2);
    const [first, second] = nodes;
    const active = jest.fn();
    effect.active$.subscribe(active);

    effect.active = true;

    expect(connections(effect.input)).toEqual([first]);
    expect(connections(first)).toEqual([second]);
    expect(connections(second)).toEqual([effect.output]);
    expect(active).toHaveBeenLastCalledWith(true);
  });

  it('keeps an active effect unchanged when activated again', () => {
    const { effect, nodes } = createEffectWithNodes(1);
    const [node] = nodes;
    const active = jest.fn();
    effect.active$.subscribe(active);
    effect.active = true;
    const callsBefore = active.mock.calls.length;

    effect.active = true;

    expect(active).toHaveBeenCalledTimes(callsBefore);
    expect(connections(effect.input)).toEqual([node]);
  });

  it('bypasses a not yet initialized effect when deactivated', () => {
    const { effect } = createEffectWithNodes(1);
    const active = jest.fn();
    effect.active$.subscribe(active);

    effect.active = false;

    expect(connections(effect.input)).toEqual([effect.output]);
    expect(active).toHaveBeenLastCalledWith(false);
  });

  it('does not toggle bypass when state is already bypassed', () => {
    const { effect } = createEffect();
    const active = jest.fn();
    effect.active$.subscribe(active);
    effect.active = false;
    const callsBefore = active.mock.calls.length;

    effect.active = false;

    expect(active).toHaveBeenCalledTimes(callsBefore);
  });

  it('toggles bypass with and without a processor', () => {
    const empty = createEffect().effect;
    const { effect, nodes } = createEffectWithNodes(1);
    const [node] = nodes;

    empty.toggleBypass();
    effect.toggleBypass();
    effect.toggleBypass();

    expect(
      (empty as unknown as { isBypassEnabled: boolean }).isBypassEnabled
    ).toBe(true);
    expect(connections(empty.input)).toEqual([empty.output]);
    expect(connections(effect.input)).toEqual([node]);
    expect(connections(node)).toEqual([effect.output]);
  });

  it('connects and disconnects from another effect', () => {
    const first = createEffect().effect;
    const second = createEffect().effect;

    first.connect(second);

    expect(connections(first.output)).toEqual([second.input]);

    first.disconnect();

    expect(connections(first.output)).toEqual([]);
  });

  it('disposes nodes, subscriptions and stops stoppable nodes', () => {
    const context = new AudioContextMock();
    const plain = context.createGain() as unknown as IAudioNode<AudioContext>;
    const stoppable = stoppableNode(context);
    const effect = new TestEffect(
      context as unknown as AudioContext,
      'test-effect',
      [plain, stoppable]
    );
    const complete = jest.fn();
    const active = jest.fn();
    effect.active$.subscribe({ next: active, complete });
    effect.active = true;
    const output = effect.output;
    output.connect({} as IAudioNode<AudioContext>);

    effect.dispose();

    expect(connections(output)).toEqual([]);
    expect(connections(plain)).toEqual([]);
    expect(connections(stoppable)).toEqual([]);
    expect(stoppable.stop).toHaveBeenCalled();
    expect(effect.input).toBeNull();
    expect(effect.output).toBeNull();
    expect(effect.getProcessor()).toEqual([]);
    expect(
      (effect as unknown as { isBypassEnabled: boolean }).isBypassEnabled
    ).toBe(true);
    expect(complete).toHaveBeenCalled();
    expect(active).toHaveBeenLastCalledWith(true);
  });

  it('creates a snapshot with model and active flag', () => {
    const { effect } = createEffectWithNodes(1);
    effect.active = true;

    const snapshot = effect.takeSnapshot();

    expect(snapshot).toEqual({
      model: 'test-effect',
      params: { active: true }
    });
  });

  it('applies default values to the effect instance', () => {
    const { effect } = createEffect();
    effect.level = 0.1;
    effect.runApplyDefaults();

    expect(effect.level).toBe(0.5);
    expect(effect.takeSnapshot()).toEqual({
      model: 'test-effect',
      params: { active: false }
    });
  });

  it('completes the active stream on disposal', () => {
    const { effect } = createEffect();
    const complete = jest.fn();

    effect.active$.subscribe({ complete });
    effect.dispose();

    expect(complete).toHaveBeenCalled();
  });
});
