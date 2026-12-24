import { PickByPropPipe } from './pick-by-prop.pipe';

describe('PickByPropPipe', () => {
  it('creates a pipe instance', () => {
    const pipe = new PickByPropPipe();

    const result = pipe.transform([], 'a', true);

    expect(pipe).toBeInstanceOf(PickByPropPipe);
    expect(result).toEqual([]);
  });

  it('returns the original value when items are missing', () => {
    const pipe = new PickByPropPipe();
    const items = null as unknown as { a: string }[];
    const expected = null as unknown as { a: string }[];

    const result = pipe.transform(items, 'a', 'value');

    expect(result).toBe(expected);
  });

  it('returns undefined when items are undefined', () => {
    const pipe = new PickByPropPipe();
    const items = undefined as unknown as { a: string }[];

    const result = pipe.transform(items, 'a', 'value');

    expect(result).toBeUndefined();
  });

  it('returns empty data for empty input', () => {
    const pipe = new PickByPropPipe();
    const data: string[] = [];

    const result = pipe.transform(data, 'a', true);

    expect(result).toHaveLength(0);
  });

  it('filters items by matching property value', () => {
    const pipe = new PickByPropPipe();
    const data = [
      { a: true, b: 'a', c: 2 },
      { a: false, b: 'd', c: 1 },
      { a: true, b: 'f', c: 2 }
    ];

    const result = pipe.transform(data, 'c', 2);

    expect(result).toEqual([
      { a: true, b: 'a', c: 2 },
      { a: true, b: 'f', c: 2 }
    ]);
  });

  it('does not mutate the source array', () => {
    const pipe = new PickByPropPipe();
    const data = [
      { a: true, c: 2 },
      { a: false, c: 1 }
    ];

    const result = pipe.transform(data, 'a', false);

    expect(result).toEqual([{ a: false, c: 1 }]);
    expect(data).toHaveLength(2);
    expect(result).not.toBe(data);
  });

  it('returns empty data when no value matches', () => {
    const pipe = new PickByPropPipe();
    const data = [
      { a: true, b: 'g', c: 3 },
      { a: false, b: 't', c: 6 },
      { a: true, b: 'f', c: 2 }
    ];

    const result = pipe.transform(data, 'b', 'w');

    expect(result).toEqual([]);
  });

  it('returns empty data when no property matches', () => {
    const pipe = new PickByPropPipe();
    const data = [
      { a: false, b: 't', c: 8 },
      { a: false, b: 'y', c: 9 },
      { a: true, b: 'f', c: 2 }
    ];

    const result = pipe.transform(data, 'd', 9);

    expect(result).toEqual([]);
  });

  it('uses strict equality for property values', () => {
    const pipe = new PickByPropPipe();
    const data = [{ a: 1 }, { a: '1' }, { a: true }];

    const result = pipe.transform(data, 'a', '1');

    expect(result).toEqual([{ a: '1' }]);
  });

  it('matches boolean false and undefined property values', () => {
    const pipe = new PickByPropPipe();
    const data = [{ a: false, b: 1 }, { a: true, b: 2 }, { b: 3 }];

    const falseResult = pipe.transform(data, 'a', false);
    const undefinedResult = pipe.transform(data, 'a', undefined);

    expect(falseResult).toEqual([{ a: false, b: 1 }]);
    expect(undefinedResult).toEqual([{ b: 3 }]);
  });
});
