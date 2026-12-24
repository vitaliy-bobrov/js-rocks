import type { AudioIO } from '@audio/interfaces/audio-io.interface';
import { of } from 'rxjs';
import { AudioContext } from 'standardized-audio-context';

export function createAudioContextManagerMock() {
  const context = new AudioContext();

  return {
    context,
    master$: of(1),
    input$: of(null),
    output$: of(null),
    inputDevices: [] as AudioIO[],
    outputDevices: [] as AudioIO[],
    master: 1,
    addEffect: jest.fn(),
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
