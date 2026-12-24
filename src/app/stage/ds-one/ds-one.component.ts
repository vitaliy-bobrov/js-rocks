import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NgModule } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { DistortionSettings } from '@audio/effects/distortion';
import { Distortion } from '@audio/effects/distortion';
import { KnobModule } from '../knob/knob.component';
import { LargeSwitchModule } from '../large-switch/large-switch.component';
import { LedModule } from '../led/led.component';
import { PedalBaseComponent } from '../pedal-base.component';
import { StompboxModule } from '../stompbox/stompbox.component';
import { ThreeKnobLayoutModule } from '../three-knob-layout/three-knob-layout.component';

@Component({
  selector: 'jsr-ds-one',
  templateUrl: './ds-one.component.html',
  styleUrls: ['./ds-one.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DsOneComponent extends PedalBaseComponent<
  DistortionSettings,
  Distortion
> {
  params: DistortionSettings = {
    level: 0.5,
    distortion: 0.5,
    tone: 0.5,
    active: false
  };

  // eslint-disable-next-line @typescript-eslint/no-useless-constructor -- Angular DI requires an explicit constructor per component class.
  constructor(manager: AudioContextManager) {
    super(manager);
  }

  protected createEffect(): Distortion {
    // Config based on Boss DS-1 analysis https://www.electrosmash.com/boss-ds1-analysis.
    return new Distortion(this.manager.context, this.info.id, this.params, {
      curveType: 'sunshine',
      preFilterRange: [33, 5000],
      toneControlType: 'mixed',
      toneRange: [234, 1063],
      postFilter: 8000
    });
  }
}

@NgModule({
  declarations: [DsOneComponent],
  bootstrap: [DsOneComponent],
  imports: [
    CommonModule,
    KnobModule,
    LargeSwitchModule,
    LedModule,
    StompboxModule,
    ThreeKnobLayoutModule
  ]
})
export class DsOneModule {}
