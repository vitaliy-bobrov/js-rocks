import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';
import { LargeSwitchComponent } from '../large-switch/large-switch.component';
import { PedalDescriptor } from '../pedal.interface';

@Component({
  selector: 'jsr-pedal-switch',
  host: { class: 'switch' },
  template: `
    <jsr-large-switch
      [attr.center]="center() ? '' : null"
      [name]="info().name"
      [active]="effect().active"
      [model]="info().model"
      (switch)="effect().toggleBypass()"
    ></jsr-large-switch>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
      }

      jsr-large-switch {
        height: 100%;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LargeSwitchComponent]
})
export class PedalSwitchComponent {
  protected readonly info = input.required<PedalDescriptor>();

  protected readonly effect = input.required<Effect<Active>>();

  protected readonly center = input(false);
}
