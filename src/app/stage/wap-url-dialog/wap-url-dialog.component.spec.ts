import { A11yModule } from '@angular/cdk/a11y';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { DialogActionsModule } from '../dialog-actions/dialog-actions.component';
import { WapUrlDialogComponent } from './wap-url-dialog.component';

describe('WapUrlDialogComponent', () => {
  let component: WapUrlDialogComponent;
  let fixture: ComponentFixture<WapUrlDialogComponent>;
  let close: jest.Mock;
  let data: { url: string; symbol: string };

  beforeEach(waitForAsync(() => {
    close = jest.fn();
    data = {
      url: 'https://example.com/plugin.js',
      symbol: 'MyPlugin'
    };
    void TestBed.configureTestingModule({
      declarations: [WapUrlDialogComponent],
      imports: [
        A11yModule,
        DialogActionsModule,
        FormsModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        NoopAnimationsModule
      ],
      providers: [
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: data }
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(WapUrlDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with dialog data', () => {
    expect(component).toBeTruthy();
    expect(component.data).toEqual(data);
  });

  it('should render dialog title', () => {
    const title = (fixture.nativeElement as HTMLElement).querySelector('h1');

    expect(title?.textContent?.trim()).toBe('Web Audio Plugin Info');
  });

  it('should close dialog on cancel', () => {
    component.onCancel();

    expect(close).toHaveBeenCalledWith();
  });

  it('should close dialog when cancel action is clicked', () => {
    const cancel = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button[type="reset"]');

    cancel?.click();

    expect(close).toHaveBeenCalledWith();
  });

  it('should close dialog with dialog data on confirm', () => {
    const confirm = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button[type="button"]');

    confirm?.click();

    expect(close).toHaveBeenCalledWith(data);
  });
});
