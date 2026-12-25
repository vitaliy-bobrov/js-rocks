import type { AsyncFactoryFn, TestElement } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';

export class AmpHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-amp';

  private readonly inputs: AsyncFactoryFn<TestElement> =
    this.locatorFor('.inputs');

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  async hasInputsClass(className: string): Promise<boolean> {
    return (await this.inputs()).hasClass(className);
  }
}
