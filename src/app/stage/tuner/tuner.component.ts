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
import { Tuner } from '@audio/effects/tuner/tuner';
import type { Active } from '@audio/interfaces/active.interface';
import { Subject } from 'rxjs';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PedalUiModule } from '../pedal-ui.module';
import { SevenSegmentLcdModule } from '../seven-segment-lcd/seven-segment-lcd.component';
import { CentsPositionPipe } from './cents-position.pipe';
import { PitchClassNamePipe } from './pitch-class-name.pipe';

@Component({
  selector: 'jsr-tuner',
  templateUrl: './tuner.component.html',
  styleUrls: ['./tuner.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TunerComponent
  implements OnInit, OnDestroy, PedalComponent<Active>
{
  @HostBinding('class.pedal')
  pedalClassName = true;

  @Output()
  remove = new EventEmitter<void>();

  destroy$ = new Subject<void>();

  info: PedalDescriptor;

  params: Active = {
    active: false
  };

  effect: Tuner;

  private readonly effectController: PedalEffectController;

  constructor(private manager: AudioContextManager) {
    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    this.effect = this.effectController.attach(
      new Tuner(this.manager.context, this.info.id, this.params)
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect, this.destroy$);
  }
}

@NgModule({
  declarations: [CentsPositionPipe, TunerComponent, PitchClassNamePipe],
  bootstrap: [TunerComponent],
  imports: [PedalUiModule, SevenSegmentLcdModule]
})
export class TunerModule {}
