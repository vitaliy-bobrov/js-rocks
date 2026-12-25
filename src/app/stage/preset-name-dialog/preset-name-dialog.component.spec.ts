import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatInputHarness } from '@angular/material/input/testing';
import { DialogActionsHarness } from '../../../testing/harnesses/dialog-actions.harness';
import { DialogTitleHarness } from '../../../testing/harnesses/dialog-title.harness';
import { PresetNameDialogComponent } from './preset-name-dialog.component';

describe('PresetNameDialogComponent', () => {
  let component: PresetNameDialogComponent;
  let fixture: ComponentFixture<PresetNameDialogComponent>;
  let close: jest.Mock;
  let data: { name: string };
  let actions: DialogActionsHarness;
  let input: MatInputHarness;

  beforeEach(async () => {
    close = jest.fn();
    data = { name: 'Rock' };
    await TestBed.configureTestingModule({
      imports: [PresetNameDialogComponent],
      providers: [
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: data }
      ]
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(PresetNameDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    actions =
      await TestbedHarnessEnvironment.loader(fixture).getHarness(
        DialogActionsHarness
      );
    input =
      await TestbedHarnessEnvironment.loader(fixture).getHarness(
        MatInputHarness
      );
  });

  it('should create with dialog data', async () => {
    expect(component).toBeTruthy();
    expect(await input.getValue()).toBe('Rock');
  });

  it('should render dialog title', async () => {
    const title =
      await TestbedHarnessEnvironment.loader(fixture).getHarness(
        DialogTitleHarness
      );

    expect(await title.getText()).toBe('New preset');
  });

  it('should close dialog on cancel', () => {
    component.onCancel();

    expect(close).toHaveBeenCalledWith();
  });

  it('should close dialog when cancel action is clicked', async () => {
    await actions.clickCancel();

    expect(close).toHaveBeenCalledWith();
  });

  it('should close dialog with current name on save', async () => {
    await input.setValue('Blues');
    await actions.clickConfirm();

    expect(close).toHaveBeenCalledWith('Blues');
  });
});
