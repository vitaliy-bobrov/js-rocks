import type { AsyncFactoryFn, TestElement } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';

export class LargeSwitchHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-large-switch';

  private readonly button: AsyncFactoryFn<TestElement> =
    this.locatorFor('button');

  async click(): Promise<void> {
    await (await this.button()).click();
  }

  async getAriaPressed(): Promise<string | null> {
    return (await this.button()).getAttribute('aria-pressed');
  }

  async getName(): Promise<string> {
    return (await (await this.locatorFor('.name')()).text()).trim();
  }

  async getModel(): Promise<string> {
    return (await (await this.locatorFor('.model')()).text()).trim();
  }

  async hasCenterAttribute(): Promise<boolean> {
    return (await (await this.host()).getAttribute('center')) !== null;
  }

  async focusHost(): Promise<void> {
    await (await this.host()).focus();
  }

  async isButtonFocused(): Promise<boolean> {
    return (await this.button()).isFocused();
  }
}

export class SmallSwitchHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-small-switch';

  private readonly button: AsyncFactoryFn<TestElement> =
    this.locatorFor('button');

  async click(): Promise<void> {
    await (await this.button()).click();
  }

  async getAriaPressed(): Promise<string | null> {
    return (await this.button()).getAttribute('aria-pressed');
  }

  async hasLed(): Promise<boolean> {
    return (await this.locatorForOptional('jsr-led')()) !== null;
  }

  async isLedActive(): Promise<boolean> {
    const led = await this.locatorForOptional('jsr-led')();
    if (!led) {
      return false;
    }

    return ((await led.getAttribute('class')) ?? '').includes('active');
  }

  async focusHost(): Promise<void> {
    await (await this.host()).focus();
  }

  async isButtonFocused(): Promise<boolean> {
    return (await this.button()).isFocused();
  }
}
