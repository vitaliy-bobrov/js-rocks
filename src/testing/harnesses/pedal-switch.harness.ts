import type { AsyncFactoryFn } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';
import { LargeSwitchHarness } from './switch.harness';

export class PedalSwitchHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-pedal-switch';

  private readonly largeSwitch: AsyncFactoryFn<LargeSwitchHarness> =
    this.locatorFor(LargeSwitchHarness);

  async hasSwitchClass(): Promise<boolean> {
    return (await this.host()).hasClass('switch');
  }

  async getName(): Promise<string> {
    return (await this.largeSwitch()).getName();
  }

  async getModel(): Promise<string> {
    return (await this.largeSwitch()).getModel();
  }

  async getAriaPressed(): Promise<string | null> {
    return (await this.largeSwitch()).getAriaPressed();
  }

  async hasCenterAttribute(): Promise<boolean> {
    return (await this.largeSwitch()).hasCenterAttribute();
  }

  async click(): Promise<void> {
    await (await this.largeSwitch()).click();
  }
}
