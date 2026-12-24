import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NgModule } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { CompressorSettings } from '@audio/effects/compressor';
import { Compressor } from '@audio/effects/compressor';
import { KnobModule } from '../knob/knob.component';
import { LargeSwitchModule } from '../large-switch/large-switch.component';
import { LedModule } from '../led/led.component';
import { PedalBaseComponent } from '../pedal-base.component';
import { StompboxModule } from '../stompbox/stompbox.component';

@Component({
  selector: 'jsr-lemon-squeeze',
  templateUrl: './lemon-squeeze.component.html',
  styleUrls: ['./lemon-squeeze.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LemonSqueezeComponent extends PedalBaseComponent<
  CompressorSettings,
  Compressor
> {
  params: CompressorSettings = {
    level: 0.6,
    attack: 0.15,
    ratio: 4,
    threshold: 0.6,
    active: false
  };

  // eslint-disable-next-line @typescript-eslint/no-useless-constructor -- Angular DI requires an explicit constructor per component class.
  constructor(manager: AudioContextManager) {
    super(manager);
  }

  protected createEffect(): Compressor {
    return new Compressor(this.manager.context, this.info.id, this.params);
  }
}

@NgModule({
  declarations: [LemonSqueezeComponent],
  bootstrap: [LemonSqueezeComponent],
  imports: [
    CommonModule,
    KnobModule,
    LargeSwitchModule,
    LedModule,
    StompboxModule
  ]
})
export class LemonSqueezeModule {}
