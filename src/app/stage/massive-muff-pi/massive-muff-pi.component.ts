import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, NgModule } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { MuffSettings } from '@audio/effects/muff';
import { Muff } from '@audio/effects/muff';
import { KnobModule } from '../knob/knob.component';
import { PedalBaseComponent } from '../pedal-base.component';
import { SmallSwitchModule } from '../small-switch/small-switch.component';
import { StompboxModule } from '../stompbox/stompbox.component';

@Component({
  selector: 'jsr-massive-muff-pi',
  templateUrl: './massive-muff-pi.component.html',
  styleUrls: ['./massive-muff-pi.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MassiveMuffPiComponent extends PedalBaseComponent<
  MuffSettings,
  Muff
> {
  params: MuffSettings = {
    level: 0.5,
    sustain: 0.5,
    tone: 0.5,
    active: false
  };

  // eslint-disable-next-line @typescript-eslint/no-useless-constructor -- Angular DI requires an explicit constructor per component class.
  constructor(manager: AudioContextManager) {
    super(manager);
  }

  protected createEffect(): Muff {
    // Config based on Big Muff Pi analysis https://www.electrosmash.com/big-muff-pi-analysis.
    return new Muff(this.manager.context, this.info.id, this.params, {
      curveType: 'arch',
      boost: 16.7,
      preFilterRange: [3.84, 1215.3],
      toneRange: [482.39, 1206.27],
      postFilterRanges: [55, 1780, 94, 1170]
    });
  }
}

@NgModule({
  declarations: [MassiveMuffPiComponent],
  bootstrap: [MassiveMuffPiComponent],
  imports: [CommonModule, KnobModule, SmallSwitchModule, StompboxModule]
})
export class MassiveMuffPiModule {}
