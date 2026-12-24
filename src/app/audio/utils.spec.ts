import {
  calculateBandpass,
  clamp,
  dBToGain,
  deepCopy,
  expScale,
  linearCrossFade,
  mapToMinMax,
  percentFromMinMax,
  toSeconds
} from './utils';

describe('clamp', () => {
  it('should clamp a value to a positive range', () => {
    const input = 1.5;

    const result = clamp(0, 1, input);

    expect(result).toBe(1);
  });

  it('should return a value inside the range unchanged', () => {
    const input = 0.5;

    const result = clamp(0, 1, input);

    expect(result).toBe(0.5);
  });

  it('should clamp a value to a negative range', () => {
    const lowInput = -60;
    const highInput = -8;

    const lowResult = clamp(-50, -10, lowInput);
    const highResult = clamp(-50, -10, highInput);

    expect(lowResult).toBe(-50);
    expect(highResult).toBe(-10);
  });

  it('should return a value inside a negative range unchanged', () => {
    const input = -25;

    const result = clamp(-50, -10, input);

    expect(result).toBe(-25);
  });

  it('should clamp a value to a mixed range', () => {
    const lowInput = -10;
    const highInput = 12;

    const lowResult = clamp(-5, 5, lowInput);
    const highResult = clamp(-5, 5, highInput);

    expect(lowResult).toBe(-5);
    expect(highResult).toBe(5);
  });

  it('should return a value inside a mixed range unchanged', () => {
    const input = 2;

    const result = clamp(-5, 5, input);

    expect(result).toBe(2);
  });
});

describe('mapToMinMax', () => {
  it('should map a value to a positive range', () => {
    const result = mapToMinMax(0.1, 0, 10);

    expect(result).toBe(1);
  });

  it('should map zero to the minimum of a positive range', () => {
    const result = mapToMinMax(0, 0, 10);

    expect(result).toBe(0);
  });

  it('should map a value to a negative range', () => {
    const result = mapToMinMax(0.5, -50, -10);

    expect(result).toBe(-30);
  });

  it('should map a value to a mixed range', () => {
    const middleResult = mapToMinMax(0.3, -5, 5);
    const maxResult = mapToMinMax(1, -5, 5);

    expect(middleResult).toBe(-2);
    expect(maxResult).toBe(5);
  });
});

describe('percentFromMinMax', () => {
  it('should give a percentage for a positive range', () => {
    const result = percentFromMinMax(0.1, 0, 10);

    expect(result).toBe(0.01);
  });

  it('should give zero for the minimum of a positive range', () => {
    const result = percentFromMinMax(0, 0, 10);

    expect(result).toBe(0);
  });

  it('should give a percentage for a negative range', () => {
    const highResult = percentFromMinMax(-15, -50, -10);
    const lowResult = percentFromMinMax(-45, -50, -10);

    expect(highResult).toBe(0.875);
    expect(lowResult).toBe(0.125);
  });

  it('should give a percentage for a mixed range', () => {
    const middleResult = percentFromMinMax(0.3, -5, 5);
    const upperResult = percentFromMinMax(1, -5, 5);

    expect(middleResult).toBe(0.53);
    expect(upperResult).toBe(0.6);
  });
});

describe('expScale', () => {
  it('should square a positive value', () => {
    const result = expScale(3);

    expect(result).toBe(9);
  });

  it('should square the absolute value of a negative value', () => {
    const result = expScale(-4);

    expect(result).toBe(16);
  });

  it('should square a fractional value', () => {
    const result = expScale(0.5);

    expect(result).toBe(0.25);
  });
});

describe('toSeconds', () => {
  it('should convert positive milliseconds to seconds', () => {
    const result = toSeconds(2500);

    expect(result).toBe(2.5);
  });

  it('should return zero for zero milliseconds', () => {
    const result = toSeconds(0);

    expect(result).toBe(0);
  });

  it('should return zero for negative milliseconds', () => {
    const result = toSeconds(-100);

    expect(result).toBe(0);
  });
});

describe('deepCopy', () => {
  it('should copy nested objects into a new reference', () => {
    const original = { nested: { value: 1 }, list: [1, 2] };

    const copy = deepCopy(original);

    expect(copy).toEqual(original);
    expect(copy).not.toBe(original);
    expect(copy.nested).not.toBe(original.nested);
    expect(copy.list).not.toBe(original.list);
  });

  it('should isolate the copy from mutations of the original', () => {
    const original = { nested: { value: 1 } };
    const copy = deepCopy(original);

    original.nested.value = 2;

    expect(copy.nested.value).toBe(1);
  });
});

describe('linearCrossFade', () => {
  it('should return complementary gains for a middle value', () => {
    const result = linearCrossFade(0.25);

    expect(result).toEqual([0.75, 0.25]);
  });

  it('should return full dry and zero wet gain at zero', () => {
    const result = linearCrossFade(0);

    expect(result).toEqual([1, 0]);
  });

  it('should return zero dry and full wet gain at one', () => {
    const result = linearCrossFade(1);

    expect(result).toEqual([0, 1]);
  });
});

describe('calculateBandpass', () => {
  it('should calculate center frequency and quality from a frequency range', () => {
    const result = calculateBandpass([100, 400]);

    expect(result.fc).toBe(200);
    expect(result.q).toBeCloseTo(2 / 3, 10);
  });

  it('should calculate bandpass values for an asymmetric range', () => {
    const result = calculateBandpass([200, 800]);

    expect(result.fc).toBe(400);
    expect(result.q).toBeCloseTo(2 / 3, 10);
  });
});

describe('dBToGain', () => {
  it('should return unity gain for zero decibels', () => {
    const result = dBToGain(0);

    expect(result).toBe(1);
  });

  it('should convert positive decibels to gain', () => {
    const result = dBToGain(20);

    expect(result).toBeCloseTo(10, 10);
  });

  it('should convert negative decibels to gain', () => {
    const result = dBToGain(-20);

    expect(result).toBeCloseTo(0.1, 10);
  });

  it('should convert fractional decibels to gain', () => {
    const result = dBToGain(6);

    expect(result).toBeCloseTo(1.9952623149688795, 10);
  });
});
