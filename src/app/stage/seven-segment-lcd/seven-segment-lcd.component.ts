import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input
} from '@angular/core';
import { BitMaskPipe } from './bit-mask.pipe';

@Component({
  selector: 'jsr-seven-segment-lcd',
  templateUrl: './seven-segment-lcd.component.html',
  styleUrls: ['./seven-segment-lcd.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BitMaskPipe]
})
export class SevenSegmentLcdComponent {
  private static dictionary = new Map([
    ['a', 0b1111110],
    ['b', 0b1001111],
    ['c', 0b1101001],
    ['d', 0b0011111],
    ['e', 0b1101101],
    ['f', 0b1101100],
    ['g', 0b1101011]
  ]);

  protected readonly segmentAMask = 0b1000000;
  protected readonly segmentBMask = 0b0100000;
  protected readonly segmentCMask = 0b0010000;
  protected readonly segmentDMask = 0b0001000;
  protected readonly segmentEMask = 0b0000100;
  protected readonly segmentFMask = 0b0000010;
  protected readonly segmentGMask = 0b0000001;

  protected readonly symbol = input<string>(undefined);

  protected readonly normalizedSymbol = computed(() => {
    const value = this.symbol();
    const lowerValue = value ? value.toLowerCase() : value;
    return SevenSegmentLcdComponent.dictionary.get(lowerValue);
  });
}
