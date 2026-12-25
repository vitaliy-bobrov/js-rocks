import type { AsyncFactoryFn, TestElement } from '@angular/cdk/testing';
import { ComponentHarness } from '@angular/cdk/testing';

export class SevenSegmentLcdHarness extends ComponentHarness {
  static readonly hostSelector = 'jsr-seven-segment-lcd';

  private readonly activeSegments: AsyncFactoryFn<TestElement[]> =
    this.locatorForAll('.segment.active');

  async isSegmentActive(segment: string): Promise<boolean> {
    return (await this.locatorFor(`.segment-${segment}`)()).hasClass('active');
  }

  async activeSegmentCount(): Promise<number> {
    return (await this.activeSegments()).length;
  }
}
