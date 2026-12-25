import type { AsyncFactoryFn } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';
import { MatButtonHarness } from '@angular/material/button/testing';

export class StompboxHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-stompbox';

  private readonly removeButton: AsyncFactoryFn<MatButtonHarness> =
    this.locatorFor(MatButtonHarness.with({ selector: 'button.remove' }));

  async clickRemove(): Promise<void> {
    const button = await this.removeButton();
    await button.click();
  }

  async hasBossAttribute(): Promise<boolean> {
    return (await (await this.host()).getAttribute('boss')) !== null;
  }
}
