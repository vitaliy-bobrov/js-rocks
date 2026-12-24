import type { AudioContextManager } from '@audio/audio-context-manager.service';
import type { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';
import { Subject } from 'rxjs';
import { createAudioContextManagerMock } from '../../testing/audio-context-manager.mock';
import { PedalEffectController } from './pedal-effect-controller';

describe('PedalEffectController', () => {
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  let controller: PedalEffectController;

  beforeEach(() => {
    manager = createAudioContextManagerMock();
    controller = new PedalEffectController(
      manager as unknown as AudioContextManager
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should add the effect to the manager and return it', () => {
    const effect = { toggleBypass: jest.fn() } as unknown as Effect<Active>;

    const attached = controller.attach(effect);

    expect(manager.addEffect).toHaveBeenCalledWith(effect);
    expect(attached).toBe(effect);
  });

  it('should complete the destroy subject and remove and dispose the effect', () => {
    const dispose = jest.fn();
    const effect = { dispose } as unknown as Effect<Active>;
    const destroy$ = new Subject<void>();
    const next = jest.fn();
    const complete = jest.fn();
    destroy$.subscribe({ next, complete });

    controller.detach(effect, destroy$);

    expect(next).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(manager.removeEffect).toHaveBeenCalledWith(effect);
    expect(dispose).toHaveBeenCalledTimes(1);
  });
});
