import { Component, output } from '@angular/core';
import { MatMiniFabButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'jsr-stompbox',
  templateUrl: './stompbox.component.html',
  styleUrls: ['./stompbox.component.scss'],
  imports: [MatMiniFabButton, MatIcon]
})
export class StompboxComponent {
  readonly remove = output();
}
