import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import type { AudioBuffer, AudioContext } from 'standardized-audio-context';

import { ConvolverService } from './convolver.service';

describe('ConvolverService', () => {
  let httpGet: jest.Mock;
  let service: ConvolverService;

  beforeEach(() => {
    httpGet = jest.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: HttpClient, useValue: { get: httpGet } }]
    });
    service = TestBed.inject(ConvolverService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should request an impulse response as an array buffer', async () => {
    const buffer = new ArrayBuffer(8);
    const decoded = { duration: 2 } as unknown as AudioBuffer;
    const context = {
      decodeAudioData: jest.fn(
        (
          _buffer: ArrayBuffer,
          success?: (decodedBuffer: AudioBuffer) => void
        ) => {
          success?.(decoded);
          return Promise.resolve(decoded);
        }
      )
    } as unknown as AudioContext;
    httpGet.mockReturnValue(of(buffer));

    const result = await service.loadIR(context, 'cabinet.wav');

    expect(httpGet).toHaveBeenCalledWith('assets/impulses/cabinet.wav', {
      responseType: 'arraybuffer'
    });
    expect(result).toBe(decoded);
  });

  it('should pass the response buffer to decodeAudioData', async () => {
    const buffer = new ArrayBuffer(16);
    const decoded = { duration: 1 } as unknown as AudioBuffer;
    const decodeAudioData = jest.fn(
      (
        _buffer: ArrayBuffer,
        success?: (decodedBuffer: AudioBuffer) => void
      ) => {
        success?.(decoded);
        return Promise.resolve(decoded);
      }
    );
    const context = { decodeAudioData } as unknown as AudioContext;
    httpGet.mockReturnValue(of(buffer));

    const result = await service.loadIR(context, 'room.wav');

    expect(decodeAudioData).toHaveBeenCalledWith(
      buffer,
      expect.any(Function),
      expect.any(Function)
    );
    expect(result).toBe(decoded);
  });

  it('should reject when decoding the impulse response fails', async () => {
    const error = new Error('Unable to decode impulse response');
    const buffer = new ArrayBuffer(8);
    const context = {
      decodeAudioData: jest.fn(
        (
          _buffer: ArrayBuffer,
          _success?: (decodedBuffer: AudioBuffer) => void,
          failure?: (reason: Error) => void
        ) => {
          failure?.(error);
          return Promise.resolve();
        }
      )
    } as unknown as AudioContext;
    httpGet.mockReturnValue(of(buffer));

    const promise = service.loadIR(context, 'broken.wav');

    await expect(promise).rejects.toThrow('Unable to decode impulse response');
  });

  it('should reject when the HTTP request fails', async () => {
    const context = {
      decodeAudioData: jest.fn()
    } as unknown as AudioContext;
    httpGet.mockReturnValue(throwError(() => new Error('Request failed')));

    const promise = service.loadIR(context, 'missing.wav');

    await expect(promise).rejects.toThrow('Request failed');
  });
});
