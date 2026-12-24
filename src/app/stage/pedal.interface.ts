import type { EventEmitter } from '@angular/core';
import type { Subject } from 'rxjs';

export interface PedalComponent<T> {
  destroy$: Subject<void>;
  params: T;
  info: PedalDescriptor;
  remove: EventEmitter<void>;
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
