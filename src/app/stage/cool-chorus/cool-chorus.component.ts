import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NgModule } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { ChorusSettings } from '@audio/effects/chorus';
import { Chorus } from '@audio/effects/chorus';
import { KnobModule } from '../knob/knob.component';
import { LargeSwitchModule } from '../large-switch/large-switch.component';
import { LedModule } from '../led/led.component';
import { PedalBaseComponent } from '../pedal-base.component';
import { StompboxModule } from '../stompbox/stompbox.component';

@Component({
  selector: 'jsr-cool-chorus',
  templateUrl: './cool-chorus.component.html',
  styleUrls: ['./cool-chorus.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CoolChorusComponent extends PedalBaseComponent<
  ChorusSettings,
  Chorus
> {
  params: ChorusSettings = {
    level: 0.5,
    eq: 0.5,
    rate: 4,
    depth: 60,
    feedback: 0.4,
    delay: 0.0045,
    active: false
  };

  // eslint-disable-next-line @typescript-eslint/no-useless-constructor -- Angular DI requires an explicit constructor per component class.
  constructor(manager: AudioContextManager) {
    super(manager);
  }

  protected createEffect(): Chorus {
    return new Chorus(this.manager.context, this.info.id, {
      ...this.params,
      type: 'sine'
    });
  }
}

@NgModule({
  declarations: [CoolChorusComponent],
  bootstrap: [CoolChorusComponent],
  imports: [
    CommonModule,
    KnobModule,
    LargeSwitchModule,
    LedModule,
    StompboxModule
  ]
})
export class CoolChorusModule {}
