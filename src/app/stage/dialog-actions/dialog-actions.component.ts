import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output
} from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialogActions, MatDialogClose } from '@angular/material/dialog';

@Component({
  selector: 'jsr-dialog-actions',
  template: `
    <div mat-dialog-actions align="end">
      <button
        type="reset"
        mat-raised-button
        color="warn"
        (click)="cancelAction.emit()"
      >
        Cancel
      </button>
      <button
        type="button"
        mat-raised-button
        color="accent"
        [mat-dialog-close]="confirmData"
      >
        {{ confirmLabel }}
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogActions, MatButton, MatDialogClose]
})
export class DialogActionsComponent {
  @Input()
  confirmLabel = 'Save';

  @Input()
  confirmData: unknown;

  @Output()
  cancelAction = new EventEmitter<void>();
}
