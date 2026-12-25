import { ComponentHarness } from '@angular/cdk/testing';

export class LedHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-led';

  async isActive(): Promise<boolean> {
    return (await this.host()).hasClass('active');
  }
}
