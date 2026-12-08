# G0865: Cobalt Periscope

A zero-dependency HTML5 Canvas 2D puzzle-stealth game set in a deep subterranean cobalt mine. Steer linked cobalt-alloy periscope lasers across 45° crystal reflectors, stabilize volatile red hazard corridors, claim exact-match move refunds, evade patrolling sentries, and survive magnetic ore tremors.

---

## Gameplay & Mechanics

- **Periscope Prism Alignment (`P1`–`P4`)**: `P1` emits a primary cobalt laser beam. Click or tap periscope nodes on the board, click interactive HUD prism chips, or press `1`–`4` to rotate prism stalks 90° clockwise (`Right-Click`, `Shift+1–4`, or `Q` for counter-clockwise). Hovering a node previews its next rotated beam path.
- **Crystal Reflectors (`/` & `\`)**: Machined 45° crystal mounts deflect beams 90° around bulkheads and emit refraction sparks.
- **Volatile Hazard Corridors (`H`)**: Unstabilized corridors are lethal to enter. Direct a non-disrupted laser beam across them to lock in a glowing cobalt-blue `SAFE` force-bridge. If the beam under your feet is lost, a `2.6s` grace countdown ring warns you to re-align or step off.
- **Exact-Match Move Refunds (`◇`)**: Every step deducts `1` from the sector Move Budget. Stepping onto a beam-lit `◇` Sync Pad refunds `+1 Move` (once per pad).
- **Patrolling Mine Sentries**: Autonomous drones follow fixed waypoint routes (marked by subtle floor patrol tracks). Colliding with a sentry ends the run.
- **Exit Receptor (`[R]`)**: In Levels 2 and 3, `[R]` must be energized by an active beam to unlock `EXIT`.
- **Magnetic Ore Tremors & Core Surges**:
  - **Magnetic Tremors** (Levels 2 & 3) emit a warning before knocking active periscopes off-axis.
  - **Core Surges** (Level 3) periodically disrupt all laser beams for `2.4s`, temporarily dropping force-bridges and receptor power.
- **Mission Timer, 1–3 Star Ratings & Telemetry**: Tracks live mission time, records best completion times and 1–3 star efficiency ratings per sector, and displays aggregate progress on the Level Select telemetry panel.

---

## Sectors

| Sector | Name | Difficulty | Grid | Move Budget | Periscopes | Sentries | Hazards & Events |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `LVL 1` | Beginner Mine | Easy | 12×9 | 24 | 2 (`P1`–`P2`) | 2 | Tutorial sector, no receptor lock |
| `LVL 2` | Magnetic Mine | Medium | 16×11 | 18 | 3 (`P1`–`P3`) | 4 | Exit Receptor `[R]`, 14s Magnetic Tremors |
| `LVL 3` | Cobalt Core | Hard | 18×12 | 15 | 4 (`P1`–`P4`) | 5 | Exit Receptor `[R]`, 10s Tremors, 12s Core Surges |

---

## Controls

### Desktop
- **Move**: `W` `A` `S` `D` or `Arrow Keys`
- **Rotate Periscope (CW)**: `Left-Click` node/HUD chip, `1`–`4`, or `E` (hovered/primary node)
- **Rotate Periscope (CCW)**: `Right-Click` node/HUD chip, `Shift+1–4`, or `Q` (hovered/primary node)
- **Mute / Unmute Audio**: `M`
- **Restart Sector**: `R`
- **Pause / Back**: `P` or `Esc` (`Esc` also navigates back from Level Select, Instructions, and Settings)

### Mobile / Touch
- **Move**: On-screen Directional Pad (`AUTO`, `ON`, or `OFF` in Settings)
- **Rotate Periscope**: Tap any Periscope Node on the board or its Prism quick-button below the canvas

---

## Accessibility & Settings

All preferences and records persist locally in `localStorage` (`cobalt_periscope_g0865_save_v1`) without transmitting any personal data:

- **Audio Toggle & Master Volume Slider (`0%`–`100%`)**: Graceful fallback when browser Web Audio is restricted.
- **Tremor Visual Shake Toggle**: Enable or disable camera rumble during magnetic tremors.
- **Reduced Motion & Effects Mode**: Respects `prefers-reduced-motion` and disables decorative scanlines, shake, and ambient particles.
- **High-Contrast & Colorblind Mode**: Adds stronger borders, amber/cyan high-contrast palettes, `! HAZ` / `✓ SAFE` badges, and directional arrows directly on nodes and HUD chips.
- **Keyboard Focus Management**: Modal Tab-focus trapping, focus restoration on close, and visible `:focus-visible` indicators.
- **Auto-Pause**: Automatically pauses active missions when the browser tab becomes hidden or loses window focus.

---

## Architecture & Files

- `index.html` — Application shell, title/level-select/instructions/gameplay screens, HUD, touch deck, and modals.
- `style.css` — Industrial navy/cobalt/silver theme, responsive layout, HUD bars, modal styling, and accessibility modes.
- `script.js` — Game state, `LEVELS` definitions, `AudioEngine` (Web Audio synthesizer), shared beam raytracer, sentry patrol AI, tremor/disruption timers, `localStorage` persistence, and Canvas 2D renderer (with guarded Node.js exports for testing while preserving direct `file://` browser playability).
- `tests/` — Node.js built-in test runner suites:
  - `tests/levels.test.js` — Level data integrity and BFS solvability verification.
  - `tests/optics.test.js` — Beam propagation, 45° reflections, relay chaining, loop guards, and non-mutating previews.
  - `tests/gameplay.test.js` — Movement, Exact-Match refunds, hazards, tremors, disruptions, shortcuts, audio, accessibility, and telemetry.
  - `tests/simulation.test.js` — End-to-end playthrough simulation across all 3 sectors and HTML/JS DOM contract check.

---

## Running Locally & Testing

No build step or external dependencies are required:

1. **Direct Browser Launch (`file://`)**: Open `index.html` directly in any modern browser.
2. **Local Static Server**:
   ```bash
   npm run serve
   ```
   Then visit `http://localhost:8080`.
3. **Run Automated Tests & Syntax Check**:
   ```bash
   npm test
   npm run lint:syntax
   ```

## Known Limitations

- Audio requires a user interaction gesture in browsers with strict autoplay policies (handled silently without errors until unlocked).
- Automated tests run headlessly in Node.js (`node --test`); visual Canvas rendering is verified via syntax/contract checks and manual browser inspection.
