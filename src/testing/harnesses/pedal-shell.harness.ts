import type { AsyncFactoryFn } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';
import { StompboxHarness } from './stompbox.harness';

export class PedalShellHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-pedal-shell';

  private readonly stompbox: AsyncFactoryFn<StompboxHarness> =
    this.locatorFor(StompboxHarness);

  async clickRemove(): Promise<void> {
    await (await this.stompbox()).clickRemove();
  }

  async hasBossAttribute(): Promise<boolean> {
    return (await this.stompbox()).hasBossAttribute();
  }
}
