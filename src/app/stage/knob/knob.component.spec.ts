import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import * as axe from 'axe-core';

import { KnobComponent, KnobModule } from './knob.component';

async function expectNoAxeViolations(element: HTMLElement): Promise<void> {
  const results = await axe.run(element);

  expect(results.violations.map(rule => `${rule.id}: ${rule.help}`)).toEqual(
    []
  );
}

describe('KnobComponent', () => {
  let component: KnobComponent;
  let fixture: ComponentFixture<KnobComponent>;
  let element: HTMLElement;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      imports: [KnobModule]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(KnobComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should be accessible on initial state', async () => {
    await expectNoAxeViolations(element);
  });
});
