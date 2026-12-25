import { ComponentHarness } from '@angular/cdk/testing';

export class ProjectedContentHarness extends ComponentHarness {
  static readonly hostSelector = '.projected';

  async getText(): Promise<string> {
    return (await this.host()).text();
  }
}
