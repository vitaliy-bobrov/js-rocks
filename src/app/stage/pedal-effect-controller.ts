import type { AudioContextManager } from '@audio/audio-context-manager.service';
import type { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';

export class PedalEffectController {
  constructor(private manager: AudioContextManager) {}

  attach<T extends Effect<Active>>(effect: T): T {
    this.manager.addEffect(effect);
    return effect;
  }

  detach<T extends Effect<Active>>(effect: T): void {
    this.manager.removeEffect(effect);
    effect.dispose();
  }
}
