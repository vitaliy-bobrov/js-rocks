import { ChangeDetectorRef } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import {
  DialogActionsComponent,
  DialogActionsModule
} from './dialog-actions.component';

describe('DialogActionsComponent', () => {
  let component: DialogActionsComponent;
  let fixture: ComponentFixture<DialogActionsComponent>;
  let dialogRef: { close: jest.Mock };

  beforeEach(waitForAsync(() => {
    dialogRef = { close: jest.fn() };
    void TestBed.configureTestingModule({
      imports: [DialogActionsModule],
      providers: [
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: null }
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DialogActionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with default confirm label', () => {
    expect(component).toBeTruthy();
    expect(component.confirmLabel).toBe('Save');
  });

  it('should render cancel and confirm labels', () => {
    const element = fixture.nativeElement as HTMLElement;
    const cancel = element.querySelector<HTMLButtonElement>(
      'button[type="reset"]'
    );
    const confirm = element.querySelector<HTMLButtonElement>(
      'button[type="button"]'
    );

    expect(cancel?.textContent?.trim()).toBe('Cancel');
    expect(confirm?.textContent?.trim()).toBe('Save');
  });

  it('should render custom confirm label', () => {
    component.confirmLabel = 'Load';
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();

    fixture.detectChanges();

    const confirm = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button[type="button"]');

    expect(confirm?.textContent?.trim()).toBe('Load');
  });

  it('should emit cancel event on cancel click', () => {
    const emitted = jest.fn();
    component.cancelAction.subscribe(emitted);
    const cancel = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button[type="reset"]');

    cancel?.click();

    expect(emitted).toHaveBeenCalledTimes(1);
  });

  it('should close dialog with confirm data on confirm click', () => {
    const confirmData = { name: 'Preset' };
    component.confirmData = confirmData;
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();
    const confirm = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button[type="button"]');

    confirm?.click();

    expect(dialogRef.close).toHaveBeenCalledWith(confirmData);
  });
});
