import { signal } from '@angular/core';
import type { Active } from '@audio/interfaces/active.interface';
import { clamp } from '@audio/utils';
import type { AudioBuffer, AudioContext } from 'standardized-audio-context';
import {
  BiquadFilterNode,
  ConvolverNode,
  GainNode
} from 'standardized-audio-context';
import type { EffectInfo } from './effect';
import { Effect } from './effect';

export interface CabinetSettings extends Active {
  bass: number;
  mid: number;
  treble: number;
  volume?: number;
  gain: number;
}

export interface CabinetInfo extends EffectInfo {
  params: CabinetSettings;
}

export class Cabinet extends Effect<CabinetSettings> {
  private readonly bassState = signal(0);
  private readonly midState = signal(0);
  private readonly trebleState = signal(0);
  private readonly makeUpGainState = signal(1);
  private makeUpGainNode: GainNode<AudioContext>;
  private convolver: ConvolverNode<AudioContext> | null;
  private bassNode: BiquadFilterNode<AudioContext>;
  private midNode: BiquadFilterNode<AudioContext>;
  private trebleNode: BiquadFilterNode<AudioContext>;
  protected defaults = {
    bass: 0.5,
    mid: 0.5,
    treble: 0.5,
    gain: 1
  } as CabinetSettings;

  get bass(): number {
    return this.bassState();
  }

  set bass(value: number) {
    const bass = clamp(-12, 12, value);
    this.bassState.set(bass);

    this.bassNode.gain.setTargetAtTime(bass, this.currentTime, 0.01);
  }

  get mid(): number {
    return this.midState();
  }

  set mid(value: number) {
    const mid = clamp(-12, 12, value);
    this.midState.set(mid);

    this.midNode.gain.setTargetAtTime(mid, this.currentTime, 0.01);
  }

  get treble(): number {
    return this.trebleState();
  }

  set treble(value: number) {
    const treble = clamp(-12, 12, value);
    this.trebleState.set(treble);

    this.trebleNode.gain.setTargetAtTime(treble, this.currentTime, 0.01);
  }

  get makeUpGain(): number {
    return this.makeUpGainState();
  }

  set gain(value: number) {
    const gain = clamp(1, this.maxGain, value);
    this.makeUpGainState.set(gain);

    this.makeUpGainNode.gain.setTargetAtTime(gain, this.currentTime, 0.01);
  }

  constructor(
    context: AudioContext,
    id: string,
    buffer: Promise<AudioBuffer>,
    gain: number,
    private maxGain: number
  ) {
    super(context, id);

    this.convolver = new ConvolverNode(context);
    this.makeUpGainNode = new GainNode(context, { gain });
    this.defaults.gain = gain;

    this.bassNode = new BiquadFilterNode(context, {
      type: 'lowshelf',
      frequency: 320,
      gain: 0
    });

    this.midNode = new BiquadFilterNode(context, {
      type: 'peaking',
      Q: Math.SQRT1_2,
      frequency: 1000,
      gain: 0
    });

    this.trebleNode = new BiquadFilterNode(context, {
      type: 'highshelf',
      frequency: 3200,
      gain: 0
    });

    void buffer.then(decoded => {
      if (this.disposed) {
        return;
      }

      this.convolver.buffer = decoded;
    });

    this.processor = [
      this.convolver,
      this.makeUpGainNode,
      this.bassNode,
      this.midNode,
      this.trebleNode
    ];

    this.connectNodes(this.processor);
    this.applyDefaults();
  }

  updateConvolver(
    buffer: Promise<AudioBuffer>,
    gain: number,
    maxGain: number,
    id: string
  ) {
    this.id = id;
    this.convolver.disconnect();
    this.convolver.buffer = null;
    this.maxGain = maxGain;
    this.gain = gain;

    void buffer.then(decoded => {
      if (this.disposed) {
        return;
      }

      this.convolver.buffer = decoded;
      this.convolver.connect(this.makeUpGainNode);
    });
  }

  dispose() {
    super.dispose();

    this.convolver.buffer = null;
  }

  takeSnapshot() {
    const snapshot = super.takeSnapshot() as CabinetInfo;

    snapshot.params = {
      ...snapshot.params,
      bass: this.bassState(),
      mid: this.midState(),
      treble: this.trebleState(),
      gain: this.makeUpGainState()
    };

    return snapshot;
  }
}
