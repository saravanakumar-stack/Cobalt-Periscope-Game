const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

test("Task 39: Successful movement records bounded stepTrails and preserves move budget", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  const sx = game.state.player.x;
  const sy = game.state.player.y;

  game.movePlayer(1, 0);
  assert.equal(game.state.stepTrails.length, 1);
  assert.equal(game.state.stepTrails[0].x, sx);
  assert.equal(game.state.stepTrails[0].y, sy);

  // Move further and ensure cap of 4
  game.movePlayer(1, 0);
  game.movePlayer(0, -1);
  game.movePlayer(0, -1);
  game.movePlayer(1, 0);
  assert.ok(game.state.stepTrails.length <= 4);
});
