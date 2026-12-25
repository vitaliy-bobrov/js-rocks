import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { ProjectedContentHarness } from '../../../testing/harnesses/projected-content.harness';
import { ThreeKnobLayoutComponent } from './three-knob-layout.component';

@Component({
  selector: 'jsr-three-knob-test-host',
  template:
    '<jsr-three-knob-layout><span class="projected">Knob</span></jsr-three-knob-layout>',
  imports: [ThreeKnobLayoutComponent]
})
class ThreeKnobTestHostComponent {}

describe('ThreeKnobLayoutComponent', () => {
  let component: ThreeKnobLayoutComponent;
  let fixture: ComponentFixture<ThreeKnobLayoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ThreeKnobLayoutComponent, ThreeKnobTestHostComponent]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ThreeKnobLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should project content', async () => {
    const hostFixture = TestBed.createComponent(ThreeKnobTestHostComponent);

    hostFixture.detectChanges();
    const projected = await TestbedHarnessEnvironment.loader(
      hostFixture
    ).getHarness(ProjectedContentHarness);

    expect(await projected.getText()).toBe('Knob');

    hostFixture.destroy();
  });
});
