import type { PortalOutlet } from '@angular/cdk/portal';
import { CdkPortal, DomPortalOutlet } from '@angular/cdk/portal';
import type { AfterViewInit, OnDestroy } from '@angular/core';
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  Injector,
  inject,
  input,
  viewChild
} from '@angular/core';

@Component({
  selector: 'jsr-portal-outlet',
  template: `
    <ng-template cdkPortal>
      <ng-content></ng-content>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkPortal]
})
export class PortalOutletComponent implements AfterViewInit, OnDestroy {
  private injector = inject(Injector);
  private appRef = inject(ApplicationRef);

  protected readonly container = input<string>(undefined);

  private portalHost: PortalOutlet;

  readonly portal = viewChild.required(CdkPortal);

  ngAfterViewInit() {
    this.portalHost = new DomPortalOutlet(
      document.querySelector(this.container()),
      this.appRef,
      this.injector
    );
    this.portalHost.attach(this.portal());
  }

  ngOnDestroy() {
    this.portalHost.detach();
  }
}
