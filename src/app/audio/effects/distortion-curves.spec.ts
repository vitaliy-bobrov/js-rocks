import type { CurveType } from './distortion-curves';
import { makeDistortionCurve } from './distortion-curves';

describe('makeDistortionCurve', () => {
  const expectedCurves: [CurveType, number[]][] = [
    ['blues', [-1, -1, 0, 1]],
    [
      'sunshine',
      [-0.8775823712348938, -0.8777682781219482, 0, 0.8777682781219482]
    ],
    ['driver', [-1, -0.9159733653068542, 0, 0.9159733653068542]],
    [
      'sustained',
      [-0.9640275835990906, -0.8799490332603455, 0, 0.888385534286499]
    ],
    ['arch', [-0.9872692823410034, -0.9745487570762634, 0, 0.9745487570762634]],
    ['cubic', [-1, -0.6875, 0, 0.6875]]
  ];

  it.each(expectedCurves)('creates the expected %s curve', (type, expected) => {
    const amount = 0.5;
    const n = 4;

    const curve = makeDistortionCurve(amount, n, type);

    expect(curve).toEqual(new Float32Array(expected));
  });

  it('uses a minimal drive for the arch curve when amount is zero', () => {
    const amount = 0;
    const n = 4;

    const curve = makeDistortionCurve(amount, n, 'arch');

    expect(curve).toEqual(
      new Float32Array([-0.5, -0.2951672375202179, 0, 0.2951672375202179])
    );
  });
});
