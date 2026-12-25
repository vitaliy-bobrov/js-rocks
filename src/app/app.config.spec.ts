import { MAT_SNACK_BAR_DEFAULT_OPTIONS } from '@angular/material/snack-bar';
import { GOOGLE_TAG_MANAGER_ID } from './analytics/google-tag-manager.service';
import { appConfig } from './app.config';

describe('appConfig', () => {
  it('provides the GTM id and snack bar defaults', () => {
    expect(appConfig.providers).toContainEqual({
      provide: GOOGLE_TAG_MANAGER_ID,
      useValue: 'UA-90372372-2'
    });
    expect(appConfig.providers).toContainEqual({
      provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
      useValue: { duration: 2500 }
    });
  });
});
