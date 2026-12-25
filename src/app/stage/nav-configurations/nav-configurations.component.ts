import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PortalOutletComponent } from '../portal-outlet/portal-outlet.component';

@Component({
  selector: 'jsr-nav-configurations',
  template: `
    <jsr-portal-outlet container="#nav-configurations-container">
      <ng-content></ng-content>
    </jsr-portal-outlet>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PortalOutletComponent]
})
export class NavConfigurationsComponent {}
