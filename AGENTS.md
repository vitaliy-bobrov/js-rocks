<!-- Verified 2026-12-24 against 6c07d31 (Angular 12 baseline) plus the Node 24/pnpm toolchain modernization. -->

# js-rocks

Web Audio electric guitar effects and cabinet simulator. Angular 12 module-based SPA with Angular Material 11, RxJS 6, and the Web Audio API, hosted on Firebase. The Angular workspace contains the application (`js-rocks`) and a legacy Protractor E2E project (`js-rocks-e2e`).

## Where things are

- Pedal UI and stage: `src/app/stage/`; Web Audio effects, device routing, and presets: `src/app/audio/`.
- Global styles and Material theme: `src/styles.scss`, `src/_theme.scss`.
- Unit tests: colocated `*.spec.ts` files; Jest config is in `package.json`.
- E2E tests: `e2e/` (legacy Protractor setup).
- CI: `.github/workflows/ci.yml` (Node 24 + pnpm; install, test, lint, build).
- Contributing and PR process: follow `CONTRIBUTING.md`.

## Running and verifying

- Use Node 24+ (`.nvmrc`) and pnpm 12 (`packageManager` in `package.json`). Install with `pnpm install --frozen-lockfile`. Yarn and npm lockfiles are removed; do not use Yarn or `npm ci`.
- `pnpm build` builds the browser app; the tuner worker is emitted as a separate chunk.
- `pnpm build:prod` builds with the production configuration.
- `pnpm test` runs Jest and currently exits 0: 11 suites pass, 29 suites are skipped with `xdescribe`, 0 fail.
- `pnpm lint` runs the Angular CLI TSLint builder and currently passes with a deprecation warning; TSLint is end-of-life, and migrating to ESLint is out of scope for this branch.
- `pnpm e2e` uses the legacy Protractor setup and requires `jasmine-spec-reporter`, which is missing from `package.json`.
- Angular 12's Webpack 5 requires the Node OpenSSL legacy provider flag. The package scripts inject it with `cross-env`; if you run `pnpm exec ng ...` directly, set `NODE_OPTIONS=--openssl-legacy-provider` yourself.
- pnpm 12 blocks package build scripts unless approved. `pnpm-workspace.yaml` approves only `esbuild` and `@angular/cli`, and denies the rest. It also sets `packageImportMethod: copy` and `verifyDepsBeforeRun: false` so ngcc can rewrite packages in place and repeat builds do not fail with `__ivy_ngcc_bak` errors.

## Conventions that differ from defaults

- Code is NgModule-based (no standalone components); declare/import new code through the relevant Angular module.
- New components use SCSS and `ChangeDetectionStrategy.OnPush`, matching the `angular.json` schematics.
- Use the `@audio/*` and `@shared/*` path aliases instead of deep relative imports; Jest maps the same aliases in `package.json`.
- The Jest module mapper redirects `tuner.worker-factory` to a test double so `import.meta.url` never loads under CommonJS; keep production worker creation in `src/app/audio/effects/tuner/tuner.worker-factory.ts`.

## Known pitfalls

- This branch is the repaired Angular 12 baseline. Do not bump Angular, Angular Material/CDK, TypeScript, zone.js, or `@angular-devkit/architect` majors before executing the planned Angular upgrade.
- Compatibility pins: TypeScript 4.3.5 (Angular 12 requires `>=4.2.3 <4.4.0`), zone.js 0.11.x, `@angular-devkit/architect` 0.1202.x, and `angular-google-tag-manager` 1.4.2 (1.4.3 uses `exports` without `main` and breaks the Jest 26 resolver; 1.4.4+ requires Angular 13+).
- The dependency graph still shows expected peer warnings for the old `ng-sortgrid` package and deprecation notices from Angular 12-era packages.
- A failing script may be an Angular 12 toolchain limitation rather than an application regression; verify with `pnpm build` and `pnpm test` before debugging app code.
