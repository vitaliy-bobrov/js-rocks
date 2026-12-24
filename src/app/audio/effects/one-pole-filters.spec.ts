import { onePoleHighpass, onePoleLowpass } from './one-pole-filters';

describe('onePoleLowpass', () => {
  it('calculates lowpass coefficients for a 1000 Hz cutoff', () => {
    const frequency = 1000;
    const sampleRate = 44100;

    const coefficients = onePoleLowpass(frequency, sampleRate);

    expect(coefficients.feedforward[0]).toBeCloseTo(0.1424758573, 9);
    expect(coefficients.feedforward[1]).toBe(0);
    expect(coefficients.feedback[0]).toBe(1);
    expect(coefficients.feedback[1]).toBeCloseTo(-0.8575241427, 9);
  });

  it('adapts coefficients to cutoff and sample rate', () => {
    const frequency = 100;
    const sampleRate = 48000;

    const coefficients = onePoleLowpass(frequency, sampleRate);

    expect(coefficients.feedforward[0]).toBeCloseTo(0.0130899694, 9);
    expect(coefficients.feedback[1]).toBeCloseTo(-0.9869100306, 9);
  });
});

describe('onePoleHighpass', () => {
  it('calculates highpass coefficients for a 1000 Hz cutoff', () => {
    const frequency = 1000;
    const sampleRate = 44100;

    const coefficients = onePoleHighpass(frequency, sampleRate);

    expect(coefficients.feedforward).toEqual([1, -1]);
    expect(coefficients.feedback[0]).toBe(1);
    expect(coefficients.feedback[1]).toBeCloseTo(-0.8575241427, 9);
  });

  it('adapts coefficients to cutoff and sample rate', () => {
    const frequency = 400;
    const sampleRate = 48000;

    const coefficients = onePoleHighpass(frequency, sampleRate);

    expect(coefficients.feedforward).toEqual([1, -1]);
    expect(coefficients.feedback[1]).toBeCloseTo(-0.9476401224, 9);
  });
});
