import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  HostBinding,
  NgModule,
  Output
} from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { MuffSettings } from '@audio/effects/muff';
import { Muff } from '@audio/effects/muff';
import { Subject } from 'rxjs';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PedalUiModule } from '../pedal-ui.module';

@Component({
  selector: 'jsr-massive-muff-pi',
  templateUrl: './massive-muff-pi.component.html',
  styleUrls: ['./massive-muff-pi.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MassiveMuffPiComponent
  implements OnInit, OnDestroy, PedalComponent<MuffSettings>
{
  @HostBinding('class.pedal')
  pedalClassName = true;

  @Output()
  remove = new EventEmitter<void>();

  destroy$ = new Subject<void>();

  info: PedalDescriptor;

  params: MuffSettings = {
    level: 0.5,
    sustain: 0.5,
    tone: 0.5,
    active: false
  };

  effect: Muff;

  private readonly effectController: PedalEffectController;

  constructor(private manager: AudioContextManager) {
    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    // Config based on Big Muff Pi analysis https://www.electrosmash.com/big-muff-pi-analysis.
    this.effect = this.effectController.attach(
      new Muff(this.manager.context, this.info.id, this.params, {
        curveType: 'arch',
        boost: 16.7,
        preFilterRange: [3.84, 1215.3],
        toneRange: [482.39, 1206.27],
        postFilterRanges: [55, 1780, 94, 1170]
      })
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect, this.destroy$);
  }
}

@NgModule({
  declarations: [MassiveMuffPiComponent],
  bootstrap: [MassiveMuffPiComponent],
  imports: [PedalUiModule]
})
export class MassiveMuffPiModule {}
