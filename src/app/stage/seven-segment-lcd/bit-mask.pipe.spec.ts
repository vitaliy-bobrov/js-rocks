import { BitMaskPipe } from './bit-mask.pipe';

describe('BitMaskPipe', () => {
  it('should return false for null and undefined', () => {
    const pipe = new BitMaskPipe();

    const nullResult = pipe.transform(null, null);
    const undefinedResult = pipe.transform(undefined, null);

    expect(nullResult).toBe(false);
    expect(undefinedResult).toBe(false);
  });

  it('should return true if bit is set', () => {
    const pipe = new BitMaskPipe();

    const first = pipe.transform(0b10101, 0b00100);
    const second = pipe.transform(0b00111011, 0b00000010);

    expect(first).toBe(true);
    expect(second).toBe(true);
  });

  it('should return false if bit is not set', () => {
    const pipe = new BitMaskPipe();

    const first = pipe.transform(0b10101, 0b01000);
    const second = pipe.transform(0b00111011, 0b00000100);

    expect(first).toBe(false);
    expect(second).toBe(false);
  });
});
