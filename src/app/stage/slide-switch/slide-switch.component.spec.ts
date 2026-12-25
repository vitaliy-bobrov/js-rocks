import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { SlideSwitchHarness } from '../../../testing/harnesses/slide-switch.harness';
import type { SwitchOption } from './slide-switch.component';
import { SlideSwitchComponent } from './slide-switch.component';

describe('SlideSwitchComponent', () => {
  let component: SlideSwitchComponent;
  let fixture: ComponentFixture<SlideSwitchComponent>;
  let harness: SlideSwitchHarness;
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

  beforeEach(async () => {
    fixture = TestBed.createComponent(SlideSwitchComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', []);
    fixture.componentRef.setInput('group', 'switch-test');
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      SlideSwitchHarness
    );
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not throw when onFocus has no controls', async () => {
    expect(() => component.onFocus()).not.toThrow();
    expect(await harness.getOptionCount()).toBe(0);
  });

  it('should focus selected control on host focus', async () => {
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('value', 'crunch');
    fixture.detectChanges();

    await harness.trackLabelFocus(1);
    await harness.focusHost();

    expect(await harness.getLabelFocusCount(1)).toBe(1);
  });

  it('should focus first control when value is missing', async () => {
    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();

    await harness.trackLabelFocus(0);
    await harness.focusHost();

    expect(await harness.getLabelFocusCount(0)).toBe(1);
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
