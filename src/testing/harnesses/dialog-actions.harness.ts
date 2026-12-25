import type { AsyncFactoryFn } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';
import { MatButtonHarness } from '@angular/material/button/testing';

export class DialogActionsHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-dialog-actions';

  private readonly cancelButton: AsyncFactoryFn<MatButtonHarness> =
    this.locatorFor(
      MatButtonHarness.with({ selector: 'button[type="reset"]' })
    );

  private readonly confirmButton: AsyncFactoryFn<MatButtonHarness> =
    this.locatorFor(
      MatButtonHarness.with({ selector: 'button[type="button"]' })
    );

  async clickCancel(): Promise<void> {
    await (await this.cancelButton()).click();
  }

  async clickConfirm(): Promise<void> {
    await (await this.confirmButton()).click();
  }

  async getCancelLabel(): Promise<string> {
    return (await (await this.cancelButton()).getText()).trim();
  }

  async getConfirmLabel(): Promise<string> {
    return (await (await this.confirmButton()).getText()).trim();
  }
}
