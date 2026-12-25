import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import * as axe from 'axe-core';
import { KnobHarness } from '../../../testing/harnesses/knob.harness';
import { KnobComponent } from './knob.component';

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
  };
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
  let harness: KnobHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KnobComponent]
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(KnobComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      KnobHarness
    );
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
    await expectNoAxeViolations(await harness.getHostElement());
  });

  it('should set pointer angle from signal inputs', async () => {
    fixture.componentRef.setInput('min', -10);
    fixture.componentRef.setInput('max', 10);
    fixture.componentRef.setInput('value', 0);
    fixture.detectChanges();

    expect(await harness.getAngle()).toBe('0deg');
  });

  it('should update pointer when value changes', async () => {
    fixture.componentRef.setInput('min', 0);
    fixture.componentRef.setInput('max', 10);
    fixture.componentRef.setInput('value', 20);
    fixture.detectChanges();

    expect(await harness.getAngle()).toBe('135deg');
  });

  it('should ignore changes to other inputs', async () => {
    fixture.componentRef.setInput('min', 0);
    fixture.componentRef.setInput('max', 10);
    fixture.componentRef.setInput('value', 10);
    fixture.detectChanges();

    fixture.componentRef.setInput('label', 'Drive');
    fixture.detectChanges();

    expect(await harness.getAngle()).toBe('135deg');
  });

  it('should focus control on host focus', async () => {
    await harness.focusHost();

    expect(await harness.isControlFocused()).toBe(true);
  });

  it('should emit decremented value on wheel up', async () => {
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    await harness.setControlValue('0.5');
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

  it('should handle wheel events on the host', async () => {
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    await harness.setControlValue('0.5');
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    await harness.dispatchWheel(-1);

    expect(emitted).toHaveBeenCalledWith(0.49);
  });

  it('should emit incremented value on wheel down', async () => {
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    await harness.setControlValue('0.5');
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

  it('should ignore wheel events within throttle window', async () => {
    jest
      .spyOn(performance, 'now')
      .mockReturnValueOnce(1000)
      .mockReturnValueOnce(1050);
    await harness.setControlValue('0.5');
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

  it('should clamp wheel value to maximum', async () => {
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    await harness.setControlValue('1');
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

  it('should round wheel value to configured step', async () => {
    jest.spyOn(performance, 'now').mockReturnValue(1000);
    fixture.componentRef.setInput('step', 0.1);
    await harness.setControlValue('0.55');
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

  it('should emit rounded value on control change', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    await harness.commitControlValue('0.567');

    expect(emitted).toHaveBeenCalledWith(0.57);
  });

  it('should clamp value above maximum on control change', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    await harness.commitControlValue('5');

    expect(emitted).toHaveBeenCalledWith(1);
  });

  it('should clamp value below minimum on control change', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);

    await harness.commitControlValue('-5');

    expect(emitted).toHaveBeenCalledWith(0);
  });

  it('should compute knob center from bounding rect', async () => {
    await harness.setKnobRect(createKnobRect());
    const stopPropagation = jest.fn();
    const preventDefault = jest.fn();

    component.updateKnobPosition({
      stopPropagation,
      preventDefault
    } as unknown as MouseEvent);

    expect(await harness.getKnobRectCallCount()).toBe(1);
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it('should map mouse drag position to value', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    await harness.setKnobRect(createKnobRect());

    component.updateKnobPosition({
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as MouseEvent);
    component.rotateHandler(
      createPointerEvent('mousemove', window.scrollX + 60, window.scrollY)
    );

    expect(emitted).toHaveBeenCalledWith(0.5);
  });

  it('should wrap negative angle and clamp to end degree', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    await harness.setKnobRect(createKnobRect());

    component.updateKnobPosition({
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as MouseEvent);
    component.rotateHandler(
      createPointerEvent('mousemove', window.scrollX + 60, window.scrollY + 140)
    );

    expect(emitted).toHaveBeenCalledWith(1);
  });

  it('should subtract full turn in upper-right quadrant', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    await harness.setKnobRect(createKnobRect());

    component.updateKnobPosition({
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as MouseEvent);
    component.rotateHandler(
      createPointerEvent('mousemove', window.scrollX - 10, window.scrollY + 70)
    );

    expect(emitted).toHaveBeenCalledWith(0);
  });

  it('should keep angle without full turn below center', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    await harness.setKnobRect(createKnobRect());

    component.updateKnobPosition({
      stopPropagation: jest.fn(),
      preventDefault: jest.fn()
    } as unknown as MouseEvent);
    component.rotateHandler(
      createPointerEvent('mousemove', window.scrollX - 10, window.scrollY)
    );

    expect(emitted).toHaveBeenCalledWith(0.33);
  });

  it('should map touch drag position to value', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    await harness.setKnobRect(createKnobRect());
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

  it('should rotate on mouse drag through view listeners', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    await harness.setKnobRect(createKnobRect());

    await harness.dispatchKnobMouseDown(0);
    await harness.dispatchDocumentMouseMove(
      window.scrollX + 60,
      window.scrollY
    );
    await harness.dispatchDocumentMouseUp();

    expect(emitted).toHaveBeenCalledWith(0.5);
  });

  it('should ignore non-primary mouse buttons', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    await harness.setKnobRect(createKnobRect());

    await harness.dispatchKnobMouseDown(2);
    await harness.dispatchDocumentMouseMove(
      window.scrollX + 60,
      window.scrollY
    );

    expect(emitted).not.toHaveBeenCalled();
  });

  it('should stop handling mouse drag after destroy', async () => {
    const emitted = jest.fn();
    component.valueChanged.subscribe(emitted);
    await harness.setKnobRect(createKnobRect());
    await harness.dispatchKnobMouseDown(0);

    fixture.destroy();
    await harness.dispatchDocumentMouseMove(
      window.scrollX + 60,
      window.scrollY
    );

    expect(emitted).not.toHaveBeenCalled();
  });

  it('should rotate on touch drag when touch is supported', async () => {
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
      fixture.detectChanges();
      harness = await TestbedHarnessEnvironment.harnessForFixture(
        fixture,
        KnobHarness
      );
      const emitted = jest.fn();
      component.valueChanged.subscribe(emitted);
      await harness.setKnobRect(createKnobRect());
      jest.useFakeTimers();
      await harness.dispatchKnobTouchStart();
      await harness.dispatchDocumentTouchMove(
        window.scrollX + 60,
        window.scrollY
      );
      jest.advanceTimersByTime(50);
      await harness.dispatchDocumentTouchEnd();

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
