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
import type { TremoloSettings } from '@audio/effects/tremolo';
import { Tremolo } from '@audio/effects/tremolo';
import { Subject } from 'rxjs';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PedalUiModule } from '../pedal-ui.module';

@Component({
  selector: 'jsr-tremolo',
  templateUrl: './tremolo.component.html',
  styleUrls: ['./tremolo.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TremoloComponent
  implements OnInit, OnDestroy, PedalComponent<TremoloSettings>
{
  @HostBinding('class.pedal')
  pedalClassName = true;

  @Output()
  remove = new EventEmitter<void>();

  destroy$ = new Subject<void>();

  info: PedalDescriptor;

  params: TremoloSettings = {
    rate: 4.2,
    depth: 50,
    level: 0.5,
    wave: 0.5,
    active: false,
    type: 'trapezoid'
  };

  effect: Tremolo;

  private readonly effectController: PedalEffectController;

  constructor(private manager: AudioContextManager) {
    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    this.effect = this.effectController.attach(
      new Tremolo(this.manager.context, this.info.id, this.params)
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect, this.destroy$);
  }
}

@NgModule({
  declarations: [TremoloComponent],
  bootstrap: [TremoloComponent],
  imports: [PedalUiModule]
})
export class TremoloModule {}
