import { Component } from '@angular/core';

@Component({
  selector: 'jsr-page-actions',
  template: `
    <jsr-portal-outlet container="#page-actions-container">
      <ng-content></ng-content>
    </jsr-portal-outlet>
  `
})
export class PageActionsComponent {}
