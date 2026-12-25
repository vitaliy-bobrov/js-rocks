import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostBinding,
  HostListener,
  input,
  output,
  viewChild
} from '@angular/core';

import { LedComponent } from '../led/led.component';

@Component({
  selector: 'jsr-small-switch',
  templateUrl: './small-switch.component.html',
  styleUrls: ['./small-switch.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LedComponent]
})
export class SmallSwitchComponent {
  @HostBinding('attr.tabindex')
  tabIndex = '0';

  readonly active = input(false);

  readonly showLed = input(true);

  readonly switch = output();

  readonly control = viewChild<ElementRef<HTMLButtonElement>>('control');

  @HostListener('focus')
  onFocus() {
    this.control().nativeElement.focus();
  }
}
