# G0865: Cobalt Periscope

A zero-dependency HTML5 Canvas 2D puzzle-stealth game set in a deep subterranean cobalt mine. Steer linked cobalt-alloy periscope lasers across 45° crystal reflectors, stabilize volatile red hazard corridors, claim exact-match move refunds, evade patrolling sentries, and survive magnetic ore tremors.

---

## Gameplay & Mechanics

- **Periscope Prism Alignment (`P1`–`P4`)**: `P1` emits a primary cobalt laser beam. Click or tap periscope nodes on the board (or press `1`–`4`) to rotate prism stalks 90° clockwise (right-click on canvas for counter-clockwise). Illuminated relay nodes redirect the beam onward.
- **Crystal Reflectors (`/` & `\`)**: Machined 45° crystal mounts deflect beams 90° around bulkheads and emit refraction sparks.
- **Volatile Hazard Corridors (`H`)**: Unstabilized corridors pulse red and are lethal to enter. Direct a non-disrupted laser beam across them to lock in a glowing cobalt-blue `SAFE` force-bridge. If the beam under your feet is lost, a brief `2.6s` grace window warns you to re-align or step off.
- **Exact-Match Move Refunds (`◇`)**: Every step deducts `1` from the sector Move Budget. Stepping onto a beam-lit `◇` Sync Pad refunds `+1 Move` (once per pad).
- **Patrolling Mine Sentries**: Autonomous drones follow fixed waypoint routes. Colliding with a sentry ends the run.
- **Exit Receptor (`[R]`)**: In Levels 2 and 3, `[R]` must be energized by an active beam to unlock `EXIT`.
- **Magnetic Ore Tremors & Core Surges**:
  - **Magnetic Tremors** (Levels 2 & 3) emit a warning before knocking active periscopes off-axis.
  - **Core Surges** (Level 3) periodically disrupt all laser beams for `2.4s`, temporarily dropping force-bridges and receptor power.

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
- **Rotate Periscope (CW)**: `Left-Click` node on board or press `1`–`4`
- **Rotate Periscope (CCW)**: `Right-Click` node on board
- **Restart Sector**: `R`
- **Pause / Resume**: `P` or `Esc`

### Mobile / Touch
- **Move**: On-screen Directional Pad (`AUTO`, `ON`, or `OFF` in Settings)
- **Rotate Periscope**: Tap any Periscope Node on the board or its Prism quick-button below the canvas

---

## Architecture & Files

- `index.html` — Application shell, title/level-select/instructions/gameplay screens, HUD, touch deck, and modals.
- `style.css` — Industrial navy/cobalt/silver theme, responsive layout, HUD bars, and modal styling.
- `script.js` — Game state, `LEVELS` definitions, `AudioEngine` (Web Audio synthesizer), beam raytracer, sentry patrol AI, tremor/disruption timers, `localStorage` persistence (`cobalt_periscope_g0865_save_v1`), and Canvas 2D renderer.

---

## Running Locally

No build step or external dependencies are required:

1. **Direct Browser Launch**: Open `index.html` directly in any modern browser.
2. **Local Static Server** (optional):
   ```bash
   python -m http.server 8080
   ```
   Then visit `http://localhost:8080`.
