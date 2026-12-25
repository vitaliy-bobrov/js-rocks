import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { StompboxHarness } from '../../../testing/harnesses/stompbox.harness';
import { StompboxComponent } from './stompbox.component';

describe('StompboxComponent', () => {
  let component: StompboxComponent;
  let fixture: ComponentFixture<StompboxComponent>;
  let harness: StompboxHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StompboxComponent]
    }).compileComponents();
  });

  beforeEach(async () => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const sanitizer = TestBed.inject(DomSanitizer);
    iconRegistry.addSvgIconLiteral(
      'delete',
      sanitizer.bypassSecurityTrustHtml('<svg></svg>')
    );
    fixture = TestBed.createComponent(StompboxComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      StompboxHarness
    );
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit remove event on remove button click', async () => {
    const emitted = jest.fn();
    component.remove.subscribe(emitted);

    await harness.clickRemove();

    expect(emitted).toHaveBeenCalledTimes(1);
  });
});
