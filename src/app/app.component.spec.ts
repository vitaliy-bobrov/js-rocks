import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { LocationStrategy } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import type { Event as RouterEvent } from '@angular/router';
import {
  ActivatedRoute,
  NavigationEnd,
  NavigationStart,
  Router
} from '@angular/router';
import { of, Subject } from 'rxjs';
import { environment } from '../environments/environment';
import { AppComponentHarness } from '../testing/harnesses/app.harness';
import { GoogleTagManagerService } from './analytics/google-tag-manager.service';
import { AppComponent } from './app.component';
import { SwUpdateService } from './sw-update/sw-update.service';

describe('AppComponent', () => {
  const originalProduction = environment.production;
  const expectedIcons = [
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

  let iconRegistry: {
    addSvgIcon: jest.Mock<unknown, [string, unknown]>;
    getNamedSvgIcon: jest.Mock<unknown, [string, string?]>;
  };
  let sanitizer: {
    bypassSecurityTrustResourceUrl: jest.Mock<string, [string]>;
  };
  let gtmService: {
    pushTag: jest.Mock<undefined, [{ event: string; pageName: string }]>;
    addGtmToDom: jest.Mock<undefined, []>;
  };
  let swUpdateService: { subscribeForUpdates: jest.Mock<undefined, []> };
  let routerEvents: Subject<RouterEvent>;
  let router: {
    events: Subject<RouterEvent>;
    createUrlTree: jest.Mock<unknown, unknown[]>;
    serializeUrl: jest.Mock<string, [unknown]>;
    navigateByUrl: jest.Mock<Promise<boolean>, [unknown, unknown?]>;
    isActive: jest.Mock<boolean, [unknown, unknown?]>;
    navigated: boolean;
    url: string;
  };

  beforeEach(async () => {
    environment.production = false;
    iconRegistry = {
      addSvgIcon: jest.fn<unknown, [string, unknown]>(),
      getNamedSvgIcon: jest.fn<unknown, [string, string?]>(() =>
        of(document.createElementNS('http://www.w3.org/2000/svg', 'svg'))
      )
    };
    sanitizer = {
      bypassSecurityTrustResourceUrl: jest.fn<string, [string]>(
        url => `safe:${url}`
      )
    };
    gtmService = {
      pushTag: jest.fn<undefined, [{ event: string; pageName: string }]>(),
      addGtmToDom: jest.fn<undefined, []>()
    };
    swUpdateService = {
      subscribeForUpdates: jest.fn<undefined, []>()
    };
    routerEvents = new Subject<RouterEvent>();
    router = {
      events: routerEvents,
      createUrlTree: jest.fn<unknown, unknown[]>(() => ({})),
      serializeUrl: jest.fn<string, [unknown]>(() => '/'),
      navigateByUrl: jest.fn<Promise<boolean>, [unknown, unknown?]>(() =>
        Promise.resolve(true)
      ),
      isActive: jest.fn<boolean, [unknown, unknown?]>(() => false),
      navigated: false,
      url: '/'
    };

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        { provide: MatIconRegistry, useValue: iconRegistry },
        { provide: DomSanitizer, useValue: sanitizer },
        { provide: GoogleTagManagerService, useValue: gtmService },
        { provide: SwUpdateService, useValue: swUpdateService },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {},
            outlet: 'primary',
            url: of([]),
            params: of({}),
            queryParams: of({}),
            fragment: of(null),
            data: of({}),
            pathFromRoot: [],
            parent: null,
            firstChild: null,
            children: [],
            title: of(undefined)
          }
        },
        {
          provide: LocationStrategy,
          useValue: {
            prepareExternalUrl: (url: string) => url,
            path: () => '',
            getBaseHref: () => '',
            onPopState: (): void => undefined
          }
        },
        { provide: PLATFORM_ID, useValue: 'browser' }
      ]
    }).compileComponents();
  });

  afterEach(() => {
    environment.production = originalProduction;
    routerEvents.complete();
    jest.restoreAllMocks();
  });

  it('creates the component and registers all svg icons', async () => {
    const fixture = TestBed.createComponent(AppComponent);

    const component = fixture.componentInstance;

    fixture.detectChanges();
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      AppComponentHarness
    );

    expect(component).toBeTruthy();
    expect(await harness.hasMenuIcon()).toBe(true);
    expect(await harness.hasStageIcon()).toBe(true);
    expect(iconRegistry.addSvgIcon).toHaveBeenCalledTimes(expectedIcons.length);
    expect(sanitizer.bypassSecurityTrustResourceUrl).toHaveBeenCalledTimes(
      expectedIcons.length
    );

    expectedIcons.forEach((icon, index) => {
      expect(iconRegistry.addSvgIcon).toHaveBeenNthCalledWith(
        index + 1,
        icon,
        `safe:assets/svg/${icon}.svg`
      );
    });
  });

  it('hides icons on the server platform', async () => {
    TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });
    const fixture = TestBed.createComponent(AppComponent);

    fixture.detectChanges();
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      AppComponentHarness
    );

    expect(await harness.hasMenuIcon()).toBe(false);
    expect(await harness.hasStageIcon()).toBe(false);
  });

  it('skips analytics and updates on the server in production', () => {
    environment.production = true;
    TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });
    const fixture = TestBed.createComponent(AppComponent);

    fixture.detectChanges();

    expect(gtmService.addGtmToDom).not.toHaveBeenCalled();
    expect(swUpdateService.subscribeForUpdates).not.toHaveBeenCalled();
  });

  it('does not initialize analytics or updates outside production', () => {
    const fixture = TestBed.createComponent(AppComponent);

    fixture.detectChanges();

    expect(gtmService.pushTag).not.toHaveBeenCalled();
    expect(gtmService.addGtmToDom).not.toHaveBeenCalled();
    expect(swUpdateService.subscribeForUpdates).not.toHaveBeenCalled();
  });

  it('initializes analytics and update checks in production', () => {
    environment.production = true;
    const fixture = TestBed.createComponent(AppComponent);

    fixture.detectChanges();

    expect(gtmService.addGtmToDom).toHaveBeenCalledTimes(1);
    expect(swUpdateService.subscribeForUpdates).toHaveBeenCalledTimes(1);
    expect(gtmService.pushTag).not.toHaveBeenCalled();
  });

  it('pushes page tags for NavigationEnd events in the production pipeline', () => {
    environment.production = true;
    const fixture = TestBed.createComponent(AppComponent);

    fixture.detectChanges();

    routerEvents.next(new NavigationEnd(1, '/stage', '/stage'));
    routerEvents.next(new NavigationEnd(2, '/settings', '/settings'));

    expect(gtmService.pushTag).toHaveBeenCalledWith({
      event: 'page',
      pageName: '/stage'
    });
    expect(gtmService.pushTag).toHaveBeenCalledWith({
      event: 'page',
      pageName: '/settings'
    });
  });

  it('ignores non-navigation-end events in the production pipeline', () => {
    environment.production = true;
    const fixture = TestBed.createComponent(AppComponent);

    fixture.detectChanges();

    routerEvents.next(new NavigationStart(1, '/stage'));

    expect(gtmService.pushTag).not.toHaveBeenCalled();
  });
});
