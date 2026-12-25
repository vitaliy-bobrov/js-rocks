import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  inject,
  output
} from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { TremoloSettings } from '@audio/effects/tremolo';
import { Tremolo } from '@audio/effects/tremolo';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PEDAL_UI_IMPORTS } from '../pedal-ui-imports';

@Component({
  selector: 'jsr-soft-yellow-tremolo',
  templateUrl: './soft-yellow-tremolo.component.html',
  styleUrls: ['./soft-yellow-tremolo.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PEDAL_UI_IMPORTS]
})
export class SoftYellowTremoloComponent
  implements OnInit, OnDestroy, PedalComponent<TremoloSettings>
{
  private manager = inject(AudioContextManager);

  @HostBinding('class.pedal')
  pedalClassName = true;

  readonly remove = output();

  info: PedalDescriptor;

  params: TremoloSettings = {
    level: 0.5,
    rate: 3,
    depth: 50,
    active: false,
    type: 'sine'
  };

  effect: Tremolo;

  private readonly effectController: PedalEffectController;

  constructor() {
    const manager = this.manager;

    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    this.effect = this.effectController.attach(
      new Tremolo(this.manager.context, this.info.id, this.params)
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect);
  }
}
