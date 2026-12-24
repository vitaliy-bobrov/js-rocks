import { isPlatformServer } from '@angular/common';
import type { OnInit } from '@angular/core';
import { Component, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { MatDrawer } from '@angular/material/sidenav';
import { DomSanitizer } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { GoogleTagManagerService } from 'angular-google-tag-manager';
import { tap } from 'rxjs/operators';
import { environment } from '../environments/environment';
import { SwUpdateService } from './sw-update/sw-update.service';

@Component({
  selector: 'jsr-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  @ViewChild(MatDrawer, { static: true })
  drawer: MatDrawer;

  showIcons = true;

  constructor(
    readonly iconRegistry: MatIconRegistry,
    readonly sanitizer: DomSanitizer,
    private gtmService: GoogleTagManagerService,
    private swUpdateService: SwUpdateService,
    private router: Router,
    @Inject(PLATFORM_ID) private readonly platformId: string
  ) {
    if (isPlatformServer(platformId)) {
      this.showIcons = false;
    }

    const icons = [
      'arrow_forward',
      'menu',
      'speaker',
      'more_vert',
      'radio_button_checked',
      'radio_button_unchecked',
      'list',
      'add',
      'delete',
      'save',
      'blank',
      'settings_input_svideo'
    ];

    for (const icon of icons) {
      iconRegistry.addSvgIcon(
        icon,
        sanitizer.bypassSecurityTrustResourceUrl(`assets/svg/${icon}.svg`)
      );
    }
  }

  ngOnInit() {
    if (environment.production && !isPlatformServer(this.platformId)) {
      this.router.events
        .pipe(
          tap(event => {
            if (event instanceof NavigationEnd) {
              void this.gtmService.pushTag({
                event: 'page',
                pageName: event.url
              });
            }
          })
        )
        .subscribe();

      void this.gtmService.addGtmToDom();

      this.swUpdateService.subscribeForUpdates();
    }
  }
}
