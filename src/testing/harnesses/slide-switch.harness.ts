import type { AsyncFactoryFn, TestElement } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';

export class SlideSwitchHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-slide-switch';

  private readonly labels: AsyncFactoryFn<TestElement[]> =
    this.locatorForAll('label');
  private readonly labelFocusCounts = new Map<number, number>();

  async getOptionCount(): Promise<number> {
    return (await this.labels()).length;
  }

  async focusHost(): Promise<void> {
    await (await this.host()).focus();
  }

  async trackLabelFocus(index: number): Promise<void> {
    const labels = await this.labels();
    const label = labels[index];

    if (!label) {
      return;
    }

    const element = TestbedHarnessEnvironment.getNativeElement(
      label
    ) as HTMLElement;
    element.focus = () => {
      this.labelFocusCounts.set(
        index,
        (this.labelFocusCounts.get(index) ?? 0) + 1
      );
    };
  }

  getLabelFocusCount(index: number): Promise<number> {
    return Promise.resolve(this.labelFocusCounts.get(index) ?? 0);
  }
}
