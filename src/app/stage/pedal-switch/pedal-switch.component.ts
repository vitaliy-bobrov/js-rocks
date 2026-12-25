import { Component, HostBinding, input } from '@angular/core';
import { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';
import { LargeSwitchComponent } from '../large-switch/large-switch.component';
import { PedalDescriptor } from '../pedal.interface';

@Component({
  selector: 'jsr-pedal-switch',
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
  imports: [LargeSwitchComponent]
})
export class PedalSwitchComponent {
  @HostBinding('class.switch')
  switchClass = true;

  readonly info = input<PedalDescriptor>(undefined);

  readonly effect = input<Effect<Active>>(undefined);

  readonly center = input(false);
}
