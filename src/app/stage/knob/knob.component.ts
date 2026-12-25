import type { Point } from '@angular/cdk/drag-drop';
import { DecimalPipe } from '@angular/common';
import type { AfterViewInit, OnDestroy } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  effect,
  inject,
  input,
  output,
  viewChild
} from '@angular/core';
import { MatTooltip } from '@angular/material/tooltip';
import { clamp, mapToMinMax, percentFromMinMax } from '@audio/utils';
import { ValueLabelPipe } from './value-label.pipe';

@Component({
  selector: 'jsr-knob',
  host: {
    '[attr.tabindex]': '0',
    '(focus)': 'onFocus()',
    '(mousewheel)': 'onMouseWheel($event)'
  },
  templateUrl: './knob.component.html',
  styleUrls: ['./knob.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatTooltip, DecimalPipe, ValueLabelPipe]
})
export class KnobComponent implements AfterViewInit, OnDestroy {
  private element = inject<ElementRef<HTMLElement>>(ElementRef);
  private document = inject<Document>(DOCUMENT);

  /**
   * Label used for the knob.
   */
  protected readonly label = input('Knob');

  /**
   * Label position - 'top' or 'bottom'.
   */
  protected readonly labelPosition = input<'top' | 'bottom'>('bottom');

  /**
   * Units used for value in tooltip.
   */
  protected readonly units = input('');

  /**
   * Whether tooltip should show +/- sign for value.
   */
  protected readonly showValueSign = input(false);

  /**
   * Minimum value.
   */
  protected readonly min = input(0);

  /**
   * Maximum value.
   */
  protected readonly max = input(1);

  /**
   * Value change step.
   */
  protected readonly step = input(0.01);

  /**
   * Knob value.
   */
  protected readonly value = input(0);

  /**
   * Minimum value knob degree [0, 360].
   */
  protected readonly startDegree = input(-135);

  /**
   * Maximum value knob degree [0, 360].
   */
  protected readonly endDegree = input(135);

  readonly valueChanged = output<number>();

  readonly control = viewChild<ElementRef<HTMLInputElement>>('control');

  readonly knob = viewChild<ElementRef<HTMLDivElement>>('knob');

  private lashUpdate = 0;
  private center: Point;
  private draggingMouse = false;
  private draggingTouch = false;
  private touchTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly handleMouseDown = (event: MouseEvent): void => {
    if (event.button !== 0) {
      return;
    }

    this.updateKnobPosition(event);
    this.draggingMouse = true;
  };

  private readonly handleMouseMove = (event: MouseEvent): void => {
    if (this.draggingMouse) {
      this.rotateHandler(event);
    }
  };

  private readonly handleMouseUp = (): void => {
    this.draggingMouse = false;
  };

  private readonly handleTouchStart = (event: TouchEvent): void => {
    this.updateKnobPosition(event);
    this.draggingTouch = true;
  };

  private readonly handleTouchMove = (event: TouchEvent): void => {
    if (!this.draggingTouch) {
      return;
    }

    if (this.touchTimer) {
      clearTimeout(this.touchTimer);
    }

    this.touchTimer = setTimeout(() => this.rotateHandler(event), 50);
  };

  private readonly handleTouchEnd = (): void => {
    this.draggingTouch = false;

    if (this.touchTimer) {
      clearTimeout(this.touchTimer);
      this.touchTimer = null;
    }
  };

  constructor() {
    effect(() => {
      this.updateKnobPointer(clamp(this.min(), this.max(), this.value()));
    });
  }

  ngAfterViewInit() {
    const knobElement = this.knob().nativeElement;
    knobElement.addEventListener('mousedown', this.handleMouseDown);
    this.document.addEventListener('mousemove', this.handleMouseMove);
    this.document.addEventListener('mouseup', this.handleMouseUp);

    // Check for touch capabilities.
    if (this.document.defaultView.window.navigator.maxTouchPoints) {
      knobElement.addEventListener('touchstart', this.handleTouchStart);
      this.document.addEventListener('touchmove', this.handleTouchMove);
      this.document.addEventListener('touchend', this.handleTouchEnd);
    }
  }

  ngOnDestroy() {
    const knobElement = this.knob()?.nativeElement;

    knobElement?.removeEventListener('mousedown', this.handleMouseDown);
    this.document.removeEventListener('mousemove', this.handleMouseMove);
    this.document.removeEventListener('mouseup', this.handleMouseUp);
    knobElement?.removeEventListener('touchstart', this.handleTouchStart);
    this.document.removeEventListener('touchmove', this.handleTouchMove);
    this.document.removeEventListener('touchend', this.handleTouchEnd);

    if (this.touchTimer) {
      clearTimeout(this.touchTimer);
      this.touchTimer = null;
    }
  }

  onFocus() {
    this.control().nativeElement.focus();
  }

  onMouseWheel(event: WheelEvent) {
    event.stopPropagation();
    event.preventDefault();
    // TODO: Debounce with RxJS.
    const currentTime = performance.now();
    // Limit updates to 100ms.
    if (currentTime - this.lashUpdate < 100) {
      return;
    }

    this.lashUpdate = currentTime;
    const currentValue = parseFloat(this.control().nativeElement.value);
    const direction = event.deltaY < 0 ? -1 : 1;
    const updatedValue = parseFloat(
      (currentValue + direction * this.step()).toFixed(2)
    );

    this.updateValue(updatedValue);
  }

  updateKnobPosition(event: MouseEvent | TouchEvent) {
    event.stopPropagation();
    event.preventDefault();

    const knobRect = this.knob().nativeElement.getBoundingClientRect();

    this.center = {
      x: window.scrollX + knobRect.left + knobRect.width / 2,
      y: window.scrollY + knobRect.top + knobRect.height / 2
    };
  }

  rotateHandler(event: MouseEvent | TouchEvent) {
    event.stopPropagation();
    event.preventDefault();

    const isTouch = event.type === 'touchmove';
    const pageX = isTouch
      ? (event as TouchEvent).touches[0].pageX
      : (event as MouseEvent).pageX;
    const pageY = isTouch
      ? (event as TouchEvent).touches[0].pageY
      : (event as MouseEvent).pageY;
    const x = this.center.x - pageX;
    const y = this.center.y - pageY;
    let deg = Math.round((Math.atan2(y, x) * 180) / Math.PI);

    if (deg < 0) {
      deg += 360;
    }

    deg -= 90;

    if (x > 0 && y <= 0) {
      deg -= 360;
    }

    deg = clamp(this.startDegree(), this.endDegree(), deg);
    const percent = percentFromMinMax(
      deg,
      this.startDegree(),
      this.endDegree()
    );
    const value = mapToMinMax(percent, this.min(), this.max());

    this.updateValue(value);
  }

  onValueChange(event: Event) {
    const target = event.target as HTMLInputElement;
    this.updateValue(parseFloat(target.value));
  }

  private updateKnobPointer(value: number) {
    const percent = percentFromMinMax(value, this.min(), this.max());
    const deg = Math.round(
      (this.endDegree() - this.startDegree()) * percent + this.startDegree()
    );
    // TODO: Use angular [style.--css-var] template binding.
    this.element.nativeElement.style.setProperty('--knob-angle', `${deg}deg`);
  }

  private updateValue(value: number) {
    const clamped = clamp(this.min(), this.max(), value);
    const updated = Math.round(clamped / this.step()) * this.step();
    const rounded = Math.round(updated * 100) / 100;
    this.updateKnobPointer(rounded);
    this.valueChanged.emit(rounded);
  }
}
