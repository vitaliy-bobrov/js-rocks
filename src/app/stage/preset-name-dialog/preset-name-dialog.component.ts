import { CdkScrollable } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle
} from '@angular/material/dialog';
import { MatFormField, MatInput, MatLabel } from '@angular/material/input';
import { DialogActionsComponent } from '../dialog-actions/dialog-actions.component';

export interface DialogData {
  name: string;
}

@Component({
  selector: 'jsr-preset-name-dialog',
  templateUrl: './preset-name-dialog.component.html',
  styleUrls: ['./preset-name-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatDialogTitle,
    CdkScrollable,
    MatDialogContent,
    MatFormField,
    MatLabel,
    MatInput,
    FormsModule,
    DialogActionsComponent
  ]
})
export class PresetNameDialogComponent {
  dialogRef = inject<MatDialogRef<PresetNameDialogComponent>>(MatDialogRef);
  protected data = inject<DialogData>(MAT_DIALOG_DATA);

  onCancel() {
    this.dialogRef.close();
  }
}
