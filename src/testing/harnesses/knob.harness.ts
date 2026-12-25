import type { AsyncFactoryFn, TestElement } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';

export class KnobHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-knob';

  private readonly control: AsyncFactoryFn<TestElement> = this.locatorFor(
    'input[type="range"]'
  );

  private readonly knob: AsyncFactoryFn<TestElement> = this.locatorFor('.knob');

  async getAngle(): Promise<string> {
    const style = await (await this.host()).getProperty<CSSStyleDeclaration>(
      'style'
    );

    return style.getPropertyValue('--knob-angle');
  }

  async getHostElement(): Promise<HTMLElement> {
    return TestbedHarnessEnvironment.getNativeElement(
      await this.host()
    ) as HTMLElement;
  }

  async setControlValue(value: string): Promise<void> {
    await (await this.control()).setInputValue(value);
  }

  async commitControlValue(value: string): Promise<void> {
    await this.setControlValue(value);
    await (await this.control()).dispatchEvent('change');
  }

  async focusHost(): Promise<void> {
    await (await this.host()).focus();
  }

  async dispatchWheel(deltaY: number): Promise<void> {
    const host = await this.getHostElement();
    host.dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true }));
  }

  async isControlFocused(): Promise<boolean> {
    return (await this.control()).isFocused();
  }

  private knobRectCalls = 0;

  async setKnobRect(rect: DOMRect): Promise<void> {
    const knob = await this.getKnobElement();
    knob.getBoundingClientRect = () => {
      this.knobRectCalls += 1;
      return rect;
    };
  }

  getKnobRectCallCount(): Promise<number> {
    return Promise.resolve(this.knobRectCalls);
  }

  async dispatchKnobMouseDown(button = 0): Promise<void> {
    const knob = await this.getKnobElement();
    knob.dispatchEvent(new MouseEvent('mousedown', { button, bubbles: true }));
  }

  dispatchDocumentMouseMove(pageX: number, pageY: number): Promise<void> {
    const event = new MouseEvent('mousemove');
    Object.defineProperty(event, 'pageX', { value: pageX });
    Object.defineProperty(event, 'pageY', { value: pageY });
    document.dispatchEvent(event);

    return Promise.resolve();
  }

  dispatchDocumentMouseUp(): Promise<void> {
    document.dispatchEvent(new MouseEvent('mouseup'));

    return Promise.resolve();
  }

  async dispatchKnobTouchStart(): Promise<void> {
    const knob = await this.getKnobElement();
    knob.dispatchEvent(new Event('touchstart'));
  }

  dispatchDocumentTouchMove(pageX: number, pageY: number): Promise<void> {
    const event = new Event('touchmove');
    Object.defineProperty(event, 'touches', {
      value: [{ pageX, pageY }]
    });
    document.dispatchEvent(event);

    return Promise.resolve();
  }

  dispatchDocumentTouchEnd(): Promise<void> {
    document.dispatchEvent(new Event('touchend'));

    return Promise.resolve();
  }

  private async getKnobElement(): Promise<HTMLElement> {
    return TestbedHarnessEnvironment.getNativeElement(
      await this.knob()
    ) as HTMLElement;
  }
}
