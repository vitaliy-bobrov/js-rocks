import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild
} from '@angular/core';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'jsr-large-switch',
  host: { '[attr.tabindex]': '0', '(focus)': 'onFocus()' },
  templateUrl: './large-switch.component.html',
  styleUrls: ['./large-switch.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon]
})
export class LargeSwitchComponent {
  protected readonly name = input('Effect');

  protected readonly model = input('JE-0');

  protected readonly active = input(false);

  readonly switch = output();

  readonly control = viewChild<ElementRef<HTMLButtonElement>>('control');

  onFocus() {
    this.control().nativeElement.focus();
  }
}
