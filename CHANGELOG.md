# Changelog

All notable improvements to **G0865: Cobalt Periscope** on this fork are documented below.

## Unreleased / Fork Improvements

### Added
- Project documentation (`README.md`, `CHANGELOG.md`) and zero-dependency `package.json` (`npm test`, `npm run lint:syntax`, `npm run serve`) + `.gitignore`.
- Automated Node.js test suite (`tests/levels.test.js`, `tests/optics.test.js`, `tests/gameplay.test.js`, `tests/simulation.test.js`) covering level integrity/solvability, beam raytracing, movement/hazards, modal shortcuts, accessibility settings, and full 3-sector end-to-end simulation.
- Distinct deployment pad marker on `START` (`S`) tiles and subtle dashed sentry patrol tracks on the mine floor.
- Non-mutating periscope beam preview when hovering periscope nodes or prism controls.
- Visual Hazard Grace countdown ring and remaining seconds indicator around the player when standing on a newly destabilized hazard tile.
- Interactive HUD prism direction chips (`Click` CW / `Right-Click` CCW) and keyboard shortcuts (`Shift+1–4`, `Q`/`E`, `M` mute, `Esc` back navigation).
- Mission elapsed timer in HUD, best completion time records, 1–3 star efficiency rating system, and aggregate sector telemetry panel on Level Select.
- Accessibility suite: **Reduced Motion & Effects** mode (`prefers-reduced-motion` aware), **High-Contrast & Colorblind** mode with non-color-only indicators, modal keyboard focus trapping/restoration, and **Master Volume** slider (`0%–100%`) with locked-exit audio cue.
- Automatic mission pause when the browser tab becomes hidden or loses window focus.

### Fixed
- Guarded `script.js` DOM/browser globals so core game logic is testable in Node.js while preserving direct `file://` browser launching.
- Prevented overlapping `playLevelTransition` timeout race conditions on rapid restarts or level switches.
- Displayed accurate locked-exit toast messages during Core Surge laser disruptions when `[R]` is already aligned.
- Replaced hardcoded level counts and Core Surge disruption duration strings with dynamic values derived from `LEVELS`.
- Prevented modal keyboard shortcut conflicts, key-repeat toggle glitches, modifier key hijacks (`Ctrl+R`), and unintended restarts behind Victory/Complete modals.
- Hardened Web Audio initialization and node cleanup against browser audio restriction errors.
