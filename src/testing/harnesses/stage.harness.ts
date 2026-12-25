import type { AsyncFactoryFn, TestElement } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';
import { AmpHarness } from './amp.harness';

export interface RenderedPedal {
  model: string | null;
  url: string | null;
  symbol: string | null;
}

export class StageHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-stage';

  private readonly amp: AsyncFactoryFn<AmpHarness> =
    this.locatorFor(AmpHarness);

  private readonly pedals: AsyncFactoryFn<TestElement[]> =
    this.locatorForAll('[data-pedal]');

  private readonly lineToggle: AsyncFactoryFn<TestElement> =
    this.documentRootLocatorFactory().locatorFor('button.line-toggle');

  async getCabinet(): Promise<string> {
    return (await this.amp()).getText();
  }

  async isPlugged(): Promise<string> {
    return (await (await this.lineToggle()).getAttribute('aria-pressed')) ?? '';
  }

  async clickLineToggle(): Promise<void> {
    await (await this.lineToggle()).click();
  }

  async getPedals(): Promise<RenderedPedal[]> {
    const pedals = await this.pedals();

    return Promise.all(
      pedals.map(async pedal => ({
        model: await pedal.getAttribute('data-model'),
        url: await pedal.getAttribute('data-url'),
        symbol: await pedal.getAttribute('data-symbol')
      }))
    );
  }
}
