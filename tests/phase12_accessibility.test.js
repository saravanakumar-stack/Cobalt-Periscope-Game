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
