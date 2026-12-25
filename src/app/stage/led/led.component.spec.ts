import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { LedHarness } from '../../../testing/harnesses/led.harness';
import { LedComponent } from './led.component';

describe('LedComponent', () => {
  let harness: LedHarness;
  let component: LedComponent;
  let fixture: ComponentFixture<LedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LedComponent]
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(LedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      LedHarness
    );
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should be inactive by default', async () => {
    expect(await harness.isActive()).toBe(false);
  });

  it('should reflect active input as true', async () => {
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();

    expect(await harness.isActive()).toBe(true);
  });

  it('should reflect active input as false', async () => {
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();

    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();

    expect(await harness.isActive()).toBe(false);
  });
});
