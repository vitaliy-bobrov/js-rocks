import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  inject,
  output
} from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { DistortionSettings } from '@audio/effects/distortion';
import { Distortion } from '@audio/effects/distortion';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PEDAL_UI_IMPORTS } from '../pedal-ui-imports';

@Component({
  selector: 'jsr-metal-area',
  templateUrl: './metal-area.component.html',
  styleUrls: ['./metal-area.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PEDAL_UI_IMPORTS]
})
export class MetalAreaComponent
  implements OnInit, OnDestroy, PedalComponent<DistortionSettings>
{
  private manager = inject(AudioContextManager);

  @HostBinding('class.pedal')
  pedalClassName = true;

  readonly remove = output();

  info: PedalDescriptor;

  params: DistortionSettings = {
    level: 0.5,
    distortion: 0.5,
    tone: 0.5,
    active: false
  };

  effect: Distortion;

  private readonly effectController: PedalEffectController;

  constructor() {
    const manager = this.manager;

    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    this.effect = this.effectController.attach(
      new Distortion(this.manager.context, this.info.id, this.params, {
        curveType: 'sustained',
        preFilterRange: [250, 7000],
        postFilter: 5000
      })
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect);
  }
}
