import type { ComponentRef, OnDestroy, Type } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  InjectionToken,
  inject,
  input,
  output,
  ViewContainerRef,
  viewChild
} from '@angular/core';
import type { PedalComponent } from '../pedal.interface';

export type LoadablePedalLoader = () => Promise<Type<PedalComponent<unknown>>>;

export const PEDAL_LOADERS = new InjectionToken<
  Record<string, LoadablePedalLoader>
>('PEDAL_LOADERS');

@Component({
  selector: 'jsr-loadable-pedal',
  template: '<ng-template #content></ng-template>',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoadablePedalComponent implements OnDestroy {
  private readonly loaders =
    inject<Record<string, LoadablePedalLoader>>(PEDAL_LOADERS);

  protected readonly model = input<string>(undefined);

  protected readonly show = input(false);

  readonly init = output<ComponentRef<PedalComponent<unknown>>>();

  readonly content = viewChild('content', { read: ViewContainerRef });

  private componentRef: ComponentRef<PedalComponent<unknown>> | null = null;
  private loadId = 0;
  private destroyed = false;

  constructor() {
    effect(() => {
      const model = this.model();
      const content = this.content();

      if (!(this.show() && content)) {
        return;
      }

      void this.load(model, content);
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.loadId += 1;
    this.destroyView();
  }

  private async load(model: string, content: ViewContainerRef): Promise<void> {
    const loadId = ++this.loadId;
    this.destroyView();

    const loader = this.loaders[model];

    if (!loader) {
      return;
    }

    try {
      const component = await loader();

      if (this.destroyed || loadId !== this.loadId) {
        return;
      }

      this.componentRef = content.createComponent(component);
      this.init.emit(this.componentRef);
    } catch {
      if (this.destroyed || loadId !== this.loadId) {
        return;
      }

      this.destroyView();
    }
  }

  private destroyView(): void {
    this.componentRef?.destroy();
    this.componentRef = null;
  }
}
