import { signal } from '@angular/core';
import type { Active } from '@audio/interfaces/active.interface';
import { clamp } from '@audio/utils';
import type { AudioContext } from 'standardized-audio-context';
import { DelayNode, GainNode } from 'standardized-audio-context';
import type { EffectInfo } from './effect';
import { Effect } from './effect';
import type { LFOType } from './lfo';
import { LFO } from './lfo';
import type { ToneControl } from './tone';
import { StandardTone } from './tone';

export interface ChorusSettings extends Active {
  level: number;
  eq: number;
  rate: number;
  depth: number;
  feedback: number;
  delay: number;
  type?: LFOType;
}

interface ChorusInfo extends EffectInfo {
  params: ChorusSettings;
}

export class Chorus extends Effect<ChorusSettings> {
  private readonly levelState = signal(0);
  private readonly eqState = signal(0);
  private readonly rateState = signal(0);
  private readonly depthState = signal(0);
  private readonly feedbackState = signal(0);
  private readonly delayState = signal(0);
  private splitter: GainNode<AudioContext>;
  private eqNode: ToneControl;
  private lfo: LFO;
  private delayNode: DelayNode<AudioContext>;
  private feedbackNode: GainNode<AudioContext>;
  private wet: GainNode<AudioContext>;
  private dry: GainNode<AudioContext>;
  private merger: GainNode<AudioContext>;

  get level(): number {
    return this.levelState();
  }

  set level(value: number) {
    this.levelState.set(this.mixLevel(value, this.dry, this.wet));
  }

  get eq(): number {
    return this.eqState();
  }

  set eq(value: number) {
    this.setToneControl(value, this.eqNode, this.eqState);
  }

  get rate(): number {
    return this.rateState();
  }

  /**
   * Sets a rate in Hz for generating delay in "wet" chain.
   */
  set rate(value: number) {
    this.setLfoRate(value, 20, this.rateState, this.lfo);
  }

  /**
   * Sets the range for delay modulation.
   */
  get depth(): number {
    return this.depthState();
  }

  set depth(value: number) {
    const depth = clamp(0, 100, value);
    this.depthState.set(depth);
    const gain = (depth / 100) * this.delayState();
    this.lfo.depth = gain;
  }

  get feedback(): number {
    return this.feedbackState();
  }

  /**
   * Feedback of the delay loop, level of loop repeats.
   * Could be [0 .. 0.99], where 0 means no repeats.
   * Couldn't be 1 as it will create an infinite loop.
   */
  set feedback(value: number) {
    const feedback = clamp(0, 0.99, value);
    this.feedbackState.set(feedback);
    this.feedbackNode.gain.setTargetAtTime(feedback, this.currentTime, 0.01);
  }

  /**
   * "Wet" chain base delay time to modulate in ms.
   */
  get delay(): number {
    return this.delayState();
  }

  set delay(value: number) {
    const clamped = clamp(0, 1, value);
    const delay = 0.0002 * (10 ** clamped * 2);
    this.delayState.set(delay);

    // Recalculate depth value as it is dependents on delay.
    this.depth = this.depthState();

    this.delayNode.delayTime.setTargetAtTime(delay, this.currentTime, 0.01);
  }

  constructor(
    context: AudioContext,
    id: string,
    protected defaults: ChorusSettings
  ) {
    super(context, id);

    // Nodes initialization.
    this.splitter = new GainNode(context);
    this.eqNode = new StandardTone(context);
    this.lfo = new LFO(context, defaults.type);
    this.delayNode = new DelayNode(context);
    this.feedbackNode = new GainNode(context);
    this.wet = new GainNode(context);
    this.dry = new GainNode(context);
    this.merger = new GainNode(context);

    // "Wet" chain.
    this.processor = [
      this.splitter,
      ...this.eqNode.nodes,
      this.delayNode,
      this.wet,
      this.merger
    ];
    this.connectNodes(this.processor);

    // Feedback loop.
    this.delayNode.connect(this.feedbackNode).connect(this.delayNode);

    // LFO setup.
    this.lfo.connect(this.delayNode.delayTime);

    // "Dry" chain.
    this.connectNodes([this.splitter, this.dry, this.merger]);
    this.applyDefaults();
  }

  dispose() {
    super.dispose();

    this.eqNode.dispose();
    this.lfo.dispose();
    this.feedbackNode.disconnect();
    this.dry.disconnect();
  }

  takeSnapshot() {
    const snapshot = super.takeSnapshot() as ChorusInfo;

    snapshot.params = {
      ...snapshot.params,
      level: this.levelState(),
      eq: this.eqState(),
      rate: this.rateState(),
      depth: this.depthState(),
      feedback: this.feedbackState(),
      delay: this.delayState()
    };

    return snapshot;
  }
}
