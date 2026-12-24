import type { Routes } from '@angular/router';
import { AppShellComponent } from './app-shell/app-shell.component';

export const routes: Routes = [
  {
    path: 'stage',
    loadComponent: () =>
      import('./stage/stage/stage.component').then(m => m.StageComponent)
  },
  {
    path: 'shell',
    component: AppShellComponent
  },
  {
    path: '',
    redirectTo: '/stage',
    pathMatch: 'full'
  }
];
