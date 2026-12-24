import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  NgModule,
  Output
} from '@angular/core';
import { StompboxModule } from '../stompbox/stompbox.component';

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
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PedalShellComponent {
  @Input()
  boss = true;

  @Output()
  remove = new EventEmitter<void>();
}

@NgModule({
  declarations: [PedalShellComponent],
  imports: [StompboxModule],
  exports: [PedalShellComponent]
})
export class PedalShellModule {}
