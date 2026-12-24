import { ChangeDetectorRef } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { PresetNameDialogComponent } from './preset-name-dialog.component';

describe('PresetNameDialogComponent', () => {
  let component: PresetNameDialogComponent;
  let fixture: ComponentFixture<PresetNameDialogComponent>;
  let close: jest.Mock;
  let data: { name: string };

  beforeEach(waitForAsync(() => {
    close = jest.fn();
    data = { name: 'Rock' };
    void TestBed.configureTestingModule({
      imports: [PresetNameDialogComponent],
      providers: [
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: data }
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PresetNameDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with dialog data', () => {
    expect(component).toBeTruthy();
    expect(component.data.name).toBe('Rock');
  });

  it('should render dialog title', () => {
    const title = (fixture.nativeElement as HTMLElement).querySelector('h1');

    expect(title?.textContent?.trim()).toBe('New preset');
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

  it('should close dialog with current name on save', () => {
    component.data.name = 'Blues';
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();
    const confirm = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button[type="button"]');

    confirm?.click();

    expect(close).toHaveBeenCalledWith('Blues');
  });
});
