import { Component } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';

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

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      imports: [ThreeKnobLayoutComponent, ThreeKnobTestHostComponent]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ThreeKnobLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should project content', () => {
    const hostFixture = TestBed.createComponent(ThreeKnobTestHostComponent);

    hostFixture.detectChanges();

    const projected = (hostFixture.nativeElement as HTMLElement).querySelector(
      '.projected'
    );
    expect(projected?.textContent).toBe('Knob');

    hostFixture.destroy();
  });
});
