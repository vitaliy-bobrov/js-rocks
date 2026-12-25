import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  inject,
  output
} from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { ChorusSettings } from '@audio/effects/chorus';
import { Chorus } from '@audio/effects/chorus';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PEDAL_UI_IMPORTS } from '../pedal-ui-imports';

@Component({
  selector: 'jsr-cool-chorus',
  templateUrl: './cool-chorus.component.html',
  styleUrls: ['./cool-chorus.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PEDAL_UI_IMPORTS]
})
export class CoolChorusComponent
  implements OnInit, OnDestroy, PedalComponent<ChorusSettings>
{
  private manager = inject(AudioContextManager);

  @HostBinding('class.pedal')
  pedalClassName = true;

  readonly remove = output();

  info: PedalDescriptor;

  params: ChorusSettings = {
    level: 0.5,
    eq: 0.5,
    rate: 4,
    depth: 60,
    feedback: 0.4,
    delay: 0.0045,
    active: false
  };

  effect: Chorus;

  private readonly effectController: PedalEffectController;

  constructor() {
    const manager = this.manager;

    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    this.effect = this.effectController.attach(
      new Chorus(this.manager.context, this.info.id, {
        ...this.params,
        type: 'sine'
      })
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect);
  }
}
