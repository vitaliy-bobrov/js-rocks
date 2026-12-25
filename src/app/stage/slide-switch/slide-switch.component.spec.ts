import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { SwitchOption } from './slide-switch.component';
import { SlideSwitchComponent } from './slide-switch.component';

describe('SlideSwitchComponent', () => {
  let component: SlideSwitchComponent;
  let fixture: ComponentFixture<SlideSwitchComponent>;
  const options: SwitchOption[] = [
    { label: 'Clean', value: 'clean' },
    { label: 'Crunch', value: 'crunch' },
    { label: 'Lead', value: 'lead' }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SlideSwitchComponent]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SlideSwitchComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', []);
    fixture.componentRef.setInput('group', 'switch-test');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not throw when onFocus has no controls', () => {
    component.onFocus();

    expect(component.controls().length).toBe(0);
  });

  it('should focus selected control on host focus', () => {
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('value', 'crunch');
    fixture.detectChanges();
    const focusSpy = jest.spyOn(component.controls()[1].nativeElement, 'focus');

    component.onFocus();

    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it('should focus first control when value is missing', () => {
    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();
    const focusSpy = jest.spyOn(component.controls()[0].nativeElement, 'focus');

    component.onFocus();

    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it('should emit previous option value', () => {
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('value', 'crunch');
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectPrev();

    expect(emitted).toHaveBeenCalledWith('clean');
  });

  it('should not emit previous value on first option', () => {
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('value', 'clean');
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectPrev();

    expect(emitted).not.toHaveBeenCalled();
  });

  it('should emit next option value', () => {
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('value', 'clean');
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectNext();

    expect(emitted).toHaveBeenCalledWith('crunch');
  });

  it('should not emit next value on last option', () => {
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('value', 'lead');
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectNext();

    expect(emitted).not.toHaveBeenCalled();
  });

  it('should treat missing value as first option when selecting next', () => {
    fixture.componentRef.setInput('options', options);
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.selectNext();

    expect(emitted).toHaveBeenCalledWith('crunch');
  });
});
