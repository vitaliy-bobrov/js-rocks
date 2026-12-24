import { routes } from './app.routes';
import { AppShellComponent } from './app-shell/app-shell.component';

describe('app routes', () => {
  it('lazy-loads the stage component for the stage route', async () => {
    const stageRoute = routes.find(route => route.path === 'stage');
    const component = await stageRoute?.loadComponent?.();

    expect(component).toBeDefined();
    expect((component as { name: string }).name).toBe('StageComponent');
  });

  it('renders the app shell for the shell route', () => {
    const shellRoute = routes.find(route => route.path === 'shell');

    expect(shellRoute?.component).toBe(AppShellComponent);
  });

  it('redirects the empty path to the stage', () => {
    const rootRoute = routes.find(route => route.path === '');

    expect(rootRoute).toMatchObject({
      redirectTo: '/stage',
      pathMatch: 'full'
    });
  });
});
