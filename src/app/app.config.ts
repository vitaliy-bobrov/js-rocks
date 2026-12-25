import type { ApplicationConfig } from '@angular/core';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS } from '@angular/material/snack-bar';
import {
  PreloadAllModules,
  provideRouter,
  withPreloading
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { environment } from '../environments/environment';
import { GOOGLE_TAG_MANAGER_ID } from './analytics/google-tag-manager.service';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: GOOGLE_TAG_MANAGER_ID, useValue: 'UA-90372372-2' },
    { provide: MAT_SNACK_BAR_DEFAULT_OPTIONS, useValue: { duration: 2500 } },
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideServiceWorker('ngsw-worker.js', {
      enabled: environment.production
    })
  ]
};
