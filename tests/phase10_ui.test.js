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

test("Task 70: buildLevelCardModel reflects locked, ready, and cleared sector card states", () => {
  game.state.progress.unlockedLevel = 2;
  game.state.progress.completed = {
    1: { bestMovesLeft: 11, bestTime: 24.5, bestStars: 3 }
  };

  const m1 = game.buildLevelCardModel(game.LEVELS[0]);
  const m2 = game.buildLevelCardModel(game.LEVELS[1]);
  const m3 = game.buildLevelCardModel(game.LEVELS[2]);

  assert.equal(m1.unlocked, true);
  assert.equal(m1.completed, true);
  assert.equal(m1.ctaLabel, "REPLAY LEVEL 1");
  assert.equal(m1.gridLabel, "12×9");

  assert.equal(m2.unlocked, true);
  assert.equal(m2.completed, false);
  assert.equal(m2.ctaLabel, "DEPLOY LEVEL 2");

  assert.equal(m3.unlocked, false);
  assert.equal(m3.ctaLabel, "LOCKED");
});

test("Task 71: Instructions screen organizes field manual into Section A and Section B", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /SECTION A \/\/ OPTICS/);
  assert.match(html, /SECTION B \/\/ HAZARDS/);
});

test("Task 72: Controls reference panel documents keyboard and touch actions", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /id="controls-reference-panel"/);
  assert.match(html, /Shift\+1–4/);
  assert.match(html, /Backspace/);
  assert.match(html, /On-Screen D-Pad/);
});

test("Task 73: getPauseSummaryData reflects active sector, budget, elapsed time, and audio state", () => {
  game.state.screen = "game";
  game.loadLevel(1);
  game.state.elapsedTime = 63;
  game.state.progress.soundOn = true;
  game.state.progress.volume = 0.75;

  const info = game.getPauseSummaryData();
  assert.equal(info.sector, "LVL 2: MAGNETIC MINE");
  assert.equal(info.moves, "18 / 18");
  assert.equal(info.time, "01:03");
  assert.equal(info.audio, "75%");
});

test("Task 74: Settings modal categorizes Audio, Display & Controls, Accessibility, and Data", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /settings-group-label">AUDIO</);
  assert.match(html, /settings-group-label">DISPLAY &amp; CONTROLS</);
  assert.match(html, /settings-group-label">ACCESSIBILITY</);
  assert.match(html, /settings-group-label">DATA MANAGEMENT</);
});

test("Task 75: resetAllProgress clears progression/stats while keeping user preferences", () => {
  game.state.progress.unlockedLevel = 3;
  game.state.progress.completed = { 1: { bestMovesLeft: 8, bestStars: 2 } };
  game.state.progress.stats = { totalAttempts: 5, totalMoves: 42, totalRefunds: 3 };
  game.state.progress.highContrast = true;
  game.state.progress.volume = 0.5;

  game.resetAllProgress();
  assert.equal(game.state.progress.unlockedLevel, 1);
  assert.deepEqual(game.state.progress.completed, {});
  assert.equal(game.state.progress.stats.totalMoves, 0);
  assert.equal(game.state.progress.highContrast, true);
  assert.equal(game.state.progress.volume, 0.5);
  game.state.progress.highContrast = false;
  game.state.progress.volume = 0.8;
});

test("Task 76: showToast respects notification priority so info does not clobber active danger alerts", () => {
  game.state.screen = "game";
  game.loadLevel(0);

  assert.equal(game.showToast("BEAM LOST!", "danger", 2.0), true);
  assert.equal(game.state.lastNotification.msg, "BEAM LOST!");

  // Lower-priority info toast blocked while danger toast is active
  assert.equal(game.showToast("Audio: ON", "info", 1.4), false);
  assert.equal(game.state.lastNotification.msg, "BEAM LOST!");

  // Equal or higher priority replaces cleanly
  assert.equal(game.showToast("CRITICAL", "danger", 1.5), true);
  assert.equal(game.state.lastNotification.msg, "CRITICAL");
});

test("Task 77: setLoadingState updates loading flag and clearLevelTransition resets it", () => {
  game.setLoadingState(true, "CALIBRATING...");
  assert.equal(game.state.isLoadingLevel, true);

  game.clearLevelTransition();
  assert.equal(game.state.isLoadingLevel, false);
});

test("Task 78: showScreen validates screen names and tracks previousScreen cleanly", () => {
  assert.equal(game.showScreen("title"), true);
  assert.equal(game.showScreen("levels"), true);
  assert.equal(game.state.previousScreen, "title");
  assert.equal(game.showScreen("nonexistent"), false);
  assert.equal(game.state.screen, "levels");
  game.showScreen("title");
});
