import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output
} from '@angular/core';
import { StompboxComponent } from '../stompbox/stompbox.component';

@Component({
  selector: 'jsr-pedal-shell',
  template: `
    <jsr-stompbox
      [attr.boss]="boss ? '' : null"
      (remove)="remove.emit()"
    >
      <ng-content></ng-content>
    </jsr-stompbox>
  `,
  styles: [
    `
      :host {
        display: contents;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StompboxComponent]
})
export class PedalShellComponent {
  @Input()
  boss = true;

  @Output()
  remove = new EventEmitter<void>();
}
