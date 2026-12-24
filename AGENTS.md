<!-- Verified 2026-12-24 against the Angular 14 upgrade on main. -->

# js-rocks

Web Audio electric guitar effects and cabinet simulator. Angular 14 module-based SPA with Angular Material 14, RxJS 6, and the Web Audio API, hosted on Firebase. The Angular workspace contains the application (`js-rocks`) and a legacy Protractor E2E project (`js-rocks-e2e`).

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
- `pnpm test` runs Jest 29 with `jest-preset-angular` 13; currently 62 suites and 498 tests pass. `pnpm test:coverage` runs Jest with coverage and enforces the global 80% threshold for statements, branches, functions, and lines over `src/app/**/*.ts` (excluding specs, `*.module.ts`, mocks, and the `import.meta` tuner worker factory); current coverage is 100% statements/branches/functions/lines.
- `pnpm lint` (and `pnpm lint:fix`) runs strict type-aware ESLint 8 with `@angular-eslint` 14.4 over `src/**/*.ts`, `src/**/*.html`, and `e2e/**/*.ts` with `--max-warnings=0`; TSLint, codelyzer, and the old Angular CLI TSLint builder were removed in Angular 13.
- `pnpm format` writes Biome formatting/fixes and `pnpm format:check` verifies them. Biome replaced Prettier and owns generic complexity/suspicious/style/correctness lint plus experimental Angular HTML formatting/lint (`html.experimentalFullSupportEnabled`); ESLint owns type-aware, Angular, and import rules.
- `pnpm knip` checks unused files, exports, and dependencies using `knip.jsonc`; `firebase`, `@angular-devkit/architect`, and `cssnano` are documented narrow ignores (compatibility pins and PostCSS plugin loaded by name).
- `pnpm duplication` runs jscpd through `.jscpd.json` over application source (5% total duplication threshold, minimum 5 lines/50 tokens; specs and `src/testing/` mocks are excluded); current baseline is 4.60%.
- `pnpm quality` runs lint, format:check, knip, duplication, and test:coverage together.
- `pnpm e2e` uses the legacy Protractor setup; `jasmine-spec-reporter` is declared, but E2E execution remains legacy and is not part of CI.
- Angular 14's CLI declares `engines.node` `^14.15.0 || >=16.10.0`; the install, test, lint, build, and dev-server commands above were verified on Node 24 locally (Node 26 CI execution is NOT VERIFIED here). `ng version` still reports Node 24/26 as unsupported because its version check hardcodes supported Node majors 14 and 16; this warning is expected and does not block the commands. Angular 14 uses Webpack 5.76, so the Angular 12 OpenSSL legacy-provider wrapper is not needed.
- pnpm 12 blocks package build scripts unless approved. `pnpm-workspace.yaml` approves only `esbuild` and `@angular/cli`, and denies the rest (including `@parcel/watcher`, `core-js-pure`, and `nx`). It also sets `packageImportMethod: copy` and `verifyDepsBeforeRun: false` so ngcc can rewrite packages in place and repeat builds do not fail with `__ivy_ngcc_bak` errors.

## Conventions that differ from defaults

- Code is NgModule-based (no standalone components); declare/import new code through the relevant Angular module.
- New components use SCSS and `ChangeDetectionStrategy.OnPush`, matching the `angular.json` schematics.
- Use the `@audio/*` and `@shared/*` path aliases instead of deep relative imports; Jest maps the same aliases in `package.json`.
- The Jest module mapper redirects `tuner.worker-factory` to a test double so `import.meta.url` never loads under CommonJS; keep production worker creation in `src/app/audio/effects/tuner/tuner.worker-factory.ts`. It also maps `angular-google-tag-manager` to `src/testing/angular-google-tag-manager.mock.ts`, `standardized-audio-context` to the test-only `src/testing/standardized-audio-context.mock.ts` node/context mock, and `nanoid` to its CJS entry for Jest 29.
- `ngx-loadable@3.0.0-next.12` is unmaintained (last publish 2019) and is patched in `patches/ngx-loadable@3.0.0-next.12.patch` so its `ModuleWithProviders` type comes from `@angular/core` with `LoadableModule`. With the patch it builds and runs on Angular 14; Angular 16 removes ngcc and `ANALYZE_FOR_ENTRY_COMPONENTS`, so replace `ngx-loadable` before upgrading to Angular 16 (Angular 15 is the last supported step).
- Lint rules live in `.eslintrc.json` (strict type-aware TypeScript, Angular recommended/accessibility, import rules, and the `jsr` directive/component selector rules). Type-only imports must use top-level `import type`; lint enforces separate type imports.
- Pedal components are normal components (no component inheritance). `PedalShellComponent` wraps the stompbox with inputs/outputs and content projection; `PedalSwitchComponent` wraps large-switch UI; `PedalUiModule` shares common UI modules; `PedalEffectController` handles effect attach/detach. Shared pedal SCSS lives in `src/app/stage/_pedal.scss`.
- Unit tests follow Arrange-Act-Assert: separate the Arrange, Act, and Assert blocks with blank lines. Do not use block comments (`/* ... */`) in test files; use blank lines instead of section markers.

## Known pitfalls

- This branch is the Angular 14 baseline. Do not bump to Angular 15+ without running the next upgrade step.
- Angular 14 migration state: Angular package prefixes use `^`, `tsconfig.json` sets `target` to `es2020`, and `angular.json` omits `defaultProject`. The v14 CLI/core/Material/CDK migrations found no typed-forms, pathMatch, or legacy Material API changes to apply.
- Compatibility pins: Angular framework packages 14.3.0 (declared with `^` per the v14 version-prefix migration), CLI/build-angular 14.2.13, `@angular-devkit/architect` 0.1402.13, Material/CDK 14.2.7, `@angular-eslint` 14.4.0, zone.js 0.11.x, `angular-google-tag-manager` 1.6.1 (1.7+ requires Angular 15), `ng-sortgrid` 14.0.0, and TypeScript 4.6.4 (Angular 14.3 requires `>=4.6.2 <4.9`).
- Hold `@types/node` at 14.18.63: TypeScript 4.6 cannot compile newer @types/node releases; this leaves an accepted peer warning from the transitive `@inquirer/external-editor` package.
- `firebase-tools` 12 pulls `superstatic@9.2.0`, which declares a Node 18/20/22 engine range; pnpm reports the engine warning on Node 24+.
- A failing script may be an Angular 14 toolchain limitation rather than an application regression; verify with `pnpm build`, `pnpm lint`, and `pnpm test` before debugging app code.
- `tsconfig.json` has `strictNullChecks` off, so ESLint disables `@typescript-eslint/no-unnecessary-condition` and `@typescript-eslint/prefer-nullish-coalescing`; their autofixes misread nullable runtime values and removed needed optional chaining. Do not enable them until strict null checking is enabled.
- Biome's `useImportType` and `noUnusedFunctionParameters` rules are disabled because they do not understand Angular constructor DI/metadata; ESLint's type-aware rules cover that ground. Scoped SCSS false positives for Material Sass functions and `::ng-deep` are disabled.
- Biome's HTML `useAriaPropsForRole` rule is disabled only for `amp.component.html` and `stage.component.html` because it cannot see Angular `[attr.aria-checked]` bindings; `@angular-eslint/template/accessibility-role-has-required-aria` is available in 14 but not enabled, so those dynamic ARIA bindings are manually reviewed.
