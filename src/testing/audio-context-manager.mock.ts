import { signal } from '@angular/core';
import type { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';
import type { AudioIO } from '@audio/interfaces/audio-io.interface';
import { AudioContext } from 'standardized-audio-context';

export function createAudioContextManagerMock() {
  const context = new AudioContext();

  return {
    context,
    masterVolume: signal(1),
    activeInput: signal<string | null>(null),
    activeOutput: signal<string | null>(null),
    inputDevices: signal<AudioIO[]>([]),
    outputDevices: signal<AudioIO[]>([]),
    master: 1,
    addEffect: jest.fn<undefined, [Effect<Active>, boolean?]>(),
    removeEffect: jest.fn(),
    moveEffect: jest.fn(),
    plugLineIn: jest.fn().mockResolvedValue(undefined),
    unplugLineIn: jest.fn().mockResolvedValue(undefined),
    changeInputDevice: jest.fn().mockResolvedValue(undefined),
    changeOutputDevice: jest.fn().mockResolvedValue(undefined),
    addWapEffect: jest.fn(),
    takeSnapshot: jest.fn()
  };
}

export function getAddedEffect<T extends Effect<Active>>(
  manager: ReturnType<typeof createAudioContextManagerMock>
): T {
  const [call] = manager.addEffect.mock.calls;

  if (!call) {
    throw new Error('No effect was added.');
  }

  return call[0] as unknown as T;
}
