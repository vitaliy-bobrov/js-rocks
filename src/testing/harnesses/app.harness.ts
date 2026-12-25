import type { AsyncFactoryFn, TestElement } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';

export class AppComponentHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-root';

  private readonly menuIcon: AsyncFactoryFn<TestElement | null> =
    this.locatorForOptional('button[aria-label="Toggle menu"] mat-icon');

  private readonly stageIcon: AsyncFactoryFn<TestElement | null> =
    this.locatorForOptional('a mat-icon');

  async hasMenuIcon(): Promise<boolean> {
    return (await this.menuIcon()) !== null;
  }

  async hasStageIcon(): Promise<boolean> {
    return (await this.stageIcon()) !== null;
  }
}
