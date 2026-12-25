import type { ElementRef } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  viewChildren
} from '@angular/core';

export interface SwitchOption {
  label: string;
  value: string;
}

@Component({
  selector: 'jsr-slide-switch',
  host: {
    '[attr.tabindex]': '0',
    '(focus)': 'onFocus()',
    '(keyup.arrowup)': 'selectPrev()',
    '(keyup.arrowdown)': 'selectNext()'
  },
  templateUrl: './slide-switch.component.html',
  styleUrls: ['./slide-switch.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: []
})
export class SlideSwitchComponent {
  protected readonly options = input.required<SwitchOption[]>();

  protected readonly group = input.required<string>();

  protected readonly value = input<string>(undefined);

  readonly valueChanged = output<string>();

  readonly controls = viewChildren<ElementRef<HTMLLabelElement>>('control');

  onFocus() {
    const controls = this.controls();
    if (!controls.length) {
      return;
    }

    const index = this.selectedIndex();
    controls[index].nativeElement.focus();
  }

  selectPrev() {
    const currentIndex = this.selectedIndex();

    if (currentIndex > 0) {
      const value = this.options()[currentIndex - 1].value;
      this.valueChanged.emit(value);
    }
  }

  selectNext() {
    const currentIndex = this.selectedIndex();

    if (currentIndex < this.options().length - 1) {
      const value = this.options()[currentIndex + 1].value;
      this.valueChanged.emit(value);
    }
  }

  private selectedIndex() {
    return this.value()
      ? this.options().findIndex(option => option.value === this.value())
      : 0;
  }
}
