import type { ElementRef } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  HostListener,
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
  templateUrl: './slide-switch.component.html',
  styleUrls: ['./slide-switch.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: []
})
export class SlideSwitchComponent {
  @HostBinding('attr.tabindex')
  tabIndex = '0';

  readonly options = input<SwitchOption[]>(undefined);

  readonly group = input<string>(undefined);

  readonly value = input<string>(undefined);

  readonly valueChanged = output<string>();

  readonly controls = viewChildren<ElementRef<HTMLLabelElement>>('control');

  @HostListener('focus')
  onFocus() {
    const controls = this.controls();
    if (!controls.length) {
      return;
    }

    const index = this.selectedIndex();
    controls[index].nativeElement.focus();
  }

  @HostListener('keyup.arrowup')
  selectPrev() {
    const currentIndex = this.selectedIndex();

    if (currentIndex > 0) {
      const value = this.options()[currentIndex - 1].value;
      this.valueChanged.emit(value);
    }
  }

  @HostListener('keyup.arrowdown')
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
