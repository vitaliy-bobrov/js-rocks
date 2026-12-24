import { ValueLabelPipe } from './value-label.pipe';

describe('ValueLabelPipe', () => {
  it('should transform value without units and sign', () => {
    const pipe = new ValueLabelPipe();

    const result = pipe.transform(15);

    expect(result).toBe('15');
  });

  it('should transform value with units', () => {
    const pipe = new ValueLabelPipe();

    const positive = pipe.transform(12, 'dB');
    const negative = pipe.transform(-8, 'dB');

    expect(positive).toBe('12 dB');
    expect(negative).toBe('-8 dB');
  });

  it('should transform value with units and sign', () => {
    const pipe = new ValueLabelPipe();

    const negative = pipe.transform(-33, 'deg', true);
    const positive = pipe.transform(21, 'dB', true);

    expect(negative).toBe('-33 deg');
    expect(positive).toBe('+21 dB');
  });

  it('should transform value with sign', () => {
    const pipe = new ValueLabelPipe();

    const positive = pipe.transform(11, null, true);
    const zero = pipe.transform(0, null, true);
    const negative = pipe.transform(-2, null, true);

    expect(positive).toBe('+11');
    expect(zero).toBe('0');
    expect(negative).toBe('-2');
  });
});
