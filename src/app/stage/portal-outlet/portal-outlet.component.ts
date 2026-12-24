import type { PortalOutlet } from '@angular/cdk/portal';
import { CdkPortal, DomPortalOutlet, PortalModule } from '@angular/cdk/portal';
import type { AfterViewInit, OnDestroy } from '@angular/core';
import {
  ApplicationRef,
  Component,
  ComponentFactoryResolver,
  Injector,
  Input,
  NgModule,
  ViewChild
} from '@angular/core';

@Component({
  selector: 'jsr-portal-outlet',
  template: `
    <ng-template cdkPortal>
      <ng-content></ng-content>
    </ng-template>
  `
})
export class PortalOutletComponent implements AfterViewInit, OnDestroy {
  @Input()
  container: string;

  private portalHost: PortalOutlet;

  @ViewChild(CdkPortal)
  portal: CdkPortal;

  constructor(
    private componentFactoryResolver: ComponentFactoryResolver,
    private injector: Injector,
    private appRef: ApplicationRef
  ) {}

  ngAfterViewInit() {
    this.portalHost = new DomPortalOutlet(
      document.querySelector(this.container),
      this.componentFactoryResolver,
      this.appRef,
      this.injector
    );
    this.portalHost.attach(this.portal);
  }

  ngOnDestroy() {
    this.portalHost.detach();
  }
}

@NgModule({
  declarations: [PortalOutletComponent],
  imports: [PortalModule],
  exports: [PortalOutletComponent]
})
export class PortalOutletModule {}
