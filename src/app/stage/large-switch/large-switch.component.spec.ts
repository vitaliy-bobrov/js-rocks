import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { LargeSwitchHarness } from '../../../testing/harnesses/switch.harness';
import { LargeSwitchComponent } from './large-switch.component';

describe('LargeSwitchComponent', () => {
  let component: LargeSwitchComponent;
  let fixture: ComponentFixture<LargeSwitchComponent>;
  let harness: LargeSwitchHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LargeSwitchComponent]
    }).compileComponents();
  });

  beforeEach(async () => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const sanitizer = TestBed.inject(DomSanitizer);
    iconRegistry.addSvgIconLiteral(
      'arrow_forward',
      sanitizer.bypassSecurityTrustHtml('<svg></svg>')
    );
    fixture = TestBed.createComponent(LargeSwitchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      LargeSwitchHarness
    );
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default inputs', async () => {
    expect(await harness.getName()).toBe('Effect');
    expect(await harness.getModel()).toBe('JE-0');
    expect(await harness.getAriaPressed()).toBe('false');
  });

  it('should reflect active state in aria-pressed', async () => {
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();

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
