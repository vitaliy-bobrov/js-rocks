import { Component } from '@angular/core';
import { PortalOutletComponent } from '../portal-outlet/portal-outlet.component';

@Component({
  selector: 'jsr-page-actions',
  template: `
    <jsr-portal-outlet container="#page-actions-container">
      <ng-content></ng-content>
    </jsr-portal-outlet>
  `,
  imports: [PortalOutletComponent]
})
export class PageActionsComponent {}
