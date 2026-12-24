import type { Active } from '@audio/interfaces/active.interface';
import { clamp } from '@audio/utils';
import { BehaviorSubject } from 'rxjs';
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
  private levelSub$ = new BehaviorSubject(0);
  private rateSub$ = new BehaviorSubject(0);
  private depthSub$ = new BehaviorSubject(0);
  private splitter: GainNode<AudioContext>;
  private filters: BiquadFilterNode<AudioContext>[] = [];
  private lfo: LFO;
  private wet: GainNode<AudioContext>;
  private dry: GainNode<AudioContext>;
  private merger: GainNode<AudioContext>;

  level$ = this.levelSub$.asObservable();
  rate$ = this.rateSub$.asObservable();
  depth$ = this.depthSub$.asObservable();

  /**
   * Controls the volume balance between "dry" and "wet" chains.
   * Varies between [0 .. 1], where 0 means full "dry", 1 - full "wet".
   */
  set level(value: number) {
    this.levelSub$.next(this.mixLevel(value, this.dry, this.wet));
  }

  /**
   * Sets a rate in Hz for generating filers frequency shift in "wet" chain.
   */
  set rate(value: number) {
    const rate = clamp(0, 20, value);
    this.rateSub$.next(rate);
    this.lfo.rate = rate;
  }

  /**
   * Sets the range for frequency modulation.
   */
  set depth(value: number) {
    const depth = clamp(0, 1, value);
    this.depthSub$.next(depth);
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
    this.levelSub$.complete();
    this.rateSub$.complete();
    this.depthSub$.complete();
  }

  takeSnapshot() {
    const snapshot = super.takeSnapshot() as PhaserInfo;

    snapshot.params = {
      ...snapshot.params,
      level: this.levelSub$.value,
      rate: this.rateSub$.value,
      depth: this.depthSub$.value
    };

    return snapshot;
  }
}
