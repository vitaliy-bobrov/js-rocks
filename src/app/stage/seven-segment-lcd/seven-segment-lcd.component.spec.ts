import { ChangeDetectorRef } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import { BitMaskPipe } from './bit-mask.pipe';
import { SevenSegmentLcdComponent } from './seven-segment-lcd.component';

describe('SevenSegmentLcdComponent', () => {
  let component: SevenSegmentLcdComponent;
  let fixture: ComponentFixture<SevenSegmentLcdComponent>;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      declarations: [SevenSegmentLcdComponent, BitMaskPipe]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SevenSegmentLcdComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should normalize uppercase symbol', () => {
    component.symbol = 'A';

    expect(component.normalizedSymbol).toBe(0b1111110);
  });

  it('should resolve lowercase symbol', () => {
    component.symbol = 'g';

    expect(component.normalizedSymbol).toBe(0b1101011);
  });

  it('should clear normalized symbol for unknown symbol', () => {
    component.symbol = 'z';

    expect(component.normalizedSymbol).toBeUndefined();
  });

  it('should clear normalized symbol for null symbol', () => {
    component.symbol = null;

    expect(component.normalizedSymbol).toBeUndefined();
  });

  it('should activate segments through the bit mask pipe', () => {
    component.symbol = 'a';
    fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck();

    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const activeSegment = element.querySelector('.segment-a');
    const inactiveSegment = element.querySelector('.segment-g');

    expect(activeSegment?.classList).toContain('active');
    expect(inactiveSegment?.classList).not.toContain('active');
  });
});
