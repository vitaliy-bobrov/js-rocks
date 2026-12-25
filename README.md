# JS Rocks 🤘

JS Rocks - Web Audio electric guitar effects and cabinets.

## Try it now ➡ [js-rocks.web.app](https://js-rocks.web.app)

[![CI](https://github.com/vitaliy-bobrov/js-rocks/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/vitaliy-bobrov/js-rocks/actions/workflows/ci.yml) ![GitHub](https://img.shields.io/github/license/vitaliy-bobrov/js-rocks)

![](https://github.com/vitaliy-bobrov/js-rocks/blob/main/src/assets/og-image.jpg)

## Development

Install dependencies with `pnpm install --frozen-lockfile` and start the dev server with `pnpm start` (http://localhost:4200).

`pnpm test` runs the Jest unit suite, and `pnpm quality` runs lint, format check, the E2E TypeScript check, knip, duplication, and coverage.

### End-to-end tests

Playwright covers the core pedalboard, preset, cabinet, drag-and-drop, and instrument-connection flows in Chromium. `pnpm e2e` starts the Angular dev server on http://localhost:4200 and runs the suite against it. Install the browser once with:

```bash
pnpm exec playwright install --with-deps chromium
```

Use `pnpm e2e:ui` for Playwright UI mode and `pnpm e2e:report` to open the HTML report. The suite runs against the development build, so the production service worker, GTM, and audible audio output are not covered.

## Available stompboxes 🎸

### Tuners

- JOSS Tuner JTU-3

### Compressors

- JOSS Lemon Squeeze JCP-1

### Overdrives

- JOSS Blues Driver JBD-2
- JOSS OverDrive JOD-3

### Distortions

- JOSS Classic Distortion JDS-1
- JOSS Metal Area JMT-2

### Fuzzes

- Ernesto-Saxophonist Massive Muff π

### Choruses

- JOSS Cool Chorus JCH-1

### Phasers

- TSX phase π/2

### Tremolos

- JOSS Tremolo JTR-2
- Crazy Doctor Soft Yellow Tremolo

### Delays

- JOSS Delay JDM-2

### Reverbs

- JOSS Reverb JRV-6

## Available amplifiers / cabinets 🔊

- Captain JCM800
- Friender Winner
- Friender Bassman
- Fox AC30
- FranklinStein
- MegaStorm
- Yellow Submarine
- Eagle Pro
- Sandman 2204

## Browsers support

| [<img src="https://raw.githubusercontent.com/alrra/browser-logos/main/src/firefox/firefox_48x48.png" alt="Firefox" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Firefox | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/main/src/chrome/chrome_48x48.png" alt="Chrome" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Chrome | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/main/src/safari/safari_48x48.png" alt="Safari" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Safari |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

## Key shortcuts

### Presets

Numeric keys shortcuts automatically created for first 9 presets.

1 - 9 -- Selects one of the first 9 custom presets
0 -- Selects default preset

## Planned effects

- Ernesto-Saxophonist Neon Clown (Chorus)
- JOSS DS-1-4A
- Tube Screamer
