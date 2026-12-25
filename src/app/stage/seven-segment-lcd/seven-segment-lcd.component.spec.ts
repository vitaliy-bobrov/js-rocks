import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { SevenSegmentLcdHarness } from '../../../testing/harnesses/seven-segment-lcd.harness';
import { BitMaskPipe } from './bit-mask.pipe';
import { SevenSegmentLcdComponent } from './seven-segment-lcd.component';

describe('SevenSegmentLcdComponent', () => {
  let component: SevenSegmentLcdComponent;
  let fixture: ComponentFixture<SevenSegmentLcdComponent>;
  let harness: SevenSegmentLcdHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SevenSegmentLcdComponent, BitMaskPipe]
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(SevenSegmentLcdComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      SevenSegmentLcdHarness
    );
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should normalize uppercase symbol', async () => {
    fixture.componentRef.setInput('symbol', 'A');
    fixture.detectChanges();

    expect(await harness.isSegmentActive('a')).toBe(true);
    expect(await harness.isSegmentActive('g')).toBe(false);
  });

  it('should resolve lowercase symbol', async () => {
    fixture.componentRef.setInput('symbol', 'g');
    fixture.detectChanges();

    expect(await harness.isSegmentActive('g')).toBe(true);
    expect(await harness.isSegmentActive('e')).toBe(false);
  });

  it('should clear normalized symbol for unknown symbol', async () => {
    fixture.componentRef.setInput('symbol', 'z');
    fixture.detectChanges();

    expect(await harness.activeSegmentCount()).toBe(0);
  });

  it('should clear normalized symbol for null symbol', async () => {
    fixture.componentRef.setInput('symbol', null);
    fixture.detectChanges();

    expect(await harness.activeSegmentCount()).toBe(0);
  });

  it('should activate segments through the bit mask pipe', async () => {
    fixture.componentRef.setInput('symbol', 'a');
    fixture.detectChanges();

    expect(await harness.isSegmentActive('a')).toBe(true);
    expect(await harness.isSegmentActive('g')).toBe(false);
  });
});
