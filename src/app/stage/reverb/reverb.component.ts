import { CommonModule } from '@angular/common';
import type { OnInit } from '@angular/core';
import { ChangeDetectionStrategy, Component, NgModule } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { ConvolverService } from '@audio/convolver.service';
import type { ReverbSettings } from '@audio/effects/reverb';
import { Reverb } from '@audio/effects/reverb';
import { KnobModule } from '../knob/knob.component';
import { LargeSwitchModule } from '../large-switch/large-switch.component';
import { LedModule } from '../led/led.component';
import { PedalBaseComponent } from '../pedal-base.component';
import type { SwitchOption } from '../slide-switch/slide-switch.component';
import { SlideSwitchModule } from '../slide-switch/slide-switch.component';
import { StompboxModule } from '../stompbox/stompbox.component';

interface ReverbConvolver extends SwitchOption {
  gain: number;
}

@Component({
  selector: 'jsr-reverb',
  templateUrl: './reverb.component.html',
  styleUrls: ['./reverb.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReverbComponent
  extends PedalBaseComponent<ReverbSettings, Reverb>
  implements OnInit
{
  params: ReverbSettings = {
    level: 0.6,
    tone: 0.75,
    time: 5,
    active: false,
    type: 'Hall'
  };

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
  selectedType = this.types[3];

  constructor(
    manager: AudioContextManager,
    private convolverService: ConvolverService
  ) {
    super(manager);
  }

  override ngOnInit(): void {
    this.selectedType = this.typeByLabel(this.params.type);
    super.ngOnInit();
  }

  protected createEffect(): Reverb {
    const buffer$ = this.convolverService.loadIR(
      this.manager.context,
      this.selectedType.value
    );
    return new Reverb(
      this.manager.context,
      this.info.id,
      buffer$,
      this.selectedType.gain,
      this.params
    );
  }

  switchType(path: string) {
    this.selectedType = this.typeByValue(path);
    const buffer$ = this.convolverService.loadIR(this.manager.context, path);
    this.effect.updateConvolver(
      buffer$,
      this.selectedType.gain,
      this.selectedType.label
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

@NgModule({
  declarations: [ReverbComponent],
  bootstrap: [ReverbComponent],
  imports: [
    CommonModule,
    KnobModule,
    LargeSwitchModule,
    LedModule,
    SlideSwitchModule,
    StompboxModule
  ]
})
export class ReverbModule {}
