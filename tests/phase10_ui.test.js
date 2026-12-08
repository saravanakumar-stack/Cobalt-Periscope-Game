const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

test("Task 69: getPrimaryStartLabel reflects fresh, mid-campaign, and completed progression states", () => {
  game.state.progress.unlockedLevel = 1;
  game.state.progress.completed = {};
  assert.equal(game.getPrimaryStartLabel(), "START MISSION");

  game.state.progress.unlockedLevel = 2;
  game.state.progress.completed = { 1: { bestMovesLeft: 10, bestStars: 3 } };
  assert.equal(game.getPrimaryStartLabel(), "CONTINUE MISSION • LEVEL 2");

  game.state.progress.unlockedLevel = 3;
  game.state.progress.completed = {
    1: { bestMovesLeft: 10, bestStars: 3 },
    2: { bestMovesLeft: 8, bestStars: 2 },
    3: { bestMovesLeft: 6, bestStars: 2 }
  };
  assert.match(game.getPrimaryStartLabel(), /ALL CLEARED/);
});
