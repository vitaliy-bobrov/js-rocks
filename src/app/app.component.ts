import { isPlatformServer } from '@angular/common';
import type { OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  PLATFORM_ID,
  signal,
  viewChild
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule, MatIconRegistry } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatDrawer, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { DomSanitizer } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { environment } from '../environments/environment';
import { GoogleTagManagerService } from './analytics/google-tag-manager.service';
import { SwUpdateService } from './sw-update/sw-update.service';

@Component({
  selector: 'jsr-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatListModule,
    MatSidenavModule,
    MatToolbarModule,
    RouterModule
  ]
})
export class AppComponent implements OnInit {
  readonly iconRegistry = inject(MatIconRegistry);
  readonly sanitizer = inject(DomSanitizer);
  private gtmService = inject(GoogleTagManagerService);
  private swUpdateService = inject(SwUpdateService);
  private router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly drawer = viewChild(MatDrawer);

  protected readonly showIcons = signal(true);

  constructor() {
    const iconRegistry = this.iconRegistry;
    const sanitizer = this.sanitizer;
    const platformId = this.platformId;

    if (isPlatformServer(platformId)) {
      this.showIcons.set(false);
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
      this.router.events.subscribe(event => {
        if (event instanceof NavigationEnd) {
          void this.gtmService.pushTag({
            event: 'page',
            pageName: event.url
          });
        }
      });

      void this.gtmService.addGtmToDom();

      this.swUpdateService.subscribeForUpdates();
    }
  }
}
