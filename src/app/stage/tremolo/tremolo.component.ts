import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NgModule } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { TremoloSettings } from '@audio/effects/tremolo';
import { Tremolo } from '@audio/effects/tremolo';
import { KnobModule } from '../knob/knob.component';
import { LargeSwitchModule } from '../large-switch/large-switch.component';
import { LedModule } from '../led/led.component';
import { PedalBaseComponent } from '../pedal-base.component';
import { StompboxModule } from '../stompbox/stompbox.component';
import { ThreeKnobLayoutModule } from '../three-knob-layout/three-knob-layout.component';

@Component({
  selector: 'jsr-tremolo',
  templateUrl: './tremolo.component.html',
  styleUrls: ['./tremolo.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TremoloComponent extends PedalBaseComponent<
  TremoloSettings,
  Tremolo
> {
  params: TremoloSettings = {
    rate: 4.2,
    depth: 50,
    level: 0.5,
    wave: 0.5,
    active: false,
    type: 'trapezoid'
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
  declarations: [TremoloComponent],
  bootstrap: [TremoloComponent],
  imports: [
    CommonModule,
    KnobModule,
    LargeSwitchModule,
    LedModule,
    StompboxModule,
    ThreeKnobLayoutModule
  ]
})
export class TremoloModule {}
