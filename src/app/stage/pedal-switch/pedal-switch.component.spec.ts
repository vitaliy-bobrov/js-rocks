import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { of } from 'rxjs';

import {
  PedalSwitchComponent,
  PedalSwitchModule
} from './pedal-switch.component';

describe('PedalSwitchComponent', () => {
  let component: PedalSwitchComponent;
  let fixture: ComponentFixture<PedalSwitchComponent>;
  let toggleBypass: jest.Mock;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      imports: [PedalSwitchModule]
    }).compileComponents();
  }));

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const sanitizer = TestBed.inject(DomSanitizer);
    iconRegistry.addSvgIconLiteral(
      'arrow_forward',
      sanitizer.bypassSecurityTrustHtml('<svg></svg>')
    );
    fixture = TestBed.createComponent(PedalSwitchComponent);
    component = fixture.componentInstance;
    toggleBypass = jest.fn();
    component.effect = {
      active$: of(true),
      toggleBypass
    } as unknown as PedalSwitchComponent['effect'];
    component.info = { id: 'jod-3', name: 'Overdrive', model: 'JOD-3' };
    fixture.detectChanges();
  });

  it('should create with switch host class', () => {
    expect(component).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).classList).toContain(
      'switch'
    );
  });

  it('should render effect info and active state', () => {
    const element = fixture.nativeElement as HTMLElement;
    const name = element.querySelector('.name');
    const model = element.querySelector('.model');
    const button = element.querySelector<HTMLButtonElement>('button');

    expect(name?.textContent?.trim()).toBe('Overdrive');
    expect(model?.textContent?.trim()).toBe('JOD-3');
    expect(button?.getAttribute('aria-pressed')).toBe('true');
  });

  it('should render inactive state from effect stream', () => {
    component.effect = {
      active$: of(false),
      toggleBypass
    } as unknown as PedalSwitchComponent['effect'];

    fixture.detectChanges();

    const button = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button');

    expect(button?.getAttribute('aria-pressed')).toBe('false');
  });

  it('should omit center attribute by default', () => {
    const largeSwitch = (fixture.nativeElement as HTMLElement).querySelector(
      'jsr-large-switch'
    );

    expect(largeSwitch?.getAttribute('center')).toBeNull();
  });

  it('should render center attribute when center is true', () => {
    component.center = true;

    fixture.detectChanges();

    const largeSwitch = (fixture.nativeElement as HTMLElement).querySelector(
      'jsr-large-switch'
    );
    expect(largeSwitch?.getAttribute('center')).toBe('');
  });

  it('should toggle bypass when switch is clicked', () => {
    const button = (
      fixture.nativeElement as HTMLElement
    ).querySelector<HTMLButtonElement>('button');

    button?.click();

    expect(toggleBypass).toHaveBeenCalledTimes(1);
  });
});
