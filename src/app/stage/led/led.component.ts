import { Component, input } from '@angular/core';

@Component({
  selector: 'jsr-led',
  host: { '[class.active]': 'active()' },
  template: '',
  styleUrls: ['./led.component.scss']
})
export class LedComponent {
  protected readonly active = input(false);
}
