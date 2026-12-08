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

test("Task 40: Blocked movement triggers blockedBump feedback and cooldown throttling without costing moves", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  const initialMoves = game.state.remainingMoves;

  const moved = game.movePlayer(-1, 0); // Wall at (0,4)
  assert.equal(moved, false);
  assert.equal(game.state.remainingMoves, initialMoves);
  assert.ok(game.state.blockedBump);
  assert.equal(game.state.blockedBump.x, 0);
  assert.equal(game.state.blockedBump.dx, -1);
  assert.ok(game.state.bumpToastCooldown > 0);
});

test("Task 41: stepPlayerAnimations smoothly interpolates movement/visor and snaps under reduced motion", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  game.state.progress.reducedMotion = false;
  game.state.player.facing = 1;
  game.state.player.visualFacing = 0;

  game.movePlayer(0, -1); // facing UP (0 -> -PI/2)
  game.stepPlayerAnimations(0.03);
  assert.ok(game.state.player.renderY < game.state.startPos.y);
  assert.ok(game.state.player.renderY > game.state.player.y);
  assert.ok(game.state.player.visualFacing < 0);

  game.state.progress.reducedMotion = true;
  game.stepPlayerAnimations(0.016);
  assert.equal(game.state.player.renderY, game.state.player.y);
  assert.equal(game.state.player.moveBob, 0);
  game.state.progress.reducedMotion = false;
});

test("Task 42: Player idleTime accumulates while stationary and resets on movePlayer", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  assert.equal(game.state.player.idleTime, 0);

  game.stepPlayerAnimations(0.75);
  assert.ok(game.state.player.idleTime >= 0.75);

  game.movePlayer(1, 0);
  assert.equal(game.state.player.idleTime, 0);
});

test("Task 43: Player damageFlash triggers on hazard warning and failure and decays smoothly", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  assert.equal(game.state.damageFlash, 0);

  game.triggerGameOver("Test hazard");
  assert.equal(game.state.damageFlash, 1);

  game.stepPlayerAnimations(0.25);
  assert.ok(game.state.damageFlash < 1 && game.state.damageFlash > 0);
});

test("Task 44: saveCheckpoint captures safe snapshots on Exact-Match refund and rejects unlit hazard tiles", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  assert.equal(game.state.checkpoint, null);

  // Moving onto lit M at (3,2) in Level 1 triggers checkpoint
  game.setPrismDirection("P1", 1);
  game.movePlayer(1, 0);
  game.movePlayer(0, -1);
  game.movePlayer(0, -1);
  game.movePlayer(1, 0);
  assert.ok(game.state.checkpoint);
  assert.equal(game.state.checkpoint.playerX, 3);
  assert.equal(game.state.checkpoint.playerY, 2);
  assert.equal(game.state.checkpoint.reason, "Exact-Match Pad");

  // Standing on unlit hazard must not save a checkpoint
  game.state.player.x = 4;
  game.state.player.y = 2;
  game.setPrismDirection("P1", 2);
  assert.equal(game.saveCheckpoint("Unsafe"), false);
});

test("Task 45: recoverFromCheckpoint restores valid gameplay state after failure", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  assert.equal(game.recoverFromCheckpoint(), false);

  // Reach Exact-Match pad (3,2) in Level 1
  game.setPrismDirection("P1", 1);
  game.movePlayer(1, 0);
  game.movePlayer(0, -1);
  game.movePlayer(0, -1);
  game.movePlayer(1, 0);
  const savedMoves = game.state.remainingMoves;

  // Step off and fail on unlit hazard
  game.setPrismDirection("P1", 2);
  game.movePlayer(1, 0); // (4,2) unlit H -> Game Over
  assert.equal(game.state.ended, true);

  assert.equal(game.recoverFromCheckpoint(), true);
  assert.equal(game.state.ended, false);
  assert.equal(game.state.player.x, 3);
  assert.equal(game.state.player.y, 2);
  assert.equal(game.state.periscopes[0].dir, 1);
  assert.equal(game.state.remainingMoves, savedMoves);
  assert.ok(game.state.checkpointShieldTimer > 0);
});

test("Task 46: undoLastAction reverts player movement, Exact-Match refund, and prism rotations", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  const startMoves = game.state.remainingMoves;
  const startX = game.state.player.x;
  const startDir = game.state.periscopes[0].dir;

  game.rotatePrism("P1", 1);
  assert.equal(game.state.periscopes[0].dir, (startDir + 1) % 4);

  game.movePlayer(1, 0);
  assert.equal(game.state.player.x, startX + 1);
  assert.equal(game.state.remainingMoves, startMoves - 1);

  assert.equal(game.undoLastAction(), true);
  assert.equal(game.state.player.x, startX);
  assert.equal(game.state.remainingMoves, startMoves);

  assert.equal(game.undoLastAction(), true);
  assert.equal(game.state.periscopes[0].dir, startDir);
  assert.equal(game.undoLastAction(), false);
});

test("Task 47: validateUndoSnapshot rejects corrupted, cross-level, or pre-tremor undo entries", () => {
  game.state.screen = "game";
  game.loadLevel(1); // Level 2
  game.movePlayer(1, 0);
  const validSnap = game.state.undoStack[0];
  assert.equal(game.validateUndoSnapshot(validSnap), true);

  assert.equal(game.validateUndoSnapshot({ ...validSnap, levelId: 99 }), false);
  assert.equal(game.validateUndoSnapshot({ ...validSnap, playerX: 0, playerY: 0 }), false);
  assert.equal(game.validateUndoSnapshot({ ...validSnap, remainingMoves: -1 }), false);

  // Triggering a tremor invalidates pre-tremor undo history
  game.triggerMagneticTremor();
  assert.equal(game.validateUndoSnapshot(validSnap), false);
  assert.equal(game.undoLastAction(), false);
});

test("Task 48: shouldConfirmRestart prompts only when active mission progress exists", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  assert.equal(game.shouldConfirmRestart(), false);

  game.movePlayer(1, 0);
  assert.equal(game.shouldConfirmRestart(), true);

  game.triggerGameOver("Lost");
  assert.equal(game.shouldConfirmRestart(), false);
});
