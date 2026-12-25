import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { LedComponent } from './led.component';

describe('LedComponent', () => {
  let element: HTMLElement;
  let component: LedComponent;
  let fixture: ComponentFixture<LedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LedComponent]
    }).compileComponents();
  });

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
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();

    expect(component['active']()).toBe(true);
    expect(element.classList).toContain('active');
  });

  it('should reflect active input as false', () => {
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();

    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();

    expect(component['active']()).toBe(false);
    expect(element.classList).not.toContain('active');
  });
});
