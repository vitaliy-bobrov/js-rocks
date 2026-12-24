import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';

import { LedComponent } from './led.component';

describe('LedComponent', () => {
  let element: HTMLElement;
  let component: LedComponent;
  let fixture: ComponentFixture<LedComponent>;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      declarations: [LedComponent]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LedComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should be inactive by default', () => {
    expect(element.classList).not.toContain('active');
  });

  it('should reflect active input as true', () => {
    component.active = true;

    fixture.detectChanges();

    expect(element.classList).toContain('active');
  });

  it('should reflect active input as false', () => {
    component.active = true;
    fixture.detectChanges();

    component.active = false;
    fixture.detectChanges();

    expect(element.classList).not.toContain('active');
  });
});
