import type { OutputEmitterRef } from '@angular/core';

export interface PedalComponent<T> {
  params: T;
  info: PedalDescriptor;
  remove: OutputEmitterRef<void>;
}

type EffectType =
  | 'Tuner'
  | 'Compressor'
  | 'Overdrive'
  | 'Distortion'
  | 'Fuzz'
  | 'Chorus'
  | 'Phaser'
  | 'Tremolo'
  | 'Delay'
  | 'Reverb';

export interface PedalDescriptor {
  id: string;
  brand?: string;
  name?: string;
  type?: EffectType;
  model?: string;
  url?: string;
  symbol?: string;
}
