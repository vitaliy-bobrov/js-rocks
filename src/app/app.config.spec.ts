import { MAT_SNACK_BAR_DEFAULT_OPTIONS } from '@angular/material/snack-bar';
import { appConfig } from './app.config';

describe('appConfig', () => {
  it('provides the GTM id and snack bar defaults', () => {
    expect(appConfig.providers).toContainEqual({
      provide: 'googleTagManagerId',
      useValue: 'UA-90372372-2'
    });
    expect(appConfig.providers).toContainEqual({
      provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
      useValue: { duration: 2500 }
    });
  });
});
