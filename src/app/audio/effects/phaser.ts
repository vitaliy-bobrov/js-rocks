import { signal } from '@angular/core';
import type { Active } from '@audio/interfaces/active.interface';
import { clamp } from '@audio/utils';
import type {
  AudioContext,
  IBiquadFilterOptions
} from 'standardized-audio-context';
import { BiquadFilterNode, GainNode } from 'standardized-audio-context';
import type { EffectInfo } from './effect';
import { Effect } from './effect';
import type { LFOType } from './lfo';
import { LFO } from './lfo';

export interface PhaserSettings extends Active {
  level: number;
  rate: number;
  depth: number;
  stages?: 2 | 4 | 6 | 8 | 10 | 12;
  minFrequency?: number;
  maxFrequency?: number;
  type?: LFOType;
}

interface PhaserInfo extends EffectInfo {
  params: PhaserSettings;
}

export class Phaser extends Effect<PhaserSettings> {
  private readonly levelState = signal(0);
  private readonly rateState = signal(0);
  private readonly depthState = signal(0);
  private splitter: GainNode<AudioContext>;
  private filters: BiquadFilterNode<AudioContext>[] = [];
  private lfo: LFO;
  private wet: GainNode<AudioContext>;
  private dry: GainNode<AudioContext>;
  private merger: GainNode<AudioContext>;

  get level(): number {
    return this.levelState();
  }

  set level(value: number) {
    this.levelState.set(this.mixLevel(value, this.dry, this.wet));
  }

  get rate(): number {
    return this.rateState();
  }

  /**
   * Sets a rate in Hz for generating filers frequency shift in "wet" chain.
   */
  set rate(value: number) {
    this.setLfoRate(value, 20, this.rateState, this.lfo);
  }

  /**
   * Sets the range for frequency modulation.
   */
  get depth(): number {
    return this.depthState();
  }

  set depth(value: number) {
    const depth = clamp(0, 1, value);
    this.depthState.set(depth);
    this.lfo.depth = depth;
  }

  constructor(
    context: AudioContext,
    id: string,
    protected defaults: PhaserSettings
  ) {
    super(context, id);

    // Nodes initialization.
    this.splitter = new GainNode(context);
    this.lfo = new LFO(
      context,
      defaults.type,
      defaults.minFrequency,
      defaults.maxFrequency
    );
    this.wet = new GainNode(context);
    this.dry = new GainNode(context);
    this.merger = new GainNode(context);

    const filterParams: Partial<IBiquadFilterOptions> = {
      type: 'allpass',
      frequency: 0,
      Q: Math.SQRT1_2
    };
    for (let i = 0; i < defaults.stages; i++) {
      const filter = new BiquadFilterNode(context, filterParams);

      this.lfo.connect(filter.frequency);
      this.filters.push(filter);
    }

    // "Wet" chain.
    this.processor = [this.splitter, ...this.filters, this.wet, this.merger];
    this.connectNodes(this.processor);

    // "Dry" chain.
    this.connectNodes([this.splitter, this.dry, this.merger]);
    this.applyDefaults();
  }

  dispose() {
    super.dispose();

    this.lfo.dispose();
    this.dry.disconnect();
  }

  takeSnapshot() {
    const snapshot = super.takeSnapshot() as PhaserInfo;

    snapshot.params = {
      ...snapshot.params,
      level: this.levelState(),
      rate: this.rateState(),
      depth: this.depthState()
    };

    return snapshot;
  }
}
