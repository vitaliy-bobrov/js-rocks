import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { KnobModule } from './knob/knob.component';
import { LedModule } from './led/led.component';
import { PedalShellModule } from './pedal-shell/pedal-shell.component';
import { PedalSwitchModule } from './pedal-switch/pedal-switch.component';
import { SmallSwitchModule } from './small-switch/small-switch.component';
import { ThreeKnobLayoutModule } from './three-knob-layout/three-knob-layout.component';

@NgModule({
  imports: [
    CommonModule,
    KnobModule,
    LedModule,
    PedalShellModule,
    PedalSwitchModule,
    SmallSwitchModule,
    ThreeKnobLayoutModule
  ],
  exports: [
    CommonModule,
    KnobModule,
    LedModule,
    PedalShellModule,
    PedalSwitchModule,
    SmallSwitchModule,
    ThreeKnobLayoutModule
  ]
})
export class PedalUiModule {}
