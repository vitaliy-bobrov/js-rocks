<!-- Verified 2026-12-24 against the Angular 16 upgrade. -->

# js-rocks

Web Audio electric guitar effects and cabinet simulator. Angular 16 module-based SPA with Angular Material 16 (MDC components), RxJS 7, and the Web Audio API, hosted on Firebase. The Angular workspace contains the application (`js-rocks`) and a legacy Protractor E2E project (`js-rocks-e2e`).

## Where things are

- Pedal UI and stage: `src/app/stage/`; Web Audio effects, device routing, and presets: `src/app/audio/`.
- Global styles and Material theme: `src/styles.scss`, `src/_theme.scss`.
- Unit tests: colocated `*.spec.ts` files; Jest config is in `package.json`; package mocks live in `src/testing/` and beside the tuner worker factory.
- E2E tests: `e2e/` (legacy Protractor setup).
- CI: `.github/workflows/ci.yml` (Node 26 from `.nvmrc` + pnpm; install, lint, format:check, knip, duplication, test:coverage, build).
- Contributing and PR process: follow `CONTRIBUTING.md`.

## Running and verifying

- CI uses Node 26 (`.nvmrc`); `engines.node` allows Node 24+ for local work. Use pnpm 12 (`packageManager` in `package.json`) and install with `pnpm install --frozen-lockfile`. Yarn and npm lockfiles are removed; do not use Yarn or `npm ci`.
- `pnpm build` builds the browser app; the tuner worker is emitted as a separate chunk.
- `pnpm build:prod` builds with the production configuration.
- `pnpm deploy` builds the production app-shell target with `pnpm build:ci`, then runs `firebase deploy --only hosting:js-rocks --project js-rocks --non-interactive`. It uses the Firebase CLI login (or `FIREBASE_TOKEN` in CI). The `@angular/fire:deploy` target remained in `angular.json`, but that builder requires `FIREBASE_TOKEN` in non-interactive mode.
- `pnpm test` runs Jest 29 with `jest-preset-angular` 14; currently 63 suites and 508 tests pass. `pnpm test:coverage` runs Jest with coverage and enforces the global 80% threshold for statements, branches, functions, and lines over `src/app/**/*.ts` (excluding specs, `*.module.ts`, mocks, and the `import.meta` tuner worker factory); current coverage is 100% statements/branches/functions/lines.
- `pnpm lint` (and `pnpm lint:fix`) runs strict type-aware ESLint 8 with `@angular-eslint` 16.3 over `src/**/*.ts`, `src/**/*.html`, and `e2e/**/*.ts` with `--max-warnings=0`; TSLint, codelyzer, and the old Angular CLI TSLint builder were removed in Angular 13.
- `pnpm format` writes Biome formatting/fixes and `pnpm format:check` verifies them. Biome replaced Prettier and owns generic complexity/suspicious/style/correctness lint plus experimental Angular HTML formatting/lint (`html.experimentalFullSupportEnabled`); ESLint owns type-aware, Angular, and import rules.
- `pnpm knip` checks unused files, exports, and dependencies using `knip.jsonc`; `firebase`, `@angular-devkit/architect`, and `cssnano` are documented narrow ignores (compatibility pins and PostCSS plugin loaded by name).
- `pnpm duplication` runs jscpd through `.jscpd.json` over application source (5% total duplication threshold, minimum 5 lines/50 tokens; specs and `src/testing/` mocks are excluded); current baseline is 4.54%.
- `pnpm quality` runs lint, format:check, knip, duplication, and test:coverage together.
- `pnpm e2e` uses the legacy Protractor setup; `jasmine-spec-reporter` is declared, but E2E execution remains legacy and is not part of CI.
- Angular 16's CLI declares `engines.node` `^16.14.0 || >=18.10.0`; the install, test, lint, build, and dev-server commands above were verified on Node 24 locally (Node 26 CI execution is NOT VERIFIED here). `ng version` still reports Node 24 as unsupported even though its declared range allows Node >=18.10.0; this warning is expected and does not block the commands. The Angular 12 OpenSSL legacy-provider wrapper is not needed.
- pnpm 12 blocks package build scripts unless approved. `pnpm-workspace.yaml` approves only `esbuild` and `@angular/cli`, and denies the rest (including `@parcel/watcher`, `core-js-pure`, and `nx`). It also keeps `packageImportMethod: copy` and `verifyDepsBeforeRun: false`; these remain from the ngcc era, and Angular 16 no longer runs ngcc.

## Conventions that differ from defaults

- Code is NgModule-based (no standalone components); declare/import new code through the relevant Angular module.
- New components use SCSS and `ChangeDetectionStrategy.OnPush`, matching the `angular.json` schematics.
- Use the `@audio/*` and `@shared/*` path aliases instead of deep relative imports; Jest maps the same aliases in `package.json`.
- The Jest module mapper redirects `tuner.worker-factory` to a test double so `import.meta.url` never loads under CommonJS; keep production worker creation in `src/app/audio/effects/tuner/tuner.worker-factory.ts`. It also maps `angular-google-tag-manager` to `src/testing/angular-google-tag-manager.mock.ts`, `standardized-audio-context` to the test-only `src/testing/standardized-audio-context.mock.ts` node/context mock, and `nanoid` to its CJS entry for Jest 29.
- Stage pedals are lazy-loaded by `LoadablePedalComponent` (`src/app/stage/lazy-pedal/lazy-pedal.component.ts`) using `createNgModule` and `ViewContainerRef.createComponent`. `StageModule` provides `PEDAL_LOADERS`, a model-id map to dynamic imports of each pedal's `{ component, module }` pair; each pedal still emits its own lazy chunk. `ngx-loadable` and its pnpm patch were removed for Angular 16 because ngcc and `ANALYZE_FOR_ENTRY_COMPONENTS` were removed.
- Lint rules live in `.eslintrc.json` (strict type-aware TypeScript, Angular recommended/accessibility, import rules, and the `jsr` directive/component selector rules). Type-only imports must use top-level `import type`; lint enforces separate type imports.
- Pedal components are normal components (no component inheritance). `PedalShellComponent` wraps the stompbox with inputs/outputs and content projection; `PedalSwitchComponent` wraps large-switch UI; `PedalUiModule` shares common UI modules; `PedalEffectController` handles effect attach/detach. Shared pedal SCSS lives in `src/app/stage/_pedal.scss`.
- Unit tests follow Arrange-Act-Assert: separate the Arrange, Act, and Assert blocks with blank lines. Do not use block comments (`/* ... */`) in test files; use blank lines instead of section markers.

## Known pitfalls

- This branch is the Angular 16 baseline. Do not bump to Angular 17+ without running the next upgrade step.
- Angular 16 migration state: Angular package prefixes use `^`, `tsconfig.json` sets `target` to `ES2022` with `useDefineForClassFields: false` and omits the TypeScript 5.1-deprecated `suppressImplicitAnyIndexErrors`, the server tsconfig `target` override is removed, `relativeLinkResolution` is removed from the Router config, and `src/main.server.ts` exports only `AppServerModule` (both `renderModule` and `renderModuleFactory` are gone); the custom `.browserslistrc` remains. The Material v15 migrations moved imports to MDC components (`@angular/material/*`) and `src/_theme.scss` uses the v15 Sass module API (`@use '@angular/material' as mat`, `mat.define-dark-theme`, MDC component theme mixins including the split button/fab/icon-button mixins, and `mat.typography-hierarchy`); `mat-subheading-2` became `mat-subtitle-1`, `mat-list-icon` became `matListItemIcon`, and `.mat-form-field` became `.mat-mdc-form-field`. Material 16 requires no further theming migration here. No `@angular/material/legacy-*` imports or `TODO(mdc-migration)` comments remain.
- Angular 15+ scopes component `@keyframes` names with the component scope. The stompbox `slide-edge` keyframes and animation references live in `src/app/stage/stompbox/stompbox.component.scss` and must stay matched in compiled output.
- Compatibility pins: Angular framework packages 16.2.12 (declared with `^`), CLI/build-angular 16.2.16, `@angular-devkit/architect` 0.1602.16, Material/CDK 16.2.14, `@angular-eslint` 16.3.0, zone.js 0.13.3, `angular-google-tag-manager` 1.8.0 (1.9+ requires Angular 17), `ng-sortgrid` 16.0.0, RxJS 7.8.2 (Angular 16 supports `^7.4.0`; `ng-sortgrid` imports `map` from `rxjs`), `@angular/fire` 7.6.1, `jest-preset-angular` 14.0.1, and TypeScript 5.1.6 (Angular 16.2 requires `>=4.9.3 <5.2`).
- Hold `@types/node` at 14.18.63 through the Angular 16 upgrade; this leaves an accepted peer warning from the transitive `@inquirer/external-editor` package.
- `firebase-tools` 12 pulls `superstatic@9.2.0`, which declares a Node 18/20/22 engine range; pnpm reports the engine warning on Node 24+.
- `AppComponent` only initializes GTM analytics and service-worker updates in production browser builds; `angular-google-tag-manager` 1.8 accesses `document`, which breaks app-shell server rendering if invoked during SSR.
- TypeScript 5.1 DOM typings omit the non-standard `MediaTrackConstraints.latency` property and can resolve `navigator` as `WorkerNavigator` when the webworker lib is referenced; `AudioContextManager` keeps the `latency: 0` constraint through a local `AudioConstraints` interface and types its `mediaDevices` getter as `Navigator`.
- A failing script may be an Angular 16 toolchain limitation rather than an application regression; verify with `pnpm build`, `pnpm lint`, and `pnpm test` before debugging app code.
- `tsconfig.json` has `strictNullChecks` off, so ESLint disables `@typescript-eslint/no-unnecessary-condition` and `@typescript-eslint/prefer-nullish-coalescing`; their autofixes misread nullable runtime values and removed needed optional chaining. Do not enable them until strict null checking is enabled.
- Biome's `useImportType` and `noUnusedFunctionParameters` rules are disabled because they do not understand Angular constructor DI/metadata; ESLint's type-aware rules cover that ground. Scoped SCSS false positives for Material Sass functions and `::ng-deep` are disabled.
- Biome's HTML `useAriaPropsForRole` rule is disabled only for `amp.component.html` and `stage.component.html` because it cannot see Angular `[attr.aria-checked]` bindings; `@angular-eslint/template/role-has-required-aria` is available in 16 but not enabled, so those dynamic ARIA bindings are manually reviewed. `@angular-eslint` 16 renamed the template accessibility rules (no `accessibility-` prefix) and removed `label-for`.
