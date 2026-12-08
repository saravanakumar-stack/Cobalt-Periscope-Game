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

test("Task 52: Sentry patrol timing carries over leftover step distance accurately across waypoints", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  const s1 = game.state.sentries[0]; // (2,6) -> (2,3) speed 1.25
  assert.ok(Math.abs(s1.angle - (-Math.PI / 2)) < 0.001);

  // Advance in 10 small steps vs 1 large step (total 2.5s = 3.125 tiles: reaches (2,3) at 3.0 tiles and bounces 0.125 back!)
  for (let i = 0; i < 10; i++) {
    game.updateEnemyPatrols(0.25);
  }
  const smallStepY = s1.y;

  game.loadLevel(0);
  game.updateEnemyPatrols(2.5);
  const largeStepY = game.state.sentries[0].y;
  assert.ok(Math.abs(smallStepY - largeStepY) < 0.0001);
  assert.ok(Math.abs(largeStepY - 3.125) < 0.0001);
});

test("Task 53: Swept sentry collision detects mid-step overlap and respects checkpointShieldTimer", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  const sentry = game.state.sentries[0];
  sentry.prevX = 2;
  sentry.prevY = 6;
  sentry.x = 2;
  sentry.y = 4;

  // Player standing at (2, 5) along swept patrol path -> collision detected
  assert.equal(game.checkSentryCollision(sentry, 2, 5), true);
  assert.equal(game.checkSentryCollision(sentry, 3, 5), false);

  // Checkpoint shield prevents immediate Game Over
  game.state.player.renderX = 2;
  game.state.player.renderY = 5;
  game.state.checkpointShieldTimer = 1.0;
  game.checkCollisions(0.016);
  assert.equal(game.state.ended, false);
});

test("Task 54: getHazardVisualState transitions cleanly across active, safe, warning, and recovering states", () => {
  game.state.screen = "game";
  game.loadLevel(0); // (4,2) is TILE_HAZARD, initially unlit
  assert.equal(game.getHazardVisualState(4, 2), "active");

  game.setPrismDirection("P1", 1); // Lights (4,2)
  assert.equal(game.getHazardVisualState(4, 2), "safe");

  game.state.tremorWarning = true;
  assert.equal(game.getHazardVisualState(4, 2), "warning");
  game.state.tremorWarning = false;

  // Standing on (4,2) and losing beam puts tile in recovering grace state
  game.state.player.x = 4;
  game.state.player.y = 2;
  game.setPrismDirection("P1", 2);
  assert.equal(game.getHazardVisualState(4, 2), "recovering");
});

test("Task 55: getHazardIndicatorConfig provides distinct labels and colors for all hazard states", () => {
  const safe = game.getHazardIndicatorConfig("safe", false);
  const warn = game.getHazardIndicatorConfig("warning", false);
  const rec = game.getHazardIndicatorConfig("recovering", false);
  const act = game.getHazardIndicatorConfig("active", true);

  assert.equal(safe.label, "SAFE");
  assert.equal(warn.label, "WARN");
  assert.equal(rec.label, "GRACE");
  assert.equal(act.label, "! HAZ");
  assert.notEqual(safe.borderColor, warn.borderColor);
  assert.notEqual(warn.borderColor, rec.borderColor);
});

test("Task 56: getTremorStatusInfo reflects inactive, stable, warning, and shifted states", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  assert.equal(game.getTremorStatusInfo().phase, "inactive");

  game.loadLevel(1);
  assert.equal(game.getTremorStatusInfo().phase, "stable");

  game.updateMagneticTremors(game.state.level.tremorConfig.interval - 2.0);
  assert.equal(game.getTremorStatusInfo().phase, "warning");

  game.triggerMagneticTremor();
  assert.equal(game.getTremorStatusInfo().phase, "shifted");
  assert.ok(game.state.lastShiftedIds.length >= 1);
});

test("Task 57: Core Surge warns before disrupting and clears warning upon disruption", () => {
  game.state.screen = "game";
  game.loadLevel(2); // Level 3 has Core Surges
  const cfg = game.state.level.disruptionConfig;
  assert.equal(game.state.disruptionWarning, false);

  game.updateLaserDisruptions(cfg.interval - 1.5);
  assert.equal(game.state.disruptionWarning, true);
  assert.equal(game.getTremorStatusInfo().phase, "surge_warning");

  game.updateLaserDisruptions(1.6);
  assert.equal(game.state.disruptionWarning, false);
  assert.equal(game.state.laserDisrupted, true);
});

test("Task 58: Hazard and sentry configurations satisfy fairness invariants across all 3 levels", () => {
  game.LEVELS.forEach((lvl, idx) => {
    game.state.screen = "game";
    game.loadLevel(idx);

    const startTile = game.state.grid[game.state.startPos.y][game.state.startPos.x];
    const exitTile = game.state.grid[game.state.exitPos.y][game.state.exitPos.x];
    assert.notEqual(startTile, game.TILE_HAZARD, `Level ${lvl.id} start cannot be hazard`);
    assert.notEqual(exitTile, game.TILE_HAZARD, `Level ${lvl.id} exit cannot be hazard`);

    // Sentries must never spawn directly on top of or adjacent-killing the player start
    game.state.sentries.forEach((s) => {
      const dist = Math.hypot(s.x - game.state.startPos.x, s.y - game.state.startPos.y);
      assert.ok(dist >= 1.5, `Level ${lvl.id} sentry ${s.id} too close to start (${dist})`);
    });

    if (lvl.tremorConfig.enabled) {
      assert.ok(lvl.tremorConfig.warningDuration > 0);
      assert.ok(lvl.tremorConfig.interval > lvl.tremorConfig.warningDuration);
      assert.ok(lvl.tremorConfig.shiftCount >= 1 && lvl.tremorConfig.shiftCount <= lvl.periscopes.length);
    }

    if (lvl.disruptionConfig.enabled) {
      assert.ok(
        game.HAZARD_GRACE_DURATION > lvl.disruptionConfig.duration,
        `Level ${lvl.id} hazard grace (${game.HAZARD_GRACE_DURATION}s) must exceed surge duration (${lvl.disruptionConfig.duration}s)`
      );
      assert.ok(lvl.disruptionConfig.interval > lvl.disruptionConfig.duration + (lvl.disruptionConfig.warningDuration || 0));
    }
  });
});
