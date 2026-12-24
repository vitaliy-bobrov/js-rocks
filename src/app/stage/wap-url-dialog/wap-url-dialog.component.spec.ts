import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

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
      imports: [WapUrlDialogComponent],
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
