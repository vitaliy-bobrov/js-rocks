import { ChangeDetectorRef } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import type { SwitchOption } from './slide-switch.component';
import {
  SlideSwitchComponent,
  SlideSwitchModule
} from './slide-switch.component';

describe('SlideSwitchComponent', () => {
  let component: SlideSwitchComponent;
  let fixture: ComponentFixture<SlideSwitchComponent>;
  const options: SwitchOption[] = [
    { label: 'Clean', value: 'clean' },
    { label: 'Crunch', value: 'crunch' },
    { label: 'Lead', value: 'lead' }
  ];

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      imports: [SlideSwitchModule]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SlideSwitchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not throw when onFocus has no controls', () => {
    component.onFocus();

    expect(component.controls.length).toBe(0);
  });

  it('should focus selected control on host focus', () => {
    component.options = options;
    component.value = 'crunch';
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();
    const focusSpy = jest.spyOn(
      component.controls.toArray()[1].nativeElement,
      'focus'
    );

    component.onFocus();

    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it('should focus first control when value is missing', () => {
    component.options = options;
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();
    const focusSpy = jest.spyOn(
      component.controls.toArray()[0].nativeElement,
      'focus'
    );

    component.onFocus();

    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it('should emit previous option value', () => {
    component.options = options;
    component.value = 'crunch';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectPrev();

    expect(emitted).toHaveBeenCalledWith('clean');
  });

  it('should not emit previous value on first option', () => {
    component.options = options;
    component.value = 'clean';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectPrev();

    expect(emitted).not.toHaveBeenCalled();
  });

  it('should emit next option value', () => {
    component.options = options;
    component.value = 'clean';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectNext();

    expect(emitted).toHaveBeenCalledWith('crunch');
  });

  it('should not emit next value on last option', () => {
    component.options = options;
    component.value = 'lead';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectNext();

    expect(emitted).not.toHaveBeenCalled();
  });

  it('should treat missing value as first option when selecting next', () => {
    component.options = options;
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectNext();

    expect(emitted).toHaveBeenCalledWith('crunch');
  });
});
