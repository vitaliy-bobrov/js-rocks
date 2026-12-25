import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'jsr-led',
  host: { '[class.active]': 'active()' },
  template: '',
  styleUrls: ['./led.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LedComponent {
  protected readonly active = input(false);
}
