import type { AudioContextManager } from '@audio/audio-context-manager.service';
import type { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';
import type { Subject } from 'rxjs';

export class PedalEffectController {
  constructor(private manager: AudioContextManager) {}

  attach<T extends Effect<Active>>(effect: T): T {
    this.manager.addEffect(effect);
    return effect;
  }

  detach<T extends Effect<Active>>(effect: T, destroy$: Subject<void>): void {
    destroy$.next();
    destroy$.complete();
    this.manager.removeEffect(effect);
    effect.dispose();
  }
}
