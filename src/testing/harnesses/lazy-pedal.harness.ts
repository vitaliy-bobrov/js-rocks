import { ComponentHarness } from '@angular/cdk/testing';

export class LazyPedalHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-loadable-pedal';

  async getText(): Promise<string> {
    return (await this.host()).text();
  }
}
