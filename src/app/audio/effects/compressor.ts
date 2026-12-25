import { signal } from '@angular/core';
import type { Active } from '@audio/interfaces/active.interface';
import { clamp, mapToMinMax } from '@audio/utils';
import type { AudioContext } from 'standardized-audio-context';
import { DynamicsCompressorNode, GainNode } from 'standardized-audio-context';
import type { EffectInfo } from './effect';
import { Effect } from './effect';

export interface CompressorSettings extends Active {
  level: number;
  attack: number;
  ratio: number;
  threshold: number;
}

interface CompressorInfo extends EffectInfo {
  params: CompressorSettings;
}

export class Compressor extends Effect<CompressorSettings> {
  private readonly levelState = signal(0);
  private readonly attackState = signal(0);
  private readonly ratioState = signal(0);
  private readonly thresholdState = signal(0);
  private compressor: DynamicsCompressorNode<AudioContext>;
  private levelNode: GainNode<AudioContext>;

  get level(): number {
    return this.levelState();
  }

  set level(value: number) {
    this.setLevelGain(value, this.levelNode, this.levelState);
  }

  get attack(): number {
    return this.attackState();
  }

  set attack(value: number) {
    const clamped = clamp(0, 1, value);
    this.attackState.set(clamped);

    const attack = mapToMinMax(clamped, 0.001, 1);
    this.compressor.attack.setValueAtTime(attack, this.currentTime);
  }

  get ratio(): number {
    return this.ratioState();
  }

  set ratio(value: number) {
    const ratio = clamp(1, 20, value);
    this.ratioState.set(ratio);

    this.compressor.ratio.setValueAtTime(ratio, this.currentTime);
  }

  get threshold(): number {
    return this.thresholdState();
  }

  set threshold(value: number) {
    const clamped = clamp(0, 1, value);
    this.thresholdState.set(clamped);

    const threshold = mapToMinMax(clamped, -60, 0);
    this.compressor.threshold.setValueAtTime(threshold, this.currentTime);
  }

  constructor(
    context: AudioContext,
    id: string,
    protected defaults: CompressorSettings
  ) {
    super(context, id);

    this.levelNode = new GainNode(context);
    this.compressor = new DynamicsCompressorNode(context, {
      knee: 30,
      release: 0.25
    });

    this.processor = [this.compressor, this.levelNode];

    this.connectNodes(this.processor);
    this.applyDefaults();
  }

  dispose() {
    super.dispose();
  }

  takeSnapshot() {
    const snapshot = super.takeSnapshot() as CompressorInfo;

    snapshot.params = {
      ...snapshot.params,
      level: this.levelState(),
      attack: this.attackState(),
      ratio: this.ratioState(),
      threshold: this.thresholdState()
    };

    return snapshot;
  }
}
