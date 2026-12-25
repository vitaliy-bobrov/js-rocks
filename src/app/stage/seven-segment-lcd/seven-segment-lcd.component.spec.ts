import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { BitMaskPipe } from './bit-mask.pipe';
import { SevenSegmentLcdComponent } from './seven-segment-lcd.component';

describe('SevenSegmentLcdComponent', () => {
  let component: SevenSegmentLcdComponent;
  let fixture: ComponentFixture<SevenSegmentLcdComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SevenSegmentLcdComponent, BitMaskPipe]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SevenSegmentLcdComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  function isSegmentActive(segment: string): boolean {
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    return (
      element
        .querySelector(`.segment-${segment}`)
        ?.classList.contains('active') ?? false
    );
  }

  function activeSegmentCount(): number {
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    return element.querySelectorAll('.segment.active').length;
  }

  it('should normalize uppercase symbol', () => {
    fixture.componentRef.setInput('symbol', 'A');

    expect(isSegmentActive('a')).toBe(true);
    expect(isSegmentActive('g')).toBe(false);
  });

  it('should resolve lowercase symbol', () => {
    fixture.componentRef.setInput('symbol', 'g');

    expect(isSegmentActive('g')).toBe(true);
    expect(isSegmentActive('e')).toBe(false);
  });

  it('should clear normalized symbol for unknown symbol', () => {
    fixture.componentRef.setInput('symbol', 'z');

    expect(activeSegmentCount()).toBe(0);
  });

  it('should clear normalized symbol for null symbol', () => {
    fixture.componentRef.setInput('symbol', null);

    expect(activeSegmentCount()).toBe(0);
  });

  it('should activate segments through the bit mask pipe', () => {
    fixture.componentRef.setInput('symbol', 'a');

    expect(isSegmentActive('a')).toBe(true);
    expect(isSegmentActive('g')).toBe(false);
  });
});
