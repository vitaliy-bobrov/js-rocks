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

export interface WapData {
  url: string;
  symbol: string;
}

@Component({
  selector: 'jsr-wap-url-dialog',
  templateUrl: './wap-url-dialog.component.html',
  styleUrls: ['./wap-url-dialog.component.scss'],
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
export class WapUrlDialogComponent {
  dialogRef = inject<MatDialogRef<WapUrlDialogComponent>>(MatDialogRef);
  protected data = inject<WapData>(MAT_DIALOG_DATA);

  onCancel() {
    this.dialogRef.close();
  }
}
