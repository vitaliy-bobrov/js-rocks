import { KnobComponent } from './knob/knob.component';
import { LedComponent } from './led/led.component';
import { PedalShellComponent } from './pedal-shell/pedal-shell.component';
import { PedalSwitchComponent } from './pedal-switch/pedal-switch.component';
import { SlideSwitchComponent } from './slide-switch/slide-switch.component';
import { SmallSwitchComponent } from './small-switch/small-switch.component';
import { ThreeKnobLayoutComponent } from './three-knob-layout/three-knob-layout.component';

export const PEDAL_UI_IMPORTS = [
  KnobComponent,
  LedComponent,
  PedalShellComponent,
  PedalSwitchComponent,
  SlideSwitchComponent,
  SmallSwitchComponent,
  ThreeKnobLayoutComponent
] as const;
