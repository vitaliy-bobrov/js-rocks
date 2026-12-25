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
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'jsr-large-switch',
  templateUrl: './large-switch.component.html',
  styleUrls: ['./large-switch.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon]
})
export class LargeSwitchComponent {
  @HostBinding('attr.tabindex')
  tabIndex = '0';

  readonly name = input('Effect');

  readonly model = input('JE-0');

  readonly active = input(false);

  readonly switch = output();

  readonly control = viewChild<ElementRef<HTMLButtonElement>>('control');

  @HostListener('focus')
  onFocus() {
    this.control().nativeElement.focus();
  }
}
