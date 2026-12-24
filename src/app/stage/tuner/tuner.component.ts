import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NgModule } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Tuner } from '@audio/effects/tuner/tuner';
import type { Active } from '@audio/interfaces/active.interface';
import { KnobModule } from '../knob/knob.component';
import { LargeSwitchModule } from '../large-switch/large-switch.component';
import { LedModule } from '../led/led.component';
import { PedalBaseComponent } from '../pedal-base.component';
import { SevenSegmentLcdModule } from '../seven-segment-lcd/seven-segment-lcd.component';
import { StompboxModule } from '../stompbox/stompbox.component';
import { CentsPositionPipe } from './cents-position.pipe';
import { PitchClassNamePipe } from './pitch-class-name.pipe';

@Component({
  selector: 'jsr-tuner',
  templateUrl: './tuner.component.html',
  styleUrls: ['./tuner.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TunerComponent extends PedalBaseComponent<Active, Tuner> {
  params: Active = {
    active: false
  };

  // eslint-disable-next-line @typescript-eslint/no-useless-constructor -- Angular DI requires an explicit constructor per component class.
  constructor(manager: AudioContextManager) {
    super(manager);
  }

  protected createEffect(): Tuner {
    return new Tuner(this.manager.context, this.info.id, this.params);
  }
}

@NgModule({
  declarations: [CentsPositionPipe, TunerComponent, PitchClassNamePipe],
  bootstrap: [TunerComponent],
  imports: [
    CommonModule,
    KnobModule,
    LargeSwitchModule,
    LedModule,
    SevenSegmentLcdModule,
    StompboxModule
  ]
})
export class TunerModule {}
