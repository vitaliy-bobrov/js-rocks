import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { LargeSwitchHarness } from '../../../testing/harnesses/switch.harness';
import { PedalSwitchComponent } from './pedal-switch.component';

describe('PedalSwitchComponent', () => {
  let component: PedalSwitchComponent;
  let fixture: ComponentFixture<PedalSwitchComponent>;
  let harness: LargeSwitchHarness;
  let toggleBypass: jest.Mock;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PedalSwitchComponent]
    }).compileComponents();
  });

  beforeEach(async () => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const sanitizer = TestBed.inject(DomSanitizer);
    iconRegistry.addSvgIconLiteral(
      'arrow_forward',
      sanitizer.bypassSecurityTrustHtml('<svg></svg>')
    );
    fixture = TestBed.createComponent(PedalSwitchComponent);
    component = fixture.componentInstance;
    toggleBypass = jest.fn();
    fixture.componentRef.setInput('effect', {
      active: true,
      toggleBypass
    });
    fixture.componentRef.setInput('info', {
      id: 'jod-3',
      name: 'Overdrive',
      model: 'JOD-3'
    });
    fixture.detectChanges();
    harness =
      await TestbedHarnessEnvironment.loader(fixture).getHarness(
        LargeSwitchHarness
      );
  });

  it('should create with switch host class', () => {
    expect(component).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).classList).toContain(
      'switch'
    );
  });

  it('should render effect info and active state', async () => {
    expect(await harness.getName()).toBe('Overdrive');
    expect(await harness.getModel()).toBe('JOD-3');
    expect(await harness.getAriaPressed()).toBe('true');
  });

  it('should render inactive state from effect state', async () => {
    fixture.componentRef.setInput('effect', {
      active: false,
      toggleBypass
    });
    fixture.detectChanges();

    expect(await harness.getAriaPressed()).toBe('false');
  });

  it('should omit center attribute by default', async () => {
    expect(await harness.hasCenterAttribute()).toBe(false);
  });

  it('should render center attribute when center is true', async () => {
    fixture.componentRef.setInput('center', true);
    fixture.detectChanges();

    expect(await harness.hasCenterAttribute()).toBe(true);
  });

  it('should toggle bypass when switch is clicked', async () => {
    await harness.click();

    expect(toggleBypass).toHaveBeenCalledTimes(1);
  });
});
