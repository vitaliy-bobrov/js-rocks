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
import type { ChorusSettings } from '@audio/effects/chorus';
import { Chorus } from '@audio/effects/chorus';
import { Subject } from 'rxjs';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PedalUiModule } from '../pedal-ui.module';

@Component({
  selector: 'jsr-cool-chorus',
  templateUrl: './cool-chorus.component.html',
  styleUrls: ['./cool-chorus.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CoolChorusComponent
  implements OnInit, OnDestroy, PedalComponent<ChorusSettings>
{
  @HostBinding('class.pedal')
  pedalClassName = true;

  @Output()
  remove = new EventEmitter<void>();

  destroy$ = new Subject<void>();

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

  constructor(private manager: AudioContextManager) {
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
    this.effectController.detach(this.effect, this.destroy$);
  }
}

@NgModule({
  declarations: [CoolChorusComponent],
  bootstrap: [CoolChorusComponent],
  imports: [PedalUiModule]
})
export class CoolChorusModule {}
