import type { LoadablePedalLoader } from './lazy-pedal/lazy-pedal.component';

export const pedalLoaders: Record<string, LoadablePedalLoader> = {
  'jbd-2': () =>
    import('./blues-driver/blues-driver.component').then(
      m => m.BluesDriverComponent
    ),
  'jch-1': () =>
    import('./cool-chorus/cool-chorus.component').then(
      m => m.CoolChorusComponent
    ),
  'js-phase-pi-by-2': () =>
    import('./phase-pi-by-two/phase-pi-by-two.component').then(
      m => m.PhasePiByTwoComponent
    ),
  'jdm-2': () => import('./delay/delay.component').then(m => m.DelayComponent),
  'jds-1': () =>
    import('./ds-one/ds-one.component').then(m => m.DsOneComponent),
  'jcp-1': () =>
    import('./lemon-squeeze/lemon-squeeze.component').then(
      m => m.LemonSqueezeComponent
    ),
  'js-bmf': () =>
    import('./massive-muff-pi/massive-muff-pi.component').then(
      m => m.MassiveMuffPiComponent
    ),
  'jmt-2': () =>
    import('./metal-area/metal-area.component').then(m => m.MetalAreaComponent),
  'jod-3': () =>
    import('./overdrive/overdrive.component').then(m => m.OverdriveComponent),
  'jrv-6': () =>
    import('./reverb/reverb.component').then(m => m.ReverbComponent),
  'jtr-2': () =>
    import('./tremolo/tremolo.component').then(m => m.TremoloComponent),
  'soft-yellow-tremolo': () =>
    import('./soft-yellow-tremolo/soft-yellow-tremolo.component').then(
      m => m.SoftYellowTremoloComponent
    ),
  'jtu-3': () => import('./tuner/tuner.component').then(m => m.TunerComponent),
  wap: () =>
    import('./dynamic-pedal/dynamic-pedal.component').then(
      m => m.DynamicPedalComponent
    )
};
