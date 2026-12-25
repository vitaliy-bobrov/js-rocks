import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { PedalShellHarness } from '../../../testing/harnesses/pedal-shell.harness';
import { PedalShellComponent } from './pedal-shell.component';

describe('PedalShellComponent', () => {
  let component: PedalShellComponent;
  let fixture: ComponentFixture<PedalShellComponent>;
  let harness: PedalShellHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PedalShellComponent]
    }).compileComponents();
  });

  beforeEach(async () => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const sanitizer = TestBed.inject(DomSanitizer);
    iconRegistry.addSvgIconLiteral(
      'delete',
      sanitizer.bypassSecurityTrustHtml('<svg></svg>')
    );
    fixture = TestBed.createComponent(PedalShellComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      PedalShellHarness
    );
  });

  it('should create with boss enabled by default', () => {
    expect(component).toBeTruthy();
    expect(component['boss']()).toBe(true);
  });

  it('should render boss attribute when boss is true', async () => {
    expect(await harness.hasBossAttribute()).toBe(true);
  });

  it('should remove boss attribute when boss is false', async () => {
    fixture.componentRef.setInput('boss', false);
    fixture.detectChanges();

    expect(await harness.hasBossAttribute()).toBe(false);
  });

  it('should emit remove event when stompbox removes effect', async () => {
    const emitted = jest.fn();
    component.remove.subscribe(emitted);

    await harness.clickRemove();

    expect(emitted).toHaveBeenCalledTimes(1);
  });
});
