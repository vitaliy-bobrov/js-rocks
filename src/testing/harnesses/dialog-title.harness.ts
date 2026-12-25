import { ComponentHarness } from '@angular/cdk/testing';

export class DialogTitleHarness extends ComponentHarness {
  static readonly hostSelector = 'h1';

  async getText(): Promise<string> {
    return (await (await this.host()).text()).trim();
  }
}
