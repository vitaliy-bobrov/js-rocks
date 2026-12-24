import { ChangeDetectorRef } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

import {
  LargeSwitchComponent,
  LargeSwitchModule
} from './large-switch.component';

describe('LargeSwitchComponent', () => {
  let component: LargeSwitchComponent;
  let fixture: ComponentFixture<LargeSwitchComponent>;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      imports: [LargeSwitchModule]
    }).compileComponents();
  }));

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const sanitizer = TestBed.inject(DomSanitizer);
    iconRegistry.addSvgIconLiteral(
      'arrow_forward',
      sanitizer.bypassSecurityTrustHtml('<svg></svg>')
    );
    fixture = TestBed.createComponent(LargeSwitchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default inputs', () => {
    expect(component.name).toBe('Effect');
    expect(component.model).toBe('JE-0');
    expect(component.active).toBe(false);
  });

  it('should reflect active state in aria-pressed', () => {
    component.active = true;
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();

    fixture.detectChanges();

    const button = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button');

    expect(button?.getAttribute('aria-pressed')).toBe('true');
  });

  it('should emit switch event on button click', () => {
    const emitted = jest.fn();
    component.switch.subscribe(emitted);
    const button = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button');

    button?.click();

    expect(emitted).toHaveBeenCalledTimes(1);
  });

  it('should focus control on host focus', () => {
    const focusSpy = jest.spyOn(component.control.nativeElement, 'focus');

    component.onFocus();

    expect(focusSpy).toHaveBeenCalledTimes(1);
  });
});
