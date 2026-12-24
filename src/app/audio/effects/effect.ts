import type { Active } from '@audio/interfaces/active.interface';
import type { Disposable } from '@audio/interfaces/disposable.interface';
import { clamp, linearCrossFade } from '@audio/utils';
import { BehaviorSubject } from 'rxjs';
import type {
  AudioContext,
  GainNode,
  IAudioContext,
  IAudioNode
} from 'standardized-audio-context';
import type { LFO } from './lfo';
import type { ToneControl } from './tone';

/**
 * Minimal effect information interface to extend.
 */
export interface EffectInfo {
  model: string;
  params: {
    active: boolean;
  };

  /**
   * URL to JS module of WAP.
   */
  url?: string;

  /**
   * Audio Node symbol for WAP.
   */
  symbol?: string;
}

/**
 * Base audio effect class.
 */
export abstract class Effect<D extends Active> implements Disposable {
  private activeSub$ = new BehaviorSubject(false);
  private context: AudioContext;
  protected defaults: D;
  protected isBypassEnabled: boolean;
  protected processor: IAudioNode<AudioContext>[] = [];

  input: GainNode<AudioContext>;
  output: GainNode<AudioContext>;

  /**
   * Active effect state stream.
   */
  active$ = this.activeSub$.asObservable();

  /**
   * Whether an effect is active or bypassed.
   */
  set active(value: boolean) {
    if (value && typeof this.isBypassEnabled === 'undefined') {
      this.toggleBypass();
      this.toggleBypass();
    }

    if (this.isBypassEnabled !== !value) {
      this.toggleBypass();
    }
  }

  /**
   * Audio context time.
   */
  get currentTime(): number {
    return this.context.currentTime;
  }

  /**
   * Audio context sample rate.
   */
  get sampleRate(): number {
    return this.context.sampleRate;
  }

  constructor(
    context: AudioContext,
    protected id: string
  ) {
    this.context = context;
    this.input = context.createGain();
    this.output = context.createGain();
    this.activeSub$.next(false);
  }

  /**
   * Toggles effect bypass based on current state.
   */
  toggleBypass() {
    this.isBypassEnabled = !this.isBypassEnabled;

    if (this.isBypassEnabled) {
      if (this.processor.length) {
        this.processor[this.processor.length - 1].disconnect();
      }

      this.input.disconnect();
      this.input.connect(this.output);
    } else {
      this.input.disconnect();
      this.input.connect(this.processor[0]);
      this.processor[this.processor.length - 1].connect(this.output);
    }

    this.activeSub$.next(!this.isBypassEnabled);
  }

  /**
   * Connects effect to another effect.
   */
  connect(effect: Effect<Active>) {
    this.output.connect(effect.input);
  }

  /**
   * Disconnects effect from another effect.
   */
  disconnect() {
    this.output.disconnect();
  }

  /**
   * Cleanups all audio nodes and streams.
   */
  dispose() {
    this.disconnect();
    this.disconnectNodes(this.processor);

    this.input.disconnect();

    this.processor = [];
    this.input = null;
    this.output = null;
    this.context = null;
    this.activeSub$.complete();
    this.isBypassEnabled = true;
  }

  /**
   * Creates current effect configuration snapshot.
   */
  takeSnapshot(): EffectInfo {
    return {
      model: this.id,
      params: {
        active: this.activeSub$.value
      }
    };
  }

  /**
   * Applies default parameters to effect properties.
   */
  protected applyDefaults() {
    const target = this as unknown as Record<string, unknown>;
    const defaults = this.defaults as unknown as Record<string, unknown>;

    Object.keys(defaults).forEach(option => {
      target[option] = defaults[option];
    });
  }

  /**
   * Connects effect audio nodes in order.
   */
  protected connectNodes(nodes: IAudioNode<IAudioContext>[]) {
    for (let i = nodes.length - 1; i > 0; --i) {
      nodes[i - 1].connect(nodes[i]);
    }
  }

  /**
   * Updates dry/wet gain balance and returns the clamped mix value.
   */
  protected mixLevel(
    value: number,
    dry: GainNode<AudioContext>,
    wet: GainNode<AudioContext>
  ): number {
    const gain = clamp(0, 1, value);
    const values = linearCrossFade(value);

    dry.gain.setTargetAtTime(values[0], this.currentTime, 0.01);
    wet.gain.setTargetAtTime(values[1], this.currentTime, 0.01);

    return gain;
  }

  protected setToneControl(
    value: number,
    node: ToneControl,
    subject: BehaviorSubject<number>
  ): void {
    const tone = clamp(0, 1, value);
    subject.next(tone);
    node.tone = tone;
  }

  protected setLevelGain(
    value: number,
    node: GainNode<AudioContext>,
    subject: BehaviorSubject<number>
  ): void {
    const gain = clamp(0, 1, value);
    subject.next(gain);
    node.gain.setTargetAtTime(gain, this.currentTime, 0.01);
  }

  protected setLfoRate(
    value: number,
    max: number,
    subject: BehaviorSubject<number>,
    lfo: LFO
  ): void {
    const rate = clamp(0, max, value);
    subject.next(rate);
    lfo.rate = rate;
  }

  /**
   * Disconnects and stops (if possible) audio nodes from the list.
   */
  protected disconnectNodes(nodes: IAudioNode<IAudioContext>[]) {
    for (const node of nodes) {
      node.disconnect();

      const stoppable = node as unknown as { stop?: () => void };

      if (typeof stoppable.stop === 'function') {
        stoppable.stop();
      }
    }
  }
}
