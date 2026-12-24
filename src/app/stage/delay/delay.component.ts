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
import type { DelaySettings } from '@audio/effects/delay';
import { Delay } from '@audio/effects/delay';
import { Subject } from 'rxjs';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PedalUiModule } from '../pedal-ui.module';

@Component({
  selector: 'jsr-delay',
  templateUrl: './delay.component.html',
  styleUrls: ['./delay.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DelayComponent
  implements OnInit, OnDestroy, PedalComponent<DelaySettings>
{
  @HostBinding('class.pedal')
  pedalClassName = true;

  @Output()
  remove = new EventEmitter<void>();

  destroy$ = new Subject<void>();

  info: PedalDescriptor;

  params: DelaySettings = {
    level: 0.5,
    time: 160,
    feedback: 45,
    active: false
  };

  effect: Delay;

  private readonly effectController: PedalEffectController;

  constructor(private manager: AudioContextManager) {
    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    this.effect = this.effectController.attach(
      new Delay(this.manager.context, this.info.id, {
        ...this.params,
        feedbackCutoff: 2200
      })
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect, this.destroy$);
  }
}

@NgModule({
  declarations: [DelayComponent],
  bootstrap: [DelayComponent],
  imports: [PedalUiModule]
})
export class DelayModule {}
