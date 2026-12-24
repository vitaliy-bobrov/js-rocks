import type { ComponentRef, OnChanges, OnDestroy, Type } from '@angular/core';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Inject,
  InjectionToken,
  Input,
  Output,
  ViewChild,
  ViewContainerRef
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
export class LoadablePedalComponent implements OnChanges, OnDestroy {
  @Input()
  model: string;

  @Input()
  show = false;

  @Output()
  init = new EventEmitter<ComponentRef<PedalComponent<unknown>>>();

  @ViewChild('content', { read: ViewContainerRef, static: true })
  content: ViewContainerRef;

  private componentRef: ComponentRef<PedalComponent<unknown>> | null = null;
  private loadId = 0;
  private destroyed = false;

  constructor(
    @Inject(PEDAL_LOADERS)
    private readonly loaders: Record<string, LoadablePedalLoader>,
    private readonly cdRef: ChangeDetectorRef
  ) {}

  ngOnChanges(): void {
    if (!this.show) {
      return;
    }

    void this.load();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.loadId += 1;
    this.destroyView();
  }

  private async load(): Promise<void> {
    const loadId = ++this.loadId;
    this.destroyView();

    const loader = this.loaders[this.model];

    if (!loader) {
      return;
    }

    try {
      const component = await loader();

      if (this.destroyed || loadId !== this.loadId) {
        return;
      }

      this.componentRef = this.content.createComponent(component);
      this.init.emit(this.componentRef);
      this.cdRef.markForCheck();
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
