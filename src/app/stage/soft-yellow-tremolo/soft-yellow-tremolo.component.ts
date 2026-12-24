import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NgModule } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { TremoloSettings } from '@audio/effects/tremolo';
import { Tremolo } from '@audio/effects/tremolo';
import { KnobModule } from '../knob/knob.component';
import { LedModule } from '../led/led.component';
import { PedalBaseComponent } from '../pedal-base.component';
import { SmallSwitchModule } from '../small-switch/small-switch.component';
import { StompboxModule } from '../stompbox/stompbox.component';
import { ThreeKnobLayoutModule } from '../three-knob-layout/three-knob-layout.component';

@Component({
  selector: 'jsr-soft-yellow-tremolo',
  templateUrl: './soft-yellow-tremolo.component.html',
  styleUrls: ['./soft-yellow-tremolo.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SoftYellowTremoloComponent extends PedalBaseComponent<
  TremoloSettings,
  Tremolo
> {
  params: TremoloSettings = {
    level: 0.5,
    rate: 3,
    depth: 50,
    active: false,
    type: 'sine'
  };

  // eslint-disable-next-line @typescript-eslint/no-useless-constructor -- Angular DI requires an explicit constructor per component class.
  constructor(manager: AudioContextManager) {
    super(manager);
  }

  protected createEffect(): Tremolo {
    return new Tremolo(this.manager.context, this.info.id, this.params);
  }
}

@NgModule({
  declarations: [SoftYellowTremoloComponent],
  bootstrap: [SoftYellowTremoloComponent],
  imports: [
    CommonModule,
    KnobModule,
    SmallSwitchModule,
    LedModule,
    StompboxModule,
    ThreeKnobLayoutModule
  ]
})
export class SoftYellowTremoloModule {}
