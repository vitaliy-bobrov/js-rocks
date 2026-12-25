import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  inject,
  output
} from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { DelaySettings } from '@audio/effects/delay';
import { Delay } from '@audio/effects/delay';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PEDAL_UI_IMPORTS } from '../pedal-ui-imports';

@Component({
  selector: 'jsr-delay',
  templateUrl: './delay.component.html',
  styleUrls: ['./delay.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PEDAL_UI_IMPORTS]
})
export class DelayComponent
  implements OnInit, OnDestroy, PedalComponent<DelaySettings>
{
  private manager = inject(AudioContextManager);

  @HostBinding('class.pedal')
  pedalClassName = true;

  readonly remove = output();

  info: PedalDescriptor;

  params: DelaySettings = {
    level: 0.5,
    time: 160,
    feedback: 45,
    active: false
  };

  effect: Delay;

  private readonly effectController: PedalEffectController;

  constructor() {
    const manager = this.manager;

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
    this.effectController.detach(this.effect);
  }
}
