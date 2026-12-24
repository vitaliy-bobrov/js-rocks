import { pedalLoaders } from './pedal-loaders';

describe('pedalLoaders', () => {
  it('loads a pedal component for every model', async () => {
    const entries = Object.entries(pedalLoaders);
    const components = await Promise.all(entries.map(([, loader]) => loader()));

    expect(entries).toHaveLength(14);
    components.forEach(component => {
      expect(typeof component).toBe('function');
      expect(component.name).toBeTruthy();
    });
  });
});
