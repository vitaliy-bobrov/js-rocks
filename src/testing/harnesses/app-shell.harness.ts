import { ComponentHarness } from '@angular/cdk/testing';

export class AppShellHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-app-shell';

  async getText(): Promise<string> {
    return (await this.host()).text();
  }
}
