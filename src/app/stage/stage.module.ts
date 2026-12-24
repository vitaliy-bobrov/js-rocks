import { A11yModule } from '@angular/cdk/a11y';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AudioModule } from '@audio/audio.module';
import { SharedModule } from '@shared/shared.module';
import { NgsgModule } from 'ng-sortgrid';
import { AmpComponent } from './amp/amp.component';
import { DialogActionsModule } from './dialog-actions/dialog-actions.component';
import { KnobModule } from './knob/knob.component';
import type { LoadablePedalLoader } from './lazy-pedal/lazy-pedal.component';
import {
  LoadablePedalComponent,
  PEDAL_LOADERS
} from './lazy-pedal/lazy-pedal.component';
import { LedModule } from './led/led.component';
import { NavConfigurationsComponent } from './nav-configurations/nav-configurations.component';
import { PageActionsComponent } from './page-actions/page-actions.component';
import { PortalOutletModule } from './portal-outlet/portal-outlet.component';
import { PresetNameDialogComponent } from './preset-name-dialog/preset-name-dialog.component';
import { PickByPropPipe } from './stage/pick-by-prop.pipe';
import { StageComponent } from './stage/stage.component';
import { StageRoutingModule } from './stage-routing.module';
import { WapUrlDialogComponent } from './wap-url-dialog/wap-url-dialog.component';

const pedalLoaders: Record<string, LoadablePedalLoader> = {
  'jbd-2': () =>
    import('./blues-driver/blues-driver.component').then(m => ({
      component: m.BluesDriverComponent,
      module: m.BluesDriverModule
    })),
  'jch-1': () =>
    import('./cool-chorus/cool-chorus.component').then(m => ({
      component: m.CoolChorusComponent,
      module: m.CoolChorusModule
    })),
  'js-phase-pi-by-2': () =>
    import('./phase-pi-by-two/phase-pi-by-two.component').then(m => ({
      component: m.PhasePiByTwoComponent,
      module: m.PhasePiByTwoModule
    })),
  'jdm-2': () =>
    import('./delay/delay.component').then(m => ({
      component: m.DelayComponent,
      module: m.DelayModule
    })),
  'jds-1': () =>
    import('./ds-one/ds-one.component').then(m => ({
      component: m.DsOneComponent,
      module: m.DsOneModule
    })),
  'jcp-1': () =>
    import('./lemon-squeeze/lemon-squeeze.component').then(m => ({
      component: m.LemonSqueezeComponent,
      module: m.LemonSqueezeModule
    })),
  'js-bmf': () =>
    import('./massive-muff-pi/massive-muff-pi.component').then(m => ({
      component: m.MassiveMuffPiComponent,
      module: m.MassiveMuffPiModule
    })),
  'jmt-2': () =>
    import('./metal-area/metal-area.component').then(m => ({
      component: m.MetalAreaComponent,
      module: m.MetalAreaModule
    })),
  'jod-3': () =>
    import('./overdrive/overdrive.component').then(m => ({
      component: m.OverdriveComponent,
      module: m.OverdriveModule
    })),
  'jrv-6': () =>
    import('./reverb/reverb.component').then(m => ({
      component: m.ReverbComponent,
      module: m.ReverbModule
    })),
  'jtr-2': () =>
    import('./tremolo/tremolo.component').then(m => ({
      component: m.TremoloComponent,
      module: m.TremoloModule
    })),
  'soft-yellow-tremolo': () =>
    import('./soft-yellow-tremolo/soft-yellow-tremolo.component').then(m => ({
      component: m.SoftYellowTremoloComponent,
      module: m.SoftYellowTremoloModule
    })),
  'jtu-3': () =>
    import('./tuner/tuner.component').then(m => ({
      component: m.TunerComponent,
      module: m.TunerModule
    })),
  wap: () =>
    import('./dynamic-pedal/dynamic-pedal.component').then(m => ({
      component: m.DynamicPedalComponent,
      module: m.DynamicPedalModule
    }))
};

@NgModule({
  declarations: [
    AmpComponent,
    LoadablePedalComponent,
    PageActionsComponent,
    PresetNameDialogComponent,
    StageComponent,
    PickByPropPipe,
    NavConfigurationsComponent,
    WapUrlDialogComponent
  ],
  imports: [
    A11yModule,
    AudioModule,
    DialogActionsModule,
    FormsModule,
    KnobModule,
    LedModule,
    MatBadgeModule,
    MatButtonModule,
    MatDialogModule,
    MatInputModule,
    MatMenuModule,
    MatSelectModule,
    MatTooltipModule,
    NgsgModule,
    PortalOutletModule,
    SharedModule,
    StageRoutingModule
  ],
  providers: [{ provide: PEDAL_LOADERS, useValue: pedalLoaders }]
})
export class StageModule {}
