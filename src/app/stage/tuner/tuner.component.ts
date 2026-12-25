import { NgClass } from '@angular/common';
import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  inject,
  output
} from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Tuner } from '@audio/effects/tuner/tuner';
import type { Active } from '@audio/interfaces/active.interface';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PEDAL_UI_IMPORTS } from '../pedal-ui-imports';
import { SevenSegmentLcdComponent } from '../seven-segment-lcd/seven-segment-lcd.component';
import { CentsPositionPipe } from './cents-position.pipe';
import { PitchClassNamePipe } from './pitch-class-name.pipe';

@Component({
  selector: 'jsr-tuner',
  templateUrl: './tuner.component.html',
  styleUrls: ['./tuner.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PEDAL_UI_IMPORTS,
    NgClass,
    SevenSegmentLcdComponent,
    CentsPositionPipe,
    PitchClassNamePipe
  ]
})
export class TunerComponent
  implements OnInit, OnDestroy, PedalComponent<Active>
{
  private manager = inject(AudioContextManager);

  @HostBinding('class.pedal')
  pedalClassName = true;

  readonly remove = output();

  info: PedalDescriptor;

  params: Active = {
    active: false
  };

  effect: Tuner;

  private readonly effectController: PedalEffectController;

  constructor() {
    const manager = this.manager;

    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    this.effect = this.effectController.attach(
      new Tuner(this.manager.context, this.info.id, this.params)
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect);
  }
}
