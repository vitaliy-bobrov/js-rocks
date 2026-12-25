import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { SmallSwitchHarness } from '../../../testing/harnesses/switch.harness';
import { SmallSwitchComponent } from './small-switch.component';

describe('SmallSwitchComponent', () => {
  let component: SmallSwitchComponent;
  let fixture: ComponentFixture<SmallSwitchComponent>;
  let harness: SmallSwitchHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SmallSwitchComponent]
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(SmallSwitchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      SmallSwitchHarness
    );
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show led by default', async () => {
    expect(await harness.hasLed()).toBe(true);
  });

  it('should hide led when showLed is false', async () => {
    fixture.componentRef.setInput('showLed', false);
    fixture.detectChanges();

    expect(await harness.hasLed()).toBe(false);
  });

  it('should reflect active state on led', async () => {
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();

    expect(await harness.isLedActive()).toBe(true);
    expect(await harness.getAriaPressed()).toBe('true');
  });

  it('should emit switch event on button click', async () => {
    const emitted = jest.fn();
    component.switch.subscribe(emitted);

    await harness.click();

    expect(emitted).toHaveBeenCalledTimes(1);
  });

  it('should focus control on host focus', () => {
    const focusSpy = jest.spyOn(component.control().nativeElement, 'focus');

    component.onFocus();

    expect(focusSpy).toHaveBeenCalledTimes(1);
  });
});
