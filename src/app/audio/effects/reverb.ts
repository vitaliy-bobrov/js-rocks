import { signal } from '@angular/core';
import type { Active } from '@audio/interfaces/active.interface';
import { clamp, toSeconds } from '@audio/utils';
import type { AudioBuffer, AudioContext } from 'standardized-audio-context';
import { ConvolverNode, DelayNode, GainNode } from 'standardized-audio-context';
import type { EffectInfo } from './effect';
import { Effect } from './effect';
import type { ToneControl } from './tone';
import { StandardTone } from './tone';

export interface ReverbSettings extends Active {
  level: number;
  tone: number;
  time: number;
  type: string;
}

interface ReverbInfo extends EffectInfo {
  params: ReverbSettings;
}

export class Reverb extends Effect<ReverbSettings> {
  private readonly timeState = signal(0);
  private readonly toneState = signal(0);
  private readonly levelState = signal(0);
  private splitter: GainNode<AudioContext>;
  private timeNode: DelayNode<AudioContext>;
  private toneNode: ToneControl;
  private convolver: ConvolverNode<AudioContext>;
  private makeUpGain: GainNode<AudioContext>;
  private wet: GainNode<AudioContext>;
  private dry: GainNode<AudioContext>;
  private merger: GainNode<AudioContext>;

  type: string;

  get time(): number {
    return this.timeState();
  }

  set time(value: number) {
    const time = clamp(0, 15, value);
    this.timeState.set(time);

    const delay = toSeconds(time);
    this.timeNode.delayTime.setTargetAtTime(delay, this.currentTime, 0.01);
  }

  get tone(): number {
    return this.toneState();
  }

  set tone(value: number) {
    this.setToneControl(value, this.toneNode, this.toneState);
  }

  get level(): number {
    return this.levelState();
  }

  set level(value: number) {
    this.levelState.set(this.mixLevel(value, this.dry, this.wet));
  }

  constructor(
    context: AudioContext,
    id: string,
    buffer: Promise<AudioBuffer>,
    convolverMakeUp: number,
    protected defaults: ReverbSettings
  ) {
    super(context, id);

    this.splitter = new GainNode(context);
    this.timeNode = new DelayNode(context);
    this.toneNode = new StandardTone(context);
    this.convolver = new ConvolverNode(context);
    this.wet = new GainNode(context);
    this.dry = new GainNode(context);
    this.merger = new GainNode(context);
    this.makeUpGain = new GainNode(context);

    // "Wet" chain.
    this.processor = [
      this.splitter,
      this.timeNode,
      ...this.toneNode.nodes,
      this.convolver,
      this.makeUpGain,
      this.wet,
      this.merger
    ];
    this.connectNodes(this.processor);

    // "Dry" chain.
    this.connectNodes([this.splitter, this.dry, this.merger]);

    this.applyDefaults();
    this.updateConvolver(buffer, convolverMakeUp, this.type);
  }

  updateConvolver(
    buffer: Promise<AudioBuffer>,
    makeUpGain: number,
    type: string
  ) {
    this.convolver.disconnect();
    this.convolver.buffer = null;
    this.type = type;
    this.makeUpGain.gain.value = makeUpGain;

    void buffer.then(decoded => {
      if (this.disposed || !this.convolver) {
        return;
      }

      this.convolver.buffer = decoded;
      this.convolver.connect(this.wet);
    });
  }

  dispose() {
    super.dispose();

    this.dry.disconnect();
    this.toneNode.dispose();
    this.splitter = null;
    this.timeNode = null;
    this.toneNode = null;
    this.convolver.buffer = null;
    this.convolver = null;
    this.wet = null;
    this.dry = null;
    this.merger = null;
    this.makeUpGain = null;
  }

  takeSnapshot() {
    const snapshot = super.takeSnapshot() as ReverbInfo;

    snapshot.params = {
      ...snapshot.params,
      tone: this.toneState(),
      time: this.timeState(),
      level: this.levelState(),
      type: this.type
    };

    return snapshot;
  }
}
