import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DialogActionsHarness } from '../../../testing/harnesses/dialog-actions.harness';
import { DialogActionsComponent } from './dialog-actions.component';

describe('DialogActionsComponent', () => {
  let component: DialogActionsComponent;
  let fixture: ComponentFixture<DialogActionsComponent>;
  let harness: DialogActionsHarness;
  let dialogRef: { close: jest.Mock };

  beforeEach(async () => {
    dialogRef = { close: jest.fn() };
    await TestBed.configureTestingModule({
      imports: [DialogActionsComponent],
      providers: [
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: null }
      ]
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(DialogActionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      DialogActionsHarness
    );
  });

  it('should create with default confirm label', () => {
    expect(component).toBeTruthy();
    expect(component['confirmLabel']()).toBe('Save');
  });

  it('should render cancel and confirm labels', async () => {
    expect(await harness.getCancelLabel()).toBe('Cancel');
    expect(await harness.getConfirmLabel()).toBe('Save');
  });

  it('should render custom confirm label', async () => {
    fixture.componentRef.setInput('confirmLabel', 'Load');
    fixture.detectChanges();

    expect(await harness.getConfirmLabel()).toBe('Load');
  });

  it('should emit cancel event on cancel click', async () => {
    const emitted = jest.fn();
    component.cancelAction.subscribe(emitted);

    await harness.clickCancel();

    expect(emitted).toHaveBeenCalledTimes(1);
  });

  it('should close dialog with confirm data on confirm click', async () => {
    const confirmData = { name: 'Preset' };
    fixture.componentRef.setInput('confirmData', confirmData);
    fixture.detectChanges();

    await harness.clickConfirm();

    expect(dialogRef.close).toHaveBeenCalledWith(confirmData);
  });
});
