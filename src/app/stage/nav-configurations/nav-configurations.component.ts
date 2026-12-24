import { Component } from '@angular/core';

@Component({
  selector: 'jsr-nav-configurations',
  template: `
    <jsr-portal-outlet container="#nav-configurations-container">
      <ng-content></ng-content>
    </jsr-portal-outlet>
  `
})
export class NavConfigurationsComponent {}
