import type { PortalOutlet } from '@angular/cdk/portal';
import { CdkPortal, DomPortalOutlet } from '@angular/cdk/portal';
import type { AfterViewInit, OnDestroy } from '@angular/core';
import {
  ApplicationRef,
  Component,
  ComponentFactoryResolver,
  Injector,
  Input,
  ViewChild
} from '@angular/core';

@Component({
  selector: 'jsr-portal-outlet',
  template: `
    <ng-template cdkPortal>
      <ng-content></ng-content>
    </ng-template>
  `,
  imports: [CdkPortal]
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
