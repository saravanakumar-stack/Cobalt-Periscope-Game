const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

test("Task 49: isPlayerInSentryVision detects player in unobstructed forward cone and blocks through walls", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  const sentry = game.state.sentries[0]; // (2,6) moving UP toward (2,3)
  sentry.x = 2;
  sentry.y = 5;
  sentry.angle = -Math.PI / 2; // Facing UP

  // Directly in front at (2,4) -> detected
  assert.equal(game.isPlayerInSentryVision(sentry, 2, 4), true);

  // Far behind at (2,7) -> outside range & cone
  assert.equal(game.isPlayerInSentryVision(sentry, 2, 7.5), false);

  // Wall at (4,4) blocks vision from (3,4) to (5,4)
  sentry.x = 3;
  sentry.y = 4;
  sentry.angle = 0; // Facing RIGHT into '#' at (4,4)
  assert.equal(game.isPlayerInSentryVision(sentry, 5, 4), false);
});

test("Task 50: updateSentryAlertState transitions patrol -> alert -> recovery -> patrol", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  const sentry = game.state.sentries[0];
  assert.equal(sentry.alertState, "patrol");

  game.updateSentryAlertState(sentry, true, 0.1);
  assert.equal(sentry.alertState, "alert");
  assert.equal(sentry.recoveryTimer, 1.5);

  game.updateSentryAlertState(sentry, false, 0.5);
  assert.equal(sentry.alertState, "recovery");
  assert.ok(sentry.recoveryTimer > 0);

  game.updateSentryAlertState(sentry, false, 1.2);
  assert.equal(game.state.sentries[0].alertState, "patrol");
  assert.equal(sentry.recoveryTimer, 0);
});

test("Task 51: getSentryVisionStyle distinguishes patrol, alert, and recovery visuals", () => {
  const p = game.getSentryVisionStyle("patrol");
  const a = game.getSentryVisionStyle("alert");
  const r = game.getSentryVisionStyle("recovery");
  assert.equal(p.badge, "");
  assert.equal(a.badge, "!");
  assert.equal(r.badge, "?");
  assert.notEqual(p.ringColor, a.ringColor);
  assert.notEqual(a.ringColor, r.ringColor);
});
