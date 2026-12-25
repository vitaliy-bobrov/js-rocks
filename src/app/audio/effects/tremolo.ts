import { signal } from '@angular/core';
import { clamp, mapToMinMax } from '@audio/utils';
import type { AudioContext } from 'standardized-audio-context';
import { GainNode } from 'standardized-audio-context';
import type { EffectInfo } from './effect';
import { Effect } from './effect';
import type { LFOType } from './lfo';
import { LFO } from './lfo';

export interface TremoloSettings {
  rate: number;
  depth: number;
  level: number;
  active: boolean;
  wave?: number;
  type?: LFOType;
}

interface TremoloInfo extends EffectInfo {
  params: TremoloSettings;
}

export class Tremolo extends Effect<TremoloSettings> {
  private readonly levelState = signal(0);
  private readonly rateState = signal(0);
  private readonly depthState = signal(0);
  private readonly waveState = signal(0);
  private lfo: LFO;
  private gainNode: GainNode<AudioContext>;
  private levelNode: GainNode<AudioContext>;

  /**
   * Controls the output volume level.
   * Varies between [0 .. 2], where 0 means mute, 2 - 2x louder.
   */
  get level(): number {
    return this.levelState();
  }

  set level(value: number) {
    const gain = clamp(0, 1, value);
    this.levelState.set(gain);
    const amount = mapToMinMax(gain, 0, 2);
    this.levelNode.gain.setTargetAtTime(amount, this.currentTime, 0.01);
  }

  /**
   * Sets a rate in Hz for generating gain value.
   */
  get rate(): number {
    return this.rateState();
  }

  set rate(value: number) {
    this.setLfoRate(value, 10, this.rateState, this.lfo);
  }

  /**
   * Sets the range for gain modulation.
   */
  get depth(): number {
    return this.depthState();
  }

  set depth(value: number) {
    const depth = clamp(0, 100, value);
    this.depthState.set(depth);
    this.lfo.depth = depth / 100;
  }

  /**
   * Controls "trapezoid" wave transformation, varies in range [0, 1],
   * where 0 means "triangle" wave, 1 - "square".
   */
  get wave(): number {
    return this.waveState();
  }

  set wave(value: number) {
    const wave = clamp(0, 1, value);
    this.waveState.set(wave);
    const amount = mapToMinMax(wave, 0, 0.95);
    this.lfo.wave = amount;
  }

  constructor(
    context: AudioContext,
    id: string,
    protected defaults: TremoloSettings
  ) {
    super(context, id);

    this.lfo = new LFO(context, defaults.type);
    this.gainNode = new GainNode(context, { gain: 0 });
    this.levelNode = new GainNode(context);

    this.processor = [this.gainNode, this.levelNode];

    this.connectNodes(this.processor);

    // LFO setup.
    this.lfo.connect(this.gainNode.gain);

    this.applyDefaults();
  }

  dispose() {
    super.dispose();
    this.lfo.dispose();
  }

  takeSnapshot() {
    const snapshot = super.takeSnapshot() as TremoloInfo;

    snapshot.params = {
      ...snapshot.params,
      level: this.levelState(),
      rate: this.rateState(),
      depth: this.depthState(),
      wave: this.waveState()
    };

    return snapshot;
  }
}
