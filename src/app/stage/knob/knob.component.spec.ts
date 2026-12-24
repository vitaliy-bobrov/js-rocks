import { SimpleChange } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';
import * as axe from 'axe-core';

import { KnobComponent, KnobModule } from './knob.component';

function createKnobRect(): DOMRect {
  return {
    left: 10,
    top: 20,
    width: 100,
    height: 100,
    right: 110,
    bottom: 120,
    x: 10,
    y: 20,
    toJSON: () => ({})
  } as unknown as DOMRect;
}

function createPointerEvent(
  type: string,
  pageX: number,
  pageY: number
): MouseEvent {
  return {
    type,
    pageX,
    pageY,
    stopPropagation: jest.fn(),
    preventDefault: jest.fn()
  } as unknown as MouseEvent;
}

async function expectNoAxeViolations(element: HTMLElement): Promise<void> {
  const results = await axe.run(element);

  expect(results.violations.map(rule => `${rule.id}: ${rule.help}`)).toEqual(
    []
  );
}

describe('KnobComponent', () => {
  let component: KnobComponent;
  let fixture: ComponentFixture<KnobComponent>;
  let element: HTMLElement;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      imports: [KnobModule]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(KnobComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should be accessible on initial state', async () => {
    await expectNoAxeViolations(element);
  });

  it('should set pointer angle during init', () => {
    component.min = -10;
    component.max = 10;
    component.value = 0;

    component.ngOnInit();

    expect(element.style.getPropertyValue('--knob-angle')).toBe('0deg');
  });

  it('should update pointer when value changes', () => {
    component.min = 0;
    component.max = 10;
    component.value = 20;

    component.ngOnChanges({ value: new SimpleChange(0, 20, false) });

    expect(element.style.getPropertyValue('--knob-angle')).toBe('135deg');
  });

  it('should skip pointer update on first value change', () => {
    component.min = 0;
    component.max = 10;
    component.value = 10;

    component.ngOnChanges({ value: new SimpleChange(undefined, 10, true) });

    expect(element.style.getPropertyValue('--knob-angle')).toBe('-135deg');
  });

  it('should ignore changes to other inputs', () => {
    component.min = 0;
    component.max = 10;
    component.value = 10;

    component.ngOnChanges({ label: new SimpleChange('Knob', 'Drive', false) });

    expect(element.style.getPropertyValue('--knob-angle')).toBe('-135deg');
  });

  it('should focus control on host focus', () => {
    const focusSpy = jest.spyOn(component.control.nativeElement, 'focus');

    component.onFocus();

    expect(focusSpy).toHaveBeenCalledTimes(1);
  });

  it('should emit decremented value on wheel up', () => {
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    component.control.nativeElement.value = '0.5';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    const stopPropagation = jest.fn();
    const preventDefault = jest.fn();
    const event = {
      deltaY: -1,
      stopPropagation,
      preventDefault
    } as unknown as WheelEvent;

    component.onMouseWheel(event);

    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(emitted).toHaveBeenCalledWith(0.49);
  });

  it('should emit incremented value on wheel down', () => {
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    component.control.nativeElement.value = '0.5';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    const event = {
      deltaY: 1,
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as WheelEvent;

    component.onMouseWheel(event);

    expect(emitted).toHaveBeenCalledWith(0.51);
  });

  it('should ignore wheel events within throttle window', () => {
    jest
      .spyOn(performance, 'now')
      .mockReturnValueOnce(1000)
      .mockReturnValueOnce(1050);
    component.control.nativeElement.value = '0.5';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    const firstEvent = {
      deltaY: -1,
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as WheelEvent;
    const secondEvent = {
      deltaY: -1,
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as WheelEvent;

    component.onMouseWheel(firstEvent);
    component.onMouseWheel(secondEvent);

    expect(emitted).toHaveBeenCalledTimes(1);
    expect(emitted).toHaveBeenCalledWith(0.49);
  });

  it('should clamp wheel value to maximum', () => {
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    component.control.nativeElement.value = '1';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    const event = {
      deltaY: 1,
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as WheelEvent;

    component.onMouseWheel(event);

    expect(emitted).toHaveBeenCalledWith(1);
  });

  it('should round wheel value to configured step', () => {
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    component.step = 0.1;
    component.control.nativeElement.value = '0.55';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    const event = {
      deltaY: 1,
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as WheelEvent;

    component.onMouseWheel(event);

    expect(emitted).toHaveBeenCalledWith(0.7);
  });

  it('should emit rounded value on control change', () => {
    component.control.nativeElement.value = '0.567';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.onValueChange({
      target: component.control.nativeElement
    } as unknown as Event);

    expect(emitted).toHaveBeenCalledWith(0.57);
  });

  it('should clamp value above maximum on control change', () => {
    component.control.nativeElement.value = '5';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.onValueChange({
      target: component.control.nativeElement
    } as unknown as Event);

    expect(emitted).toHaveBeenCalledWith(1);
  });

  it('should clamp value below minimum on control change', () => {
    component.control.nativeElement.value = '-5';
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    component.onValueChange({
      target: component.control.nativeElement
    } as unknown as Event);

    expect(emitted).toHaveBeenCalledWith(0);
  });

  it('should compute knob center from bounding rect', () => {
    const rectSpy = jest
      .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
      .mockReturnValue(createKnobRect());
    const stopPropagation = jest.fn();
    const preventDefault = jest.fn();

    component.updateKnobPosition({
      stopPropagation,
      preventDefault
    } as unknown as MouseEvent);

    expect(rectSpy).toHaveBeenCalledTimes(1);
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it('should map mouse drag position to value', () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    jest
      .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
      .mockReturnValue(createKnobRect());

    component.updateKnobPosition({
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as MouseEvent);
    component.rotateHandler(
      createPointerEvent('mousemove', window.scrollX + 60, window.scrollY)
    );

    expect(emitted).toHaveBeenCalledWith(0.5);
  });

  it('should wrap negative angle and clamp to end degree', () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    jest
      .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
      .mockReturnValue(createKnobRect());

    component.updateKnobPosition({
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as MouseEvent);
    component.rotateHandler(
      createPointerEvent('mousemove', window.scrollX + 60, window.scrollY + 140)
    );

    expect(emitted).toHaveBeenCalledWith(1);
  });

  it('should subtract full turn in upper-right quadrant', () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    jest
      .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
      .mockReturnValue(createKnobRect());

    component.updateKnobPosition({
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as MouseEvent);
    component.rotateHandler(
      createPointerEvent('mousemove', window.scrollX - 10, window.scrollY + 70)
    );

    expect(emitted).toHaveBeenCalledWith(0);
  });

  it('should keep angle without full turn below center', () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    jest
      .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
      .mockReturnValue(createKnobRect());

    component.updateKnobPosition({
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as MouseEvent);
    component.rotateHandler(
      createPointerEvent('mousemove', window.scrollX - 10, window.scrollY)
    );

    expect(emitted).toHaveBeenCalledWith(0.33);
  });

  it('should map touch drag position to value', () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    jest
      .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
      .mockReturnValue(createKnobRect());
    const stopPropagation = jest.fn();
    const preventDefault = jest.fn();
    const event = {
      type: 'touchmove',
      touches: [{ pageX: window.scrollX + 60, pageY: window.scrollY }],
      stopPropagation,
      preventDefault
    } as unknown as TouchEvent;

    component.updateKnobPosition({
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as MouseEvent);
    component.rotateHandler(event);

    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(emitted).toHaveBeenCalledWith(0.5);
  });

  it('should rotate on mouse drag through view listeners', () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    jest
      .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
      .mockReturnValue(createKnobRect());

    component.knob.nativeElement.dispatchEvent(
      new MouseEvent('mousedown', { button: 0, bubbles: true })
    );
    const mousemove = new MouseEvent('mousemove');
    Object.defineProperty(mousemove, 'pageX', {
      value: window.scrollX + 60
    });
    Object.defineProperty(mousemove, 'pageY', { value: window.scrollY });
    document.dispatchEvent(mousemove);
    document.dispatchEvent(new MouseEvent('mouseup'));

    expect(emitted).toHaveBeenCalledWith(0.5);
  });

  it('should ignore non-primary mouse buttons', () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    jest
      .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
      .mockReturnValue(createKnobRect());

    component.knob.nativeElement.dispatchEvent(
      new MouseEvent('mousedown', { button: 2, bubbles: true })
    );
    const mousemove = new MouseEvent('mousemove');
    Object.defineProperty(mousemove, 'pageX', {
      value: window.scrollX + 60
    });
    Object.defineProperty(mousemove, 'pageY', { value: window.scrollY });
    document.dispatchEvent(mousemove);

    expect(emitted).not.toHaveBeenCalled();
  });

  it('should stop handling mouse drag after destroy', () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    jest
      .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
      .mockReturnValue(createKnobRect());

    fixture.destroy();
    component.knob.nativeElement.dispatchEvent(
      new MouseEvent('mousedown', { button: 0, bubbles: true })
    );
    const mousemove = new MouseEvent('mousemove');
    Object.defineProperty(mousemove, 'pageX', {
      value: window.scrollX + 60
    });
    Object.defineProperty(mousemove, 'pageY', { value: window.scrollY });
    document.dispatchEvent(mousemove);

    expect(emitted).not.toHaveBeenCalled();
  });

  it('should rotate on touch drag when touch is supported', () => {
    const original = Object.getOwnPropertyDescriptor(
      window.navigator,
      'maxTouchPoints'
    );
    Object.defineProperty(window.navigator, 'maxTouchPoints', {
      configurable: true,
      value: 1
    });

    try {
      fixture.destroy();
      fixture = TestBed.createComponent(KnobComponent);
      component = fixture.componentInstance;
      element = fixture.nativeElement as HTMLElement;
      fixture.detectChanges();
      const emitted = jest.fn();
      component.valueChanged.subscribe(emitted);
      jest
        .spyOn(component.knob.nativeElement, 'getBoundingClientRect')
        .mockReturnValue(createKnobRect());
      jest.useFakeTimers();
      component.knob.nativeElement.dispatchEvent(new Event('touchstart'));
      const touchmove = new Event('touchmove');
      Object.defineProperty(touchmove, 'touches', {
        value: [{ pageX: window.scrollX + 60, pageY: window.scrollY }]
      });
      document.dispatchEvent(touchmove);
      jest.advanceTimersByTime(50);
      document.dispatchEvent(new Event('touchend'));

      expect(emitted).toHaveBeenCalledWith(0.5);
    } finally {
      if (original) {
        Object.defineProperty(window.navigator, 'maxTouchPoints', original);
      } else {
        Reflect.deleteProperty(window.navigator, 'maxTouchPoints');
      }
    }
  });
});
