import { PitchClassNamePipe } from './pitch-class-name.pipe';

describe('PitchClassNamePipe', () => {
  it('should return false for both class names in null passed', () => {
    const pipe = new PitchClassNamePipe();

    const result = pipe.transform(null);

    expect(result).toEqual({
      accurate: false,
      inaccurate: false
    });
  });

  it('should return true for accurate cents', () => {
    const pipe = new PitchClassNamePipe();

    const result = pipe.transform(3);

    expect(result).toEqual({
      accurate: true,
      inaccurate: false
    });
  });

  it('should return true for inaccurate cents', () => {
    const pipe = new PitchClassNamePipe();

    const result = pipe.transform(10);

    expect(result).toEqual({
      accurate: false,
      inaccurate: true
    });
  });

  it('should return true for accurate negative cents', () => {
    const pipe = new PitchClassNamePipe();

    const result = pipe.transform(-2);

    expect(result).toEqual({
      accurate: true,
      inaccurate: false
    });
  });

  it('should return true for inaccurate negative cents', () => {
    const pipe = new PitchClassNamePipe();

    const result = pipe.transform(-33);

    expect(result).toEqual({
      accurate: false,
      inaccurate: true
    });
  });

  it('should treat threshold boundary as inaccurate', () => {
    const pipe = new PitchClassNamePipe();

    const positive = pipe.transform(5);
    const negative = pipe.transform(-5);

    expect(positive).toEqual({
      accurate: false,
      inaccurate: true
    });
    expect(negative).toEqual({
      accurate: false,
      inaccurate: true
    });
  });
});
