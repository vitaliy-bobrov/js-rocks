import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output
} from '@angular/core';
import { MatMiniFabButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'jsr-stompbox',
  templateUrl: './stompbox.component.html',
  styleUrls: ['./stompbox.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatMiniFabButton, MatIcon]
})
export class StompboxComponent {
  @Output()
  remove = new EventEmitter<void>();
}
