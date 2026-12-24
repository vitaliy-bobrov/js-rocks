import type { PipeTransform } from '@angular/core';
import { Pipe } from '@angular/core';

@Pipe({
  name: 'pickByProp',
  pure: true
})
export class PickByPropPipe implements PipeTransform {
  transform<T>(items: T[], prop: string, value: unknown): T[] {
    if (!items) {
      return items;
    }
    return items.filter(
      item => (item as Record<string, unknown>)[prop] === value
    );
  }
}
