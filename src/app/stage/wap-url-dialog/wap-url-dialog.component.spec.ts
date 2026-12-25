import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatInputHarness } from '@angular/material/input/testing';
import { DialogActionsHarness } from '../../../testing/harnesses/dialog-actions.harness';
import { DialogTitleHarness } from '../../../testing/harnesses/dialog-title.harness';
import { WapUrlDialogComponent } from './wap-url-dialog.component';

describe('WapUrlDialogComponent', () => {
  let component: WapUrlDialogComponent;
  let fixture: ComponentFixture<WapUrlDialogComponent>;
  let close: jest.Mock;
  let data: { url: string; symbol: string };
  let actions: DialogActionsHarness;

  beforeEach(async () => {
    close = jest.fn();
    data = {
      url: 'https://example.com/plugin.js',
      symbol: 'MyPlugin'
    };
    await TestBed.configureTestingModule({
      imports: [WapUrlDialogComponent],
      providers: [
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: data }
      ]
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(WapUrlDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    actions =
      await TestbedHarnessEnvironment.loader(fixture).getHarness(
        DialogActionsHarness
      );
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render dialog title', async () => {
    const title =
      await TestbedHarnessEnvironment.loader(fixture).getHarness(
        DialogTitleHarness
      );

    expect(await title.getText()).toBe('Web Audio Plugin Info');
  });

  it('should render the current plugin values', async () => {
    const inputs =
      await TestbedHarnessEnvironment.loader(fixture).getAllHarnesses(
        MatInputHarness
      );

    expect(await inputs[0].getValue()).toBe(data.url);
    expect(await inputs[1].getValue()).toBe(data.symbol);
  });

  it('should close dialog on cancel', () => {
    component.onCancel();

    expect(close).toHaveBeenCalledWith();
  });

  it('should close dialog when cancel action is clicked', async () => {
    await actions.clickCancel();

    expect(close).toHaveBeenCalledWith();
  });

  it('should close dialog with dialog data on confirm', async () => {
    await actions.clickConfirm();

    expect(close).toHaveBeenCalledWith(data);
  });
});
