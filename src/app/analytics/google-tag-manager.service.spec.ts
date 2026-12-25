import { DOCUMENT, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  GOOGLE_TAG_MANAGER_ID,
  GoogleTagManagerService
} from './google-tag-manager.service';

describe('GoogleTagManagerService', () => {
  const gtmId = 'GTM-TEST';
  let createElement: jest.Mock<HTMLScriptElement, [string]>;
  let insertBefore: jest.Mock;
  let remove: jest.Mock<undefined, []>;
  let script: HTMLScriptElement;
  let listeners: Map<string, () => void>;
  let dataLayer: unknown[];

  beforeEach(() => {
    listeners = new Map();
    dataLayer = [];
    remove = jest.fn<undefined, []>();
    script = {
      id: '',
      async: false,
      src: '',
      remove,
      addEventListener: jest.fn(
        (type: string, listener: EventListenerOrEventListenerObject) => {
          if (typeof listener === 'function') {
            listeners.set(type, listener as () => void);
          }
        }
      )
    } as unknown as HTMLScriptElement;
    createElement = jest.fn<HTMLScriptElement, [string]>(() => script);
    insertBefore = jest.fn();

    TestBed.configureTestingModule({
      providers: [
        { provide: DOCUMENT, useValue: fakeDocument() },
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: GOOGLE_TAG_MANAGER_ID, useValue: gtmId }
      ]
    });
  });

  function fakeDocument(): Document {
    return {
      createElement,
      head: { firstChild: null, insertBefore },
      defaultView: { dataLayer }
    } as unknown as Document;
  }

  function emit(type: string): void {
    listeners.get(type)?.();
  }

  it('injects the GTM loader and boots the data layer once', async () => {
    const service = TestBed.inject(GoogleTagManagerService);

    const loaded = service.addGtmToDom();
    emit('load');

    await expect(loaded).resolves.toBe(true);
    expect(createElement).toHaveBeenCalledWith('script');
    expect(script.id).toBe('GTMscript');
    expect(script.async).toBe(true);
    expect(script.src).toBe(
      'https://www.googletagmanager.com/gtm.js?id=GTM-TEST'
    );
    expect(insertBefore).toHaveBeenCalledWith(script, null);
    expect(dataLayer).toHaveLength(1);
    expect(dataLayer[0]).toMatchObject({ event: 'gtm.js' });
    expect(typeof (dataLayer[0] as Record<string, unknown>)['gtm.start']).toBe(
      'number'
    );

    await expect(service.addGtmToDom()).resolves.toBe(true);
    expect(createElement).toHaveBeenCalledTimes(1);
    expect(dataLayer).toHaveLength(1);
  });

  it('waits for the loader before pushing a tag', async () => {
    const service = TestBed.inject(GoogleTagManagerService);

    const pushed = service.pushTag({ event: 'page', pageName: '/stage' });
    emit('load');

    await pushed;
    expect(dataLayer).toHaveLength(2);
    expect(dataLayer[0]).toMatchObject({ event: 'gtm.js' });
    expect(dataLayer[1]).toEqual({ event: 'page', pageName: '/stage' });
  });

  it('pushes tags directly once the loader is ready', async () => {
    const service = TestBed.inject(GoogleTagManagerService);
    const loaded = service.addGtmToDom();
    emit('load');
    await loaded;

    await service.pushTag({ event: 'page', pageName: '/settings' });

    expect(createElement).toHaveBeenCalledTimes(1);
    expect(dataLayer.at(-1)).toEqual({
      event: 'page',
      pageName: '/settings'
    });
  });

  it('rejects when the GTM loader fails', async () => {
    const service = TestBed.inject(GoogleTagManagerService);

    const loaded = service.addGtmToDom();
    emit('error');

    await expect(loaded).rejects.toThrow('Failed to load Google Tag Manager.');
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('shares one loader across concurrent calls', async () => {
    const service = TestBed.inject(GoogleTagManagerService);

    const loaded = service.addGtmToDom();
    const first = service.pushTag({ event: 'page', pageName: '/stage' });
    const second = service.pushTag({ event: 'page', pageName: '/settings' });

    expect(createElement).toHaveBeenCalledTimes(1);
    expect(insertBefore).toHaveBeenCalledTimes(1);
    expect(dataLayer).toHaveLength(1);

    emit('load');
    await Promise.all([loaded, first, second]);

    expect(dataLayer).toHaveLength(3);
    expect(dataLayer.slice(1)).toEqual([
      { event: 'page', pageName: '/stage' },
      { event: 'page', pageName: '/settings' }
    ]);
  });

  it('retries the loader after a load failure', async () => {
    const service = TestBed.inject(GoogleTagManagerService);
    const first = service.addGtmToDom();
    emit('error');
    await expect(first).rejects.toThrow('Failed to load Google Tag Manager.');

    const retried = service.addGtmToDom();
    emit('load');

    await expect(retried).resolves.toBe(true);
    expect(createElement).toHaveBeenCalledTimes(2);
    expect(insertBefore).toHaveBeenCalledTimes(2);
  });

  it('does nothing on the server', async () => {
    TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });
    const service = TestBed.inject(GoogleTagManagerService);

    await expect(service.addGtmToDom()).resolves.toBe(false);
    await expect(
      service.pushTag({ event: 'page', pageName: '/stage' })
    ).resolves.toBeUndefined();

    expect(createElement).not.toHaveBeenCalled();
    expect(dataLayer).toEqual([]);
  });

  it('does nothing without a GTM id', async () => {
    TestBed.overrideProvider(GOOGLE_TAG_MANAGER_ID, { useValue: null });
    const service = TestBed.inject(GoogleTagManagerService);

    await expect(service.addGtmToDom()).resolves.toBe(false);
    await expect(
      service.pushTag({ event: 'page', pageName: '/stage' })
    ).resolves.toBeUndefined();

    expect(createElement).not.toHaveBeenCalled();
    expect(dataLayer).toEqual([]);
  });

  it('does not push when the document has no window', async () => {
    TestBed.overrideProvider(DOCUMENT, {
      useValue: {
        createElement,
        head: { firstChild: null, insertBefore }
      }
    });
    const service = TestBed.inject(GoogleTagManagerService);

    const loaded = service.addGtmToDom();
    emit('load');

    await expect(loaded).resolves.toBe(true);
    expect(createElement).toHaveBeenCalledTimes(1);
    expect(dataLayer).toEqual([]);
  });
});
