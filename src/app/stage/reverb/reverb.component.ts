import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  inject,
  output,
  signal
} from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { ConvolverService } from '@audio/convolver.service';
import type { ReverbSettings } from '@audio/effects/reverb';
import { Reverb } from '@audio/effects/reverb';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PEDAL_UI_IMPORTS } from '../pedal-ui-imports';
import type { SwitchOption } from '../slide-switch/slide-switch.component';

interface ReverbConvolver extends SwitchOption {
  gain: number;
}

@Component({
  selector: 'jsr-reverb',
  templateUrl: './reverb.component.html',
  styleUrls: ['./reverb.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PEDAL_UI_IMPORTS]
})
export class ReverbComponent
  implements OnInit, OnDestroy, PedalComponent<ReverbSettings>
{
  private manager = inject(AudioContextManager);
  private convolverService = inject(ConvolverService);

  @HostBinding('class.pedal')
  pedalClassName = true;

  readonly remove = output();

  info: PedalDescriptor;

  params: ReverbSettings = {
    level: 0.6,
    tone: 0.75,
    time: 5,
    active: false,
    type: 'Hall'
  };

  effect: Reverb;

  types: ReverbConvolver[] = [
    {
      label: 'Spring',
      value: 'reverb/spring.wav',
      gain: 8
    },
    {
      label: 'Plate',
      value: 'reverb/plate.wav',
      gain: 5
    },
    {
      label: 'Hall',
      value: 'reverb/hall.wav',
      gain: 3
    },
    {
      label: 'Room',
      value: 'reverb/room.wav',
      gain: 5
    },
    {
      label: 'Space',
      value: 'reverb/space.wav',
      gain: 6
    }
  ];
  readonly selectedType = signal(this.types[3]);
  private readonly effectController: PedalEffectController;

  constructor() {
    const manager = this.manager;

    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    this.selectedType.set(this.typeByLabel(this.params.type));
    const buffer = this.convolverService.loadIR(
      this.manager.context,
      this.selectedType().value
    );
    this.effect = this.effectController.attach(
      new Reverb(
        this.manager.context,
        this.info.id,
        buffer,
        this.selectedType().gain,
        this.params
      )
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect);
  }

  switchType(path: string) {
    this.selectedType.set(this.typeByValue(path));
    const buffer = this.convolverService.loadIR(this.manager.context, path);
    this.effect.updateConvolver(
      buffer,
      this.selectedType().gain,
      this.selectedType().label
    );
  }

  private typeByLabel(label: string) {
    const item = this.types.find(type => type.label === label);
    return item || this.types[2];
  }

  private typeByValue(value: string) {
    const item = this.types.find(type => type.value === value);
    return item || this.types[2];
  }
}
