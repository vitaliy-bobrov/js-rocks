import { ChangeDetectorRef } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

import { PedalShellComponent, PedalShellModule } from './pedal-shell.component';

describe('PedalShellComponent', () => {
  let component: PedalShellComponent;
  let fixture: ComponentFixture<PedalShellComponent>;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      imports: [PedalShellModule]
    }).compileComponents();
  }));

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const sanitizer = TestBed.inject(DomSanitizer);
    iconRegistry.addSvgIconLiteral(
      'delete',
      sanitizer.bypassSecurityTrustHtml('<svg></svg>')
    );
    fixture = TestBed.createComponent(PedalShellComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with boss enabled by default', () => {
    expect(component).toBeTruthy();
    expect(component.boss).toBe(true);
  });

  it('should render boss attribute when boss is true', () => {
    const stompbox = (fixture.nativeElement as HTMLElement).querySelector(
      'jsr-stompbox'
    );

    expect(stompbox?.getAttribute('boss')).toBe('');
  });

  it('should remove boss attribute when boss is false', () => {
    component.boss = false;
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();

    fixture.detectChanges();

    const stompbox = (fixture.nativeElement as HTMLElement).querySelector(
      'jsr-stompbox'
    );
    expect(stompbox?.getAttribute('boss')).toBeNull();
  });

  it('should emit remove event when stompbox removes effect', () => {
    const emitted = jest.fn();
    component.remove.subscribe(emitted);
    const button = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button.remove');

    button?.click();

    expect(emitted).toHaveBeenCalledTimes(1);
  });
});
