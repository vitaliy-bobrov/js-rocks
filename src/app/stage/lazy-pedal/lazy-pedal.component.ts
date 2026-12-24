import type {
  ComponentRef,
  NgModuleRef,
  OnChanges,
  OnDestroy,
  Type
} from '@angular/core';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  createNgModule,
  EventEmitter,
  Inject,
  InjectionToken,
  Injector,
  Input,
  Output,
  ViewChild,
  ViewContainerRef
} from '@angular/core';
import type { PedalComponent } from '../pedal.interface';

export interface LoadablePedalModule {
  component: Type<PedalComponent<unknown>>;
  module: Type<unknown>;
}

export type LoadablePedalLoader = () => Promise<LoadablePedalModule>;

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

  private moduleRef: NgModuleRef<unknown> | null = null;
  private componentRef: ComponentRef<PedalComponent<unknown>> | null = null;
  private loadId = 0;
  private destroyed = false;

  constructor(
    @Inject(PEDAL_LOADERS)
    private readonly loaders: Record<string, LoadablePedalLoader>,
    private readonly injector: Injector,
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
      const { component, module } = await loader();

      if (this.destroyed || loadId !== this.loadId) {
        return;
      }

      this.moduleRef = createNgModule(module, this.injector);
      this.componentRef = this.content.createComponent(component, {
        ngModuleRef: this.moduleRef
      });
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
    this.moduleRef?.destroy();
    this.componentRef = null;
    this.moduleRef = null;
  }
}
