import { ChangeDetectorRef } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';

import {
  SmallSwitchComponent,
  SmallSwitchModule
} from './small-switch.component';

describe('SmallSwitchComponent', () => {
  let component: SmallSwitchComponent;
  let fixture: ComponentFixture<SmallSwitchComponent>;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      imports: [SmallSwitchModule]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SmallSwitchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show led by default', () => {
    const led = (fixture.nativeElement as HTMLElement).querySelector('jsr-led');

    expect(led).not.toBeNull();
  });

  it('should hide led when showLed is false', () => {
    component.showLed = false;
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();

    fixture.detectChanges();

    const led = (fixture.nativeElement as HTMLElement).querySelector('jsr-led');

    expect(led).toBeNull();
  });

  it('should reflect active state on led', () => {
    component.active = true;
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();

    fixture.detectChanges();

    const led = (fixture.nativeElement as HTMLElement).querySelector('jsr-led');

    expect(led?.classList).toContain('active');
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
