import { isPlatformServer } from '@angular/common';
import {
  DOCUMENT,
  Injectable,
  InjectionToken,
  inject,
  PLATFORM_ID
} from '@angular/core';

type GoogleTagManagerData = Record<string, unknown>;

export const GOOGLE_TAG_MANAGER_ID = new InjectionToken<string>(
  'googleTagManagerId'
);

@Injectable({ providedIn: 'root' })
export class GoogleTagManagerService {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly id = inject(GOOGLE_TAG_MANAGER_ID, {
    optional: true
  });
  private loaded = false;
  private loading: Promise<boolean> | null = null;

  addGtmToDom(): Promise<boolean> {
    if (this.loaded) {
      return Promise.resolve(true);
    }

    if (isPlatformServer(this.platformId) || !this.id) {
      return Promise.resolve(false);
    }

    if (this.loading !== null) {
      return this.loading;
    }

    this.loading = this.loadGtm();
    return this.loading;
  }

  private loadGtm(): Promise<boolean> {
    this.pushOnDataLayer({
      'gtm.start': Date.now(),
      event: 'gtm.js'
    });

    const script = this.document.createElement('script');
    script.id = 'GTMscript';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(this.id)}`;

    return new Promise<boolean>((resolve, reject) => {
      script.addEventListener('load', () => {
        this.loaded = true;
        this.loading = null;
        resolve(true);
      });
      script.addEventListener('error', () => {
        this.loading = null;
        script.remove();
        reject(new Error('Failed to load Google Tag Manager.'));
      });
      this.document.head.insertBefore(script, this.document.head.firstChild);
    });
  }

  async pushTag(item: GoogleTagManagerData): Promise<void> {
    if (isPlatformServer(this.platformId) || !this.id) {
      return;
    }

    if (!this.loaded) {
      await this.addGtmToDom();
    }

    this.pushOnDataLayer(item);
  }

  private pushOnDataLayer(item: GoogleTagManagerData): void {
    const view = this.document.defaultView as
      | (Window & { dataLayer?: GoogleTagManagerData[] })
      | null;

    if (!view) {
      return;
    }

    view.dataLayer ??= [];
    view.dataLayer.push(item);
  }
}
