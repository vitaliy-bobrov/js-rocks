import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NgModule } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { PhaserSettings } from '@audio/effects/phaser';
import { Phaser } from '@audio/effects/phaser';
import { KnobModule } from '../knob/knob.component';
import { PedalBaseComponent } from '../pedal-base.component';
import { SmallSwitchModule } from '../small-switch/small-switch.component';
import { StompboxModule } from '../stompbox/stompbox.component';

@Component({
  selector: 'jsr-phase-pi-by-two',
  templateUrl: './phase-pi-by-two.component.html',
  styleUrls: ['./phase-pi-by-two.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PhasePiByTwoComponent extends PedalBaseComponent<
  PhaserSettings,
  Phaser
> {
  params: PhaserSettings = {
    level: 0.5,
    depth: 1,
    rate: 1.9,
    active: false
  };

  // eslint-disable-next-line @typescript-eslint/no-useless-constructor -- Angular DI requires an explicit constructor per component class.
  constructor(manager: AudioContextManager) {
    super(manager);
  }

  protected createEffect(): Phaser {
    // Config based on Phase 90 analysis https://www.electrosmash.com/mxr-phase90.
    return new Phaser(this.manager.context, this.info.id, {
      ...this.params,
      stages: 4,
      minFrequency: 340.8,
      maxFrequency: 1160.2,
      type: 'triangle'
    });
  }
}

@NgModule({
  declarations: [PhasePiByTwoComponent],
  bootstrap: [PhasePiByTwoComponent],
  imports: [CommonModule, KnobModule, SmallSwitchModule, StompboxModule]
})
export class PhasePiByTwoModule {}
