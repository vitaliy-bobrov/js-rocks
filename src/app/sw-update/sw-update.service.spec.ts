import type { MatSnackBar, MatSnackBarRef } from '@angular/material/snack-bar';
import type { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';

import { SwUpdateService } from './sw-update.service';

describe('SwUpdateService', () => {
  let available$: Subject<void>;
  let action$: Subject<void>;
  let activateUpdate: jest.Mock;
  let open: jest.Mock;
  let reload: jest.Mock;
  let service: SwUpdateService;

  beforeEach(() => {
    available$ = new Subject<void>();
    action$ = new Subject<void>();
    activateUpdate = jest.fn().mockResolvedValue(undefined);
    open = jest.fn().mockReturnValue({
      onAction: () => action$
    });
    reload = jest.fn();

    const swUpdate = {
      available: available$,
      activateUpdate
    } as unknown as SwUpdate;
    const snackBar = { open } as unknown as MatSnackBar;
    const document = {
      defaultView: {
        window: {
          location: {
            reload
          }
        }
      }
    } as unknown as Document;

    service = new SwUpdateService(swUpdate, snackBar, document);
  });

  afterEach(() => {
    available$.complete();
    action$.complete();
    jest.restoreAllMocks();
  });

  it('should open a snackbar when a new version becomes available', () => {
    service.subscribeForUpdates();

    available$.next();

    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(
      'Newer version of the app is available.',
      'Refresh'
    );
  });

  it('should activate the update and reload the window when the snackbar action is triggered', async () => {
    service.subscribeForUpdates();
    available$.next();

    action$.next();
    await Promise.resolve();

    expect(activateUpdate).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('should not react to availability after the service is destroyed', () => {
    service.subscribeForUpdates();

    service.ngOnDestroy();
    available$.next();

    expect(open).not.toHaveBeenCalled();
  });

  it('should not react to a snackbar action after the service is destroyed', async () => {
    service.subscribeForUpdates();
    available$.next();

    service.ngOnDestroy();
    action$.next();
    await Promise.resolve();

    expect(activateUpdate).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('should only reload after activateUpdate resolves', async () => {
    let resolveUpdate: () => void = () => undefined;
    activateUpdate.mockReturnValue(
      new Promise<void>(resolve => {
        resolveUpdate = () => {
          resolve();
        };
      })
    );
    service.subscribeForUpdates();
    available$.next();

    action$.next();
    await Promise.resolve();

    expect(activateUpdate).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();

    resolveUpdate();
    await Promise.resolve();
    await Promise.resolve();

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('should use the snackbar reference returned by open', () => {
    const onAction = jest.fn().mockReturnValue(action$);
    const snackBarRef = {
      onAction
    } as unknown as MatSnackBarRef<unknown>;
    open.mockReturnValue(snackBarRef);

    service.subscribeForUpdates();
    available$.next();

    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
