import type { PortalOutlet } from '@angular/cdk/portal';
import { CdkPortal, DomPortalOutlet } from '@angular/cdk/portal';
import type { AfterViewInit, OnDestroy } from '@angular/core';
import {
  ApplicationRef,
  Component,
  ComponentFactoryResolver,
  Injector,
  ViewChild
} from '@angular/core';

@Component({
  selector: 'jsr-nav-configurations',
  template: `
    <ng-template cdkPortal>
      <ng-content></ng-content>
    </ng-template>
  `
})
export class NavConfigurationsComponent implements AfterViewInit, OnDestroy {
  private portalHost: PortalOutlet;
  @ViewChild(CdkPortal) portal: CdkPortal;

  constructor(
    private componentFactoryResolver: ComponentFactoryResolver,
    private injector: Injector,
    private appRef: ApplicationRef
  ) {}

  ngAfterViewInit() {
    // Create a portalHost from a DOM element
    this.portalHost = new DomPortalOutlet(
      document.querySelector('#nav-configurations-container'),
      this.componentFactoryResolver,
      this.appRef,
      this.injector
    );

    // Attach portal to host
    this.portalHost.attach(this.portal);
  }

  ngOnDestroy() {
    this.portalHost.detach();
  }
}
