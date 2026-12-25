import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild
} from '@angular/core';

import { LedComponent } from '../led/led.component';

@Component({
  selector: 'jsr-small-switch',
  host: { '[attr.tabindex]': '0', '(focus)': 'onFocus()' },
  templateUrl: './small-switch.component.html',
  styleUrls: ['./small-switch.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LedComponent]
})
export class SmallSwitchComponent {
  protected readonly active = input(false);

  protected readonly showLed = input(true);

  readonly switch = output();

  readonly control = viewChild<ElementRef<HTMLButtonElement>>('control');

  onFocus() {
    this.control().nativeElement.focus();
  }
}
