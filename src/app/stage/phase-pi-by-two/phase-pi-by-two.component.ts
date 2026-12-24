import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  HostBinding,
  Output
} from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { PhaserSettings } from '@audio/effects/phaser';
import { Phaser } from '@audio/effects/phaser';
import { Subject } from 'rxjs';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { PedalEffectController } from '../pedal-effect-controller';
import { PEDAL_UI_IMPORTS } from '../pedal-ui-imports';

@Component({
  selector: 'jsr-phase-pi-by-two',
  templateUrl: './phase-pi-by-two.component.html',
  styleUrls: ['./phase-pi-by-two.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PEDAL_UI_IMPORTS]
})
export class PhasePiByTwoComponent
  implements OnInit, OnDestroy, PedalComponent<PhaserSettings>
{
  @HostBinding('class.pedal')
  pedalClassName = true;

  @Output()
  remove = new EventEmitter<void>();

  destroy$ = new Subject<void>();

  info: PedalDescriptor;

  params: PhaserSettings = {
    level: 0.5,
    depth: 1,
    rate: 1.9,
    active: false
  };

  effect: Phaser;

  private readonly effectController: PedalEffectController;

  constructor(private manager: AudioContextManager) {
    this.effectController = new PedalEffectController(manager);
  }

  ngOnInit(): void {
    // Config based on Phase 90 analysis https://www.electrosmash.com/mxr-phase90.
    this.effect = this.effectController.attach(
      new Phaser(this.manager.context, this.info.id, {
        ...this.params,
        stages: 4,
        minFrequency: 340.8,
        maxFrequency: 1160.2,
        type: 'triangle'
      })
    );
  }

  ngOnDestroy(): void {
    this.effectController.detach(this.effect, this.destroy$);
  }
}
