/**
 * Clamps value to provided min and max - min <= value <= max.
 */
export function clamp(min: number, max: number, value: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Maps value to min max range.
 */
export function mapToMinMax(value: number, min: number, max: number): number {
  return value * (max - min) + min;
}

/**
 * Gets value percentage from min max range.
 */
export function percentFromMinMax(
  value: number,
  min: number,
  max: number
): number {
  return (value - min) / (max - min);
}

/**
 * Rescales value exponentially.
 */
export function expScale(value: number): number {
  return Math.abs(value) ** 2;
}

/**
 * Converts milliseconds to seconds.
 */
export function toSeconds(value: number): number {
  return value > 0 ? value / 1000 : 0;
}

/**
 * Fast deep copy of a simple object.
 */
export function deepCopy<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

/**
 * Linear cross-fade.
 */
export function linearCrossFade(value: number): Readonly<[number, number]> {
  return [1 - value, value] as const;
}

/**
 * Calculates biquad filter center frequency for a given frequencies range.
 */
function calculateCenterFrequency(range: [number, number]): number {
  return Math.sqrt(range[0] * range[1]);
}

/**
 * Calculates center frequency and Q (quality) parameter for bandpass filter.
 */
export function calculateBandpass(range: [number, number]): {
  fc: number;
  q: number;
} {
  const fc = calculateCenterFrequency(range);
  const q = fc / (range[1] - range[0]);

  return { fc, q };
}

/**
 * Converts dB value to gain.
 */
export function dBToGain(value: number): number {
  return 10 ** (value / 20);
}
