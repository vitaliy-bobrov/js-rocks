<!-- Verified 2026-12-24 against the Angular 13 upgrade on fix/toolchain-node24-pnpm. -->

# js-rocks

Web Audio electric guitar effects and cabinet simulator. Angular 13 module-based SPA with Angular Material 13, RxJS 6, and the Web Audio API, hosted on Firebase. The Angular workspace contains the application (`js-rocks`) and a legacy Protractor E2E project (`js-rocks-e2e`).

## Where things are

- Pedal UI and stage: `src/app/stage/`; Web Audio effects, device routing, and presets: `src/app/audio/`.
- Global styles and Material theme: `src/styles.scss`, `src/_theme.scss`.
- Unit tests: colocated `*.spec.ts` files; Jest config is in `package.json`; package mocks live in `src/testing/` and beside the tuner worker factory.
- E2E tests: `e2e/` (legacy Protractor setup).
- CI: `.github/workflows/ci.yml` (Node 24 + pnpm; install, test, lint, build).
- Contributing and PR process: follow `CONTRIBUTING.md`.

## Running and verifying

- Use Node 24+ (`.nvmrc`) and pnpm 12 (`packageManager` in `package.json`). Install with `pnpm install --frozen-lockfile`. Yarn and npm lockfiles are removed; do not use Yarn or `npm ci`.
- `pnpm build` builds the browser app; the tuner worker is emitted as a separate chunk.
- `pnpm build:prod` builds with the production configuration.
- `pnpm test` runs Jest 29 with `jest-preset-angular` 13 and currently exits 0: 11 suites pass, 29 suites are skipped with `xdescribe`, 0 fail.
- `pnpm lint` runs ESLint through `@angular-eslint/builder:lint` and passes for both projects. TSLint, codelyzer, and the old Angular CLI TSLint builder were removed in Angular 13.
- `pnpm e2e` uses the legacy Protractor setup and requires `jasmine-spec-reporter`, which is missing from `package.json`.
- Angular 13's Node engine range predates Node 24, so `ng version` prints an unsupported-Node warning; the install, test, lint, build, and dev-server commands above were verified on Node 24. The Angular 12 OpenSSL legacy-provider wrapper is no longer needed because Angular 13 uses Webpack 5.76.
- pnpm 12 blocks package build scripts unless approved. `pnpm-workspace.yaml` approves only `esbuild` and `@angular/cli`, and denies the rest (including `@parcel/watcher`, `core-js-pure`, and `nx`). It also sets `packageImportMethod: copy` and `verifyDepsBeforeRun: false` so ngcc can rewrite packages in place and repeat builds do not fail with `__ivy_ngcc_bak` errors.

## Conventions that differ from defaults

- Code is NgModule-based (no standalone components); declare/import new code through the relevant Angular module.
- New components use SCSS and `ChangeDetectionStrategy.OnPush`, matching the `angular.json` schematics.
- Use the `@audio/*` and `@shared/*` path aliases instead of deep relative imports; Jest maps the same aliases in `package.json`.
- The Jest module mapper redirects `tuner.worker-factory` to a test double so `import.meta.url` never loads under CommonJS; keep production worker creation in `src/app/audio/effects/tuner/tuner.worker-factory.ts`. It also maps `angular-google-tag-manager` to `src/testing/angular-google-tag-manager.mock.ts` and `nanoid` to its CJS entry for Jest 29.
- `ngx-loadable@3.0.0-next.12` is patched in `patches/ngx-loadable@3.0.0-next.12.patch` so its `ModuleWithProviders` type comes from `@angular/core` with `LoadableModule`; keep the patch and pnpm workspace entry until the library ships an Angular 13-compatible release.
- Lint rules live in `.eslintrc.json` (Angular recommended config plus the `jsr` directive/component selector rules).

## Known pitfalls

- This branch is the Angular 13 baseline. Do not bump to Angular 14+ without running the next upgrade step.
- Compatibility pins: TypeScript 4.6.4 (Angular 13 requires `>=4.4.2 <4.7`), zone.js 0.11.x, `@angular-devkit/architect` 0.1303.x, and `angular-google-tag-manager` 1.5.1 (1.6.0+ requires Angular 14).
- Hold `@types/node` at 14.18.63: TypeScript 4.6 cannot compile newer @types/node releases; this leaves an accepted peer warning from the transitive `@inquirer/external-editor` package. `ng-sortgrid@4.0.3` also keeps its accepted Angular `^10.0.0` peer warning (its next release is 14.0.0).
- `firebase-tools` 12 pulls `superstatic@9.2.0`, which declares a Node 18/20/22 engine range; pnpm reports the engine warning on Node 24.
- A failing script may be an Angular 13 toolchain limitation rather than an application regression; verify with `pnpm build`, `pnpm lint`, and `pnpm test` before debugging app code.
