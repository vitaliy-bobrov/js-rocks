import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  input
} from '@angular/core';

@Component({
  selector: 'jsr-led',
  template: '',
  styleUrls: ['./led.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LedComponent {
  readonly active = input(false);

  @HostBinding('class.active')
  get isActive(): boolean {
    return this.active();
  }
}
