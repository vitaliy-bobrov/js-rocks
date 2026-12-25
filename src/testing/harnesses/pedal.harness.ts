import type { AsyncFactoryFn } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';
import { MatButtonHarness } from '@angular/material/button/testing';

export class PedalHarness extends ComponentHarness {
  static readonly hostSelector = '[class~="pedal"]';

  private readonly removeButton: AsyncFactoryFn<MatButtonHarness> =
    this.locatorFor(MatButtonHarness.with({ selector: 'button.remove' }));

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  async hasPedalClass(): Promise<boolean> {
    return (await this.host()).hasClass('pedal');
  }

  async clickRemove(): Promise<void> {
    await (await this.removeButton()).click();
  }

  async getChildElementCount(): Promise<number> {
    return (await this.host()).getProperty<number>('childElementCount');
  }
}
