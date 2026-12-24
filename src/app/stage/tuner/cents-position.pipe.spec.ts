import { CentsPositionPipe } from './cents-position.pipe';

describe('CentsPositionPipe', () => {
  it('should return zero for null value', () => {
    const pipe = new CentsPositionPipe();

    const result = pipe.transform(null);

    expect(result).toBe('0');
  });

  it('should return zero for zero value', () => {
    const pipe = new CentsPositionPipe();

    const result = pipe.transform(0);

    expect(result).toBe('0');
  });

  it('should return zero when cents are within accurate threshold', () => {
    const pipe = new CentsPositionPipe();

    const positive = pipe.transform(3);
    const negative = pipe.transform(-3);

    expect(positive).toBe('0');
    expect(negative).toBe('0');
  });

  it('should return correct position for negative value', () => {
    const pipe = new CentsPositionPipe();

    const result = pipe.transform(-33);

    expect(result).toBe('-56px');
  });

  it('should return correct position for positive value', () => {
    const pipe = new CentsPositionPipe();

    const result = pipe.transform(12);

    expect(result).toBe('16px');
  });

  it('should return position at accuracy threshold boundary', () => {
    const pipe = new CentsPositionPipe();

    const positive = pipe.transform(4);
    const negative = pipe.transform(-4);

    expect(positive).toBe('8px');
    expect(negative).toBe('-8px');
  });
});
