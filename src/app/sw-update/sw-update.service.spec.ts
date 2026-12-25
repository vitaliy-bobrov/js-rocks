import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MatSnackBarRef } from '@angular/material/snack-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { VersionEvent } from '@angular/service-worker';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';

import { SwUpdateService } from './sw-update.service';

describe('SwUpdateService', () => {
  let action$: Subject<void>;
  let activateUpdate: jest.Mock;
  let open: jest.Mock;
  let reload: jest.Mock;
  let service: SwUpdateService;
  let versionUpdates$: Subject<VersionEvent>;

  const versionReadyEvent: VersionEvent = {
    type: 'VERSION_READY',
    currentVersion: { hash: 'current' },
    latestVersion: { hash: 'latest' }
  };

  beforeEach(() => {
    action$ = new Subject<void>();
    versionUpdates$ = new Subject<VersionEvent>();
    activateUpdate = jest.fn().mockResolvedValue(undefined);
    open = jest.fn().mockReturnValue({
      onAction: () => action$
    });
    reload = jest.fn();

    const swUpdate = {
      versionUpdates: versionUpdates$,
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

    TestBed.configureTestingModule({
      providers: [
        { provide: SwUpdate, useValue: swUpdate },
        { provide: MatSnackBar, useValue: snackBar },
        { provide: DOCUMENT, useValue: document }
      ]
    });
    service = TestBed.inject(SwUpdateService);
  });

  afterEach(() => {
    action$.complete();
    versionUpdates$.complete();
    jest.restoreAllMocks();
  });

  it('should open a snackbar when a new version becomes available', () => {
    service.subscribeForUpdates();

    versionUpdates$.next(versionReadyEvent);

    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith(
      'Newer version of the app is available.',
      'Refresh'
    );
  });

  it('should activate the update and reload the window when the snackbar action is triggered', async () => {
    service.subscribeForUpdates();
    versionUpdates$.next(versionReadyEvent);

    action$.next();
    await Promise.resolve();

    expect(activateUpdate).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('should ignore version events that are not ready', () => {
    const detectedEvent: VersionEvent = {
      type: 'VERSION_DETECTED',
      version: { hash: 'latest' }
    };
    const failedEvent: VersionEvent = {
      type: 'VERSION_INSTALLATION_FAILED',
      version: { hash: 'latest' },
      error: 'install failed'
    };
    const noNewVersionEvent: VersionEvent = {
      type: 'NO_NEW_VERSION_DETECTED',
      version: { hash: 'current' }
    };
    service.subscribeForUpdates();

    versionUpdates$.next(detectedEvent);
    versionUpdates$.next(failedEvent);
    versionUpdates$.next(noNewVersionEvent);

    expect(open).not.toHaveBeenCalled();
  });

  it('should not react to availability after the service is destroyed', () => {
    service.subscribeForUpdates();

    service.ngOnDestroy();
    versionUpdates$.next(versionReadyEvent);

    expect(open).not.toHaveBeenCalled();
  });

  it('should not react to a snackbar action after the service is destroyed', async () => {
    service.subscribeForUpdates();
    versionUpdates$.next(versionReadyEvent);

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
    versionUpdates$.next(versionReadyEvent);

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
    versionUpdates$.next(versionReadyEvent);

    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
