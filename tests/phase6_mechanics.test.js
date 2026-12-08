const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

test("Task 29: normalizeDirection and multi-directional prism rotation/selection validate all orientations", () => {
  assert.equal(game.normalizeDirection(0), 0);
  assert.equal(game.normalizeDirection(-1), 3);
  assert.equal(game.normalizeDirection(5), 1);
  assert.equal(game.normalizeDirection(1.5), null);
  assert.equal(game.normalizeDirection(NaN), null);

  game.state.screen = "game";
  game.loadLevel(0);
  const p1 = game.state.periscopes[0];
  p1.dir = 0;

  // 180-degree flip via delta=2
  assert.equal(game.rotatePrism("P1", 2), true);
  assert.equal(p1.dir, 2);

  // Multi-step negative rotation via delta=-3
  assert.equal(game.rotatePrism("P1", -3), true);
  assert.equal(p1.dir, 3);

  // Direct cardinal selection
  assert.equal(game.setPrismDirection("P1", 1), true);
  assert.equal(p1.dir, 1);

  // No-op or invalid inputs return false cleanly
  assert.equal(game.setPrismDirection("P1", 1), false);
  assert.equal(game.setPrismDirection("P1", "invalid"), false);
  assert.equal(game.rotatePrism("UNKNOWN", 1), false);
  assert.equal(game.rotatePrism("P1", 4), false);
});
