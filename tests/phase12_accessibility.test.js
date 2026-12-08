const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const game = require("../script.js");

function createMockCtx() {
  const calls = [];
  const noop = () => {};
  const grad = { addColorStop: noop };
  return {
    calls,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    shadowColor: "",
    shadowBlur: 0,
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    save: noop,
    restore: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    translate: noop,
    rotate: noop,
    setLineDash: noop,
    fillRect: noop,
    strokeRect: noop,
    createRadialGradient: () => grad,
    createLinearGradient: () => grad,
    fillText(text) {
      calls.push(String(text));
    }
  };
}

test("Task 89: Colorblind mode adds non-color geometric symbols and patterns across interactive tiles", () => {
  const off = game.getColorblindTileOverlay(game.TILE_CRYSTAL, { highContrast: false });
  assert.equal(off.active, false);

  const crystal = game.getColorblindTileOverlay(game.TILE_CRYSTAL, { highContrast: true });
  const mirrorFwd = game.getColorblindTileOverlay(game.TILE_MIRROR_FWD, { highContrast: true });
  const mirrorBack = game.getColorblindTileOverlay(game.TILE_MIRROR_BACK, { highContrast: true });
  const matchLit = game.getColorblindTileOverlay(game.TILE_MATCH, { highContrast: true, isLit: true });
  const matchUnlit = game.getColorblindTileOverlay(game.TILE_MATCH, { highContrast: true, isLit: false });
  const exitOpen = game.getColorblindTileOverlay(game.TILE_EXIT, { highContrast: true, open: true });
  const exitLocked = game.getColorblindTileOverlay(game.TILE_EXIT, { highContrast: true, open: false });

  assert.equal(crystal.symbol, "▲");
  assert.equal(mirrorFwd.symbol, "/");
  assert.equal(mirrorBack.symbol, "\\");
  assert.equal(matchLit.symbol, "+1");
  assert.equal(matchUnlit.symbol, "◇");
  assert.notEqual(exitOpen.symbol, exitLocked.symbol);

  // Verify renderTile draws non-color badges when highContrast is enabled
  const prevHC = game.state.progress.highContrast;
  try {
    game.state.progress.highContrast = true;
    game.loadLevel(1);
    const ctx = createMockCtx();
    for (let y = 0; y < game.state.rows; y++) {
      for (let x = 0; x < game.state.cols; x++) {
        game.renderTile(ctx, x, y, 36);
      }
    }
    assert.ok(ctx.calls.some((t) => t === "▲" || t === "/" || t === "\\" || t.includes("EXIT") || t.includes("LOCK")));
  } finally {
    game.state.progress.highContrast = prevHC;
  }
});

test("Task 90: High-contrast mode refines tokens and borders across menus, modals, buttons, and HUD", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.match(css, /body\.high-contrast\s*\{[^}]*--text-main:\s*#ffffff/s);
  assert.match(css, /body\.high-contrast\s+\.modal-card/);
  assert.match(css, /body\.high-contrast\s+\.setting-row/);
  assert.match(css, /body\.high-contrast\s+\.touch-controls/);
  assert.match(css, /body\.high-contrast\s+\.btn-hud/);
  assert.match(css, /body\.high-contrast\s+:focus-visible/);
});

test("Task 91: Screen reader labels cover HUD, settings toggles, volume slider, and canvas", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /id="gameCanvas"[^>]*role="img"[^>]*aria-describedby="canvas-toast"/);
  assert.match(html, /id="btn-hud-undo"[^>]*aria-label=/);
  assert.match(html, /id="btn-hud-sound"[^>]*aria-pressed=/);
  assert.match(html, /id="btn-setting-high-contrast"[^>]*aria-pressed=/);
  assert.match(html, /id="input-setting-volume"[^>]*aria-valuetext=/);

  const attrs = new Map();
  const makeEl = () => ({
    textContent: "",
    value: "",
    setAttribute(k, v) {
      attrs.set(k, v);
    }
  });
  const orig = {
    btnSettingHighContrast: game.dom.btnSettingHighContrast,
    inputSettingVolume: game.dom.inputSettingVolume,
    labelSettingVolume: game.dom.labelSettingVolume
  };
  try {
    game.dom.btnSettingHighContrast = makeEl();
    game.dom.inputSettingVolume = makeEl();
    game.dom.labelSettingVolume = makeEl();
    game.state.progress.highContrast = true;
    game.state.progress.volume = 0.65;
    game.syncSettingsUI();
    assert.equal(attrs.get("aria-valuetext"), "65 percent");
    assert.equal(attrs.get("aria-pressed"), "true");
  } finally {
    game.dom.btnSettingHighContrast = orig.btnSettingHighContrast;
    game.dom.inputSettingVolume = orig.inputSettingVolume;
    game.dom.labelSettingVolume = orig.labelSettingVolume;
    game.state.progress.highContrast = false;
    game.state.progress.volume = 0.8;
  }
});

test("Task 92: Live status announcements update #sr-announcer and integrate with showToast", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.match(html, /id="sr-announcer"[^>]*aria-live="polite"/);
  assert.match(css, /\.sr-only\s*\{/);

  const attrs = {};
  const origAnnouncer = game.dom.srAnnouncer;
  try {
    game.dom.srAnnouncer = {
      textContent: "",
      setAttribute(k, v) {
        attrs[k] = v;
      }
    };
    game.state.toastTimer = 0;
    game.state.toastPriority = 0;
    game.showToast("Hazard corridor destabilized!", "danger", 2);
    assert.equal(attrs["aria-live"], "assertive");
    assert.equal(game.dom.srAnnouncer.textContent, "Hazard corridor destabilized!");

    game.announceStatus("Sector 2 optics calibrated.", "polite");
    assert.equal(attrs["aria-live"], "polite");
    assert.equal(game.state.lastSrAnnouncement.message, "Sector 2 optics calibrated.");
  } finally {
    game.dom.srAnnouncer = origAnnouncer;
    game.state.toastTimer = 0;
    game.state.toastPriority = 0;
  }
});

test("Task 93: Universal :focus-visible rings cover controls, cards, sliders, and focusable canvas", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.match(html, /id="gameCanvas"[^>]*tabindex="0"/);
  assert.match(css, /:focus-visible,/);
  assert.match(css, /#gameCanvas:focus-visible/);
  assert.match(css, /\.btn-danger:focus-visible/);
  assert.match(css, /\.level-card:focus-within/);
});

test("Task 94: Accessible keyboard shortcut reference provides structured bindings and ? modal toggle", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /id="modal-shortcuts"[^>]*role="dialog"/);
  assert.match(html, /id="btn-pause-shortcuts"/);

  const groups = game.getKeyboardShortcutList();
  assert.equal(groups.length, 3);
  assert.ok(groups.some((g) => g.items.some((i) => i.keys.includes("?"))));
  assert.ok(groups.some((g) => g.items.some((i) => i.keys.includes("WASD"))));
});

test("Task 95: Adjustable animation intensity supports full, subtle, and minimal modes cleanly", () => {
  const prevIntensity = game.state.progress.animationIntensity;
  const prevReduced = game.state.progress.reducedMotion;
  try {
    game.setAnimationIntensity("full");
    assert.equal(game.getAnimationIntensity(), "full");
    assert.equal(game.getAnimationScale(), 1);
    assert.equal(game.isReducedMotionActive(), false);

    game.setAnimationIntensity("subtle");
    assert.equal(game.getAnimationIntensity(), "subtle");
    assert.equal(game.getAnimationScale(), 0.45);
    assert.equal(game.isReducedMotionActive(), false);

    game.setAnimationIntensity("minimal");
    assert.equal(game.getAnimationIntensity(), "minimal");
    assert.equal(game.getAnimationScale(), 0);
    assert.equal(game.isReducedMotionActive(), true);
  } finally {
    game.state.progress.animationIntensity = prevIntensity;
    game.state.progress.reducedMotion = prevReduced;
  }
});

test("Task 96: Text scaling allows browser zoom and supports overflow-safe rem layout containers", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.doesNotMatch(html, /user-scalable=no/);
  assert.match(css, /html\s*\{[^}]*font-size:\s*100%/s);
  assert.match(css, /\.title-card\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(css, /\.game-hud\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(css, /overflow-wrap:\s*anywhere/);
});

test("Task 97: Non-audio visual feedback mirrors blocked steps, locked exits, tremors, disruptions, and beam links when muted", () => {
  const prevSound = game.state.progress.soundOn;
  try {
    game.state.progress.soundOn = false;
    game.loadLevel(0);
    game.state.screen = "game";

    // Blocked step records non-audio wallBump visual cue + bump feedback
    game.movePlayer(-1, 0);
    assert.equal(game.state.lastVisualCue.kind, "wallBump");
    assert.ok(game.state.blockedBump);

    // Prism link & tremor visual cues work without audio
    game.rotatePrism("P1", 1);
    assert.equal(game.state.lastVisualCue.kind, "linkBeam");
    assert.ok(game.state.floatingTexts.some((ft) => ft.text === "LINKED"));

    game.loadLevel(1);
    game.state.screen = "game";
    game.triggerMagneticTremor();
    assert.equal(game.state.lastVisualCue.kind, "tremorStrike");
    assert.ok(game.state.floatingTexts.some((ft) => ft.text.includes("SHIFTED")));
  } finally {
    game.state.progress.soundOn = prevSound;
  }
});

test("Task 98: Accessibility preference validation sanitizes corrupted storage, aligns combined modes, and preserves prefs across progress reset", () => {
  const prevStorage = globalThis.localStorage;
  const prevDocument = globalThis.document;
  const store = new Map();
  const bodyClasses = new Set();

  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  globalThis.document = {
    body: {
      classList: {
        toggle: (cls, force) => (force ? bodyClasses.add(cls) : bodyClasses.delete(cls))
      }
    }
  };

  try {
    // 1. Invalid / mismatched fields sanitize cleanly
    store.set(
      game.STORAGE_KEY,
      JSON.stringify({
        animationIntensity: "turbo",
        reducedMotion: true,
        touchMode: "joystick",
        volume: 5,
        highContrast: 1,
        particlesOn: false
      })
    );
    game.loadProgress();
    assert.equal(game.state.progress.animationIntensity, "minimal");
    assert.equal(game.state.progress.reducedMotion, true);
    assert.equal(game.state.progress.touchMode, "auto");
    assert.equal(game.state.progress.volume, 1);
    assert.equal(game.state.progress.highContrast, true);
    assert.equal(game.state.progress.particlesOn, false);

    // 2. Body class combinations apply cleanly
    game.applyAccessibilityPreferences();
    assert.equal(bodyClasses.has("reduced-motion"), true);
    assert.equal(bodyClasses.has("subtle-motion"), false);
    assert.equal(bodyClasses.has("high-contrast"), true);

    game.setAnimationIntensity("subtle");
    game.applyAccessibilityPreferences();
    assert.equal(bodyClasses.has("reduced-motion"), false);
    assert.equal(bodyClasses.has("subtle-motion"), true);
    assert.equal(bodyClasses.has("high-contrast"), true);

    // 3. Resetting campaign progression preserves accessibility preferences
    game.state.progress.unlockedLevel = 3;
    game.resetAllProgress();
    assert.equal(game.state.progress.unlockedLevel, 1);
    assert.equal(game.state.progress.highContrast, true);
    assert.equal(game.state.progress.animationIntensity, "subtle");
    assert.equal(game.state.progress.particlesOn, false);
  } finally {
    globalThis.localStorage = prevStorage;
    globalThis.document = prevDocument;
  }
});
