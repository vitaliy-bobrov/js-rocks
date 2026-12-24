import { appConfig } from './app.config';
import { config } from './app.config.server';

describe('server config', () => {
  it('merges the app providers with server rendering providers', () => {
    expect(config.providers.length).toBeGreaterThan(
      appConfig.providers?.length ?? 0
    );
  });
});
