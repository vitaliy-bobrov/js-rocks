import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'jsr-three-knob-layout',
  template: '<ng-content></ng-content>',
  styleUrls: ['./three-knob-layout.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ThreeKnobLayoutComponent {}
