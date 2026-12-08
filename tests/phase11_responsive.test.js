const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const game = require("../script.js");

test("Task 79: style.css defines compact mobile HUD grid layout for narrow screens", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.match(css, /@media \(max-width:\s*640px\)/);
  assert.match(css, /\.hud-group\.hud-prisms/);
  assert.match(css, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
});

test("Task 80: Touch buttons enforce >=44px hit targets and manipulation touch-action", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.match(css, /\.dpad-btn\s*\{[^}]*min-height:\s*44px/);
  assert.match(css, /\.prism-touch-btn\s*\{[^}]*min-height:\s*44px/);
  assert.match(css, /touch-action:\s*manipulation/);
});

test("Task 81: toggleTouchRotateDir switches between CW (+1) and CCW (-1) for touch prism buttons", () => {
  assert.equal(game.state.touchRotateDir, 1);
  assert.equal(game.toggleTouchRotateDir(), -1);
  assert.equal(game.toggleTouchRotateDir(), 1);
});

test("Task 82: Mobile gesture conflict prevention locks overscroll and canvas touch-action", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.match(css, /overscroll-behavior:\s*none/);
  assert.match(css, /\.canvas-stage\s*\{[^}]*touch-action:\s*none/s);
  assert.match(css, /\.dpad\s*\{[^}]*touch-action:\s*none/s);
});

test("Task 83: Orientation handling supports landscape compaction and handleViewportResize", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.match(css, /@media \(max-height:\s*540px\) and \(orientation:\s*landscape\)/);
  assert.doesNotThrow(() => game.handleViewportResize());
});

test("Task 84: computeCanvasLayout centers square board without distortion across portrait and landscape", () => {
  const portrait = game.computeCanvasLayout(360, 420, 18, 12, 2);
  assert.ok(portrait.tileSize >= 14);
  assert.ok(portrait.boardOriginX >= 0 && portrait.boardOriginY >= 0);
  assert.ok(18 * portrait.tileSize <= portrait.width);
  assert.ok(12 * portrait.tileSize <= portrait.height);

  const landscape = game.computeCanvasLayout(1200, 620, 12, 9, 1.5);
  assert.ok(landscape.tileSize >= 40);
  assert.ok(landscape.boardOriginX > 0);
});

test("Task 85: getEffectiveDpr caps mobile DPR at 1.5 and desktop at 2.0", () => {
  assert.equal(game.getEffectiveDpr(3, true), 1.5);
  assert.equal(game.getEffectiveDpr(1.25, true), 1.25);
  assert.equal(game.getEffectiveDpr(3, false), 2);
});

test("Task 86: style.css stacks .setting-row vertically and widens .volume-control on mobile", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  const mobileBlock = css.slice(css.indexOf("@media (max-width: 560px)"));
  assert.match(mobileBlock, /\.setting-row\s*\{[^}]*flex-direction:\s*column/s);
  assert.match(mobileBlock, /\.volume-control\s*\{[^}]*width:\s*100%/s);
});

test("Task 87: Safe area support sets viewport-fit=cover and env(safe-area-inset-*) padding", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "..", "style.css"), "utf8");
  assert.match(html, /viewport-fit=cover/);
  assert.match(css, /env\(safe-area-inset-top/);
  assert.match(css, /env\(safe-area-inset-bottom/);
  assert.match(css, /env\(safe-area-inset-left/);
  assert.match(css, /env\(safe-area-inset-right/);
});
