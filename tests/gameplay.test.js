const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

function resetToTestState(opts = {}) {
  game.state.screen = "game";
  game.loadLevel(opts.levelIndex ?? 0);
}

test("isTileWalkable blocks walls, crystals, mirrors, receptors, periscopes, and out-of-bounds", () => {
  resetToTestState({ levelIndex: 1 }); // Level 2 has walls, crystals, mirror, receptor, periscopes
  assert.equal(game.isTileWalkable(-1, 0), false);
  assert.equal(game.isTileWalkable(0, 0), false); // '#'
  assert.equal(game.isTileWalkable(1, 1), false); // 'P1'
  assert.equal(game.isTileWalkable(8, 1), false); // '\'
  assert.equal(game.isTileWalkable(12, 3), false); // 'R'
  assert.equal(game.isTileWalkable(2, 4), true); // '.'
});

test("Player movement updates coordinates and deducts moves only on valid steps", () => {
  resetToTestState({ levelIndex: 0 });
  const startX = game.state.player.x;
  const startY = game.state.player.y;
  const initialMoves = game.state.remainingMoves;

  // Attempt move LEFT into wall at x=0
  game.movePlayer(-1, 0);
  assert.equal(game.state.player.x, startX);
  assert.equal(game.state.player.y, startY);
  assert.equal(game.state.remainingMoves, initialMoves);

  // Move RIGHT onto floor
  game.movePlayer(1, 0);
  assert.equal(game.state.player.x, startX + 1);
  assert.equal(game.state.movesTaken, 1);
  assert.equal(game.state.remainingMoves, initialMoves - 1);
});

test("Exact-Match (M) pad refunds +1 move once only when illuminated", () => {
  resetToTestState({ levelIndex: 0 });
  // In Level 1, P1 is at (1,2). Rotate P1 to RIGHT (dir=1) to light (3,2)='M'
  game.rotatePrism("P1", 1);
  assert.ok(game.state.illuminatedTiles.has("3,2"));

  // Move player to (3,2): from (1,4) -> up (1,3) -> right (2,3) -> right (3,3)? (3,3) is '#' in L1!
  // Path in L1: (1,4)->(2,4)->(2,3)->(2,2)->(3,2)
  const startMoves = game.state.remainingMoves;
  game.movePlayer(1, 0); // (2,4)
  game.movePlayer(0, -1); // (2,3)
  game.movePlayer(0, -1); // (2,2) lit! (2,2) is '.', not M
  assert.equal(game.state.remainingMoves, startMoves - 3);

  game.movePlayer(1, 0); // (3,2) is illuminated 'M' -> -1 +1 net 0
  assert.equal(game.state.refundsEarned, 1);
  assert.equal(game.state.remainingMoves, startMoves - 3);

  // Stepping off and back onto (3,2) should NOT refund a second time
  game.movePlayer(-1, 0); // (2,2)
  game.movePlayer(1, 0); // (3,2) again
  assert.equal(game.state.refundsEarned, 1);
  assert.equal(game.state.remainingMoves, startMoves - 5);
});

test("Entering unstabilized Hazard tile triggers Game Over, while illuminated Hazard is safe", () => {
  resetToTestState({ levelIndex: 0 });
  // P1 starts facing UP (0), so (4,2) 'H' is unlit
  game.state.player.x = 3;
  game.state.player.y = 2;
  game.movePlayer(1, 0); // step onto (4,2) 'H' while unlit
  assert.equal(game.state.ended, true);

  // Reset and illuminate (4,2) by rotating P1 RIGHT
  resetToTestState({ levelIndex: 0 });
  game.rotatePrism("P1", 1);
  assert.ok(game.state.illuminatedTiles.has("4,2"));
  game.state.player.x = 3;
  game.state.player.y = 2;
  game.movePlayer(1, 0);
  assert.equal(game.state.ended, false);
  assert.equal(game.state.player.x, 4);
});

test("Zero remaining moves triggers Game Over unless stepping onto unlocked Exit", () => {
  resetToTestState({ levelIndex: 0 });
  // Place player next to Exit (10,5) at (9,5) with 1 move remaining
  game.state.player.x = 9;
  game.state.player.y = 5;
  game.state.remainingMoves = 1;
  game.movePlayer(1, 0); // (10,5) is Exit, requiresReceptor=false in L1
  assert.equal(game.state.ended, true);
  assert.equal(game.state.progress.completed[1]?.bestMovesLeft, 0);

  // Now test running out on a regular floor tile
  resetToTestState({ levelIndex: 0 });
  game.state.remainingMoves = 1;
  game.movePlayer(1, 0); // (2,4) floor
  assert.equal(game.state.ended, true);
  assert.equal(game.state.remainingMoves, 0);
});

test("Level 2 Exit blocks entry until Exit Receptor [R] is energized", () => {
  resetToTestState({ levelIndex: 1 });
  game.state.player.x = 13;
  game.state.player.y = 9;
  const movesBefore = game.state.remainingMoves;

  game.movePlayer(1, 0); // attempt step onto Exit (14,9) while receptor unpowered
  assert.equal(game.state.player.x, 13);
  assert.equal(game.state.remainingMoves, movesBefore);
  assert.equal(game.state.ended, false);

  // Power receptor manually via beam alignment: P1->RIGHT(1), P2->RIGHT(1), P3->UP(0)
  game.state.periscopes[0].dir = 1;
  game.state.periscopes[1].dir = 1;
  game.state.periscopes[2].dir = 0;
  game.calculatePeriscopeBeams();
  assert.equal(game.state.receptorPowered, true);

  game.movePlayer(1, 0);
  assert.equal(game.state.ended, true);
  assert.equal(game.state.progress.unlockedLevel, 3);
});

test("Core Surge locked exit reports disruption message when receptor is aligned", () => {
  resetToTestState({ levelIndex: 2 }); // Level 3
  // Align P1->P2->P3->P4->R: P1(1), P2(2), P3(0), P4(0) - let's verify exact receptor alignment
  // Actually let's test getLockedExitMessage across alignment and disruption states:
  game.state.receptorAligned = false;
  game.state.laserDisrupted = false;
  assert.match(game.getLockedExitMessage(), /Align beam/);

  game.state.laserDisrupted = true;
  assert.match(game.getLockedExitMessage(), /Core Surge active/);

  game.state.receptorAligned = true;
  game.state.receptorPowered = false;
  assert.match(game.getLockedExitMessage(), /Core Surge disrupting Receptor/);
});

test("Magnetic tremors warn and shift periscope orientations on Level 2", () => {
  resetToTestState({ levelIndex: 1 });
  const initialDirs = game.state.periscopes.map((p) => p.dir);
  const cfg = game.state.level.tremorConfig;

  // Advance timer into warning window
  game.updateMagneticTremors(cfg.interval - cfg.warningDuration + 0.1);
  assert.equal(game.state.tremorWarning, true);

  // Advance past tremor trigger
  game.updateMagneticTremors(cfg.warningDuration);
  assert.equal(game.state.tremorCount, 1);
  assert.equal(game.state.tremorWarning, false);
  const newDirs = game.state.periscopes.map((p) => p.dir);
  assert.notDeepEqual(newDirs, initialDirs);
});

test("Core Surge laser disruptions temporarily drop illumination and restore after duration", () => {
  resetToTestState({ levelIndex: 2 }); // Level 3
  game.state.periscopes[0].dir = 1; // Aim P1 RIGHT across corridor
  game.calculatePeriscopeBeams();
  const cfg = game.state.level.disruptionConfig;
  assert.ok(game.state.illuminatedTiles.size > 0);

  // Trigger disruption
  game.updateLaserDisruptions(cfg.interval + 0.05);
  assert.equal(game.state.laserDisrupted, true);
  assert.equal(game.state.illuminatedTiles.size, 0);
  assert.equal(game.state.receptorPowered, false);

  // Wait out disruption duration
  game.updateLaserDisruptions(cfg.duration + 0.05);
  assert.equal(game.state.laserDisrupted, false);
  assert.ok(game.state.illuminatedTiles.size > 0);
});

test("Sentry patrol movement and collision detection end game on contact", () => {
  resetToTestState({ levelIndex: 0 });
  const sentry = game.state.sentries[0];
  const startY = sentry.y;
  game.updateEnemyPatrols(0.5);
  assert.notEqual(sentry.y, startY);

  // Place player overlapping sentry
  game.state.player.renderX = sentry.x;
  game.state.player.renderY = sentry.y;
  game.checkCollisions(0.016);
  assert.equal(game.state.ended, true);
});

test("clearLevelTransition resets transition timers and increments transitionToken", () => {
  const prevToken = game.state.transitionToken;
  game.state.transitionTimeout = setTimeout(() => {}, 5000);
  game.state.transitionHideTimeout = setTimeout(() => {}, 5000);
  game.clearLevelTransition();
  assert.equal(game.state.transitionTimeout, null);
  assert.equal(game.state.transitionHideTimeout, null);
  assert.equal(game.state.transitionToken, prevToken + 1);
});

test("formatProgressSummary derives total sector count from LEVELS.length", () => {
  game.state.progress.completed = { 1: { bestMovesLeft: 5, bestRefunds: 1 } };
  game.state.progress.unlockedLevel = 2;
  const summary = game.formatProgressSummary();
  assert.ok(summary.includes(`1/${game.LEVELS.length} Sectors Completed`));
});

test("handleKeyDown ignores modifier combos, key repeat toggles, and restarts behind Victory/Complete modals", () => {
  resetToTestState({ levelIndex: 0 });
  let prevented = false;
  const makeEvt = (key, extra = {}) => ({
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    repeat: false,
    target: null,
    preventDefault() { prevented = true; },
    ...extra
  });

  // Ctrl+R should not restart or preventDefault
  game.movePlayer(1, 0);
  const xAfterMove = game.state.player.x;
  game.handleKeyDown(makeEvt("r", { ctrlKey: true }));
  assert.equal(prevented, false);
  assert.equal(game.state.player.x, xAfterMove);

  // Repeated Escape should not double-toggle pause
  game.handleKeyDown(makeEvt("Escape", { repeat: true }));
  assert.equal(game.state.paused, false);

  // Single P pauses; movement is ignored while paused
  game.handleKeyDown(makeEvt("p"));
  assert.equal(game.state.paused, true);
  game.handleKeyDown(makeEvt("d"));
  assert.equal(game.state.player.x, xAfterMove);

  // When ended (e.g., Victory modal open), pressing R must not restart
  game.state.paused = false;
  game.state.ended = true;
  game.handleKeyDown(makeEvt("r"));
  assert.equal(game.state.ended, true);
  assert.equal(game.state.player.x, xAfterMove);
});

test("handleWindowBlur auto-pauses active gameplay without restarting", () => {
  resetToTestState({ levelIndex: 0 });
  game.movePlayer(1, 0);
  const posX = game.state.player.x;
  assert.equal(game.state.paused, false);

  game.handleWindowBlur();
  assert.equal(game.state.paused, true);
  assert.equal(game.state.player.x, posX);
  assert.equal(game.state.ended, false);

  // Should not pause on title screen or when already ended
  game.state.paused = false;
  game.state.screen = "title";
  game.handleWindowBlur();
  assert.equal(game.state.paused, false);
});

test("AudioEngine handles missing or failing AudioContext and mute state gracefully", () => {
  const prevSound = game.state.progress.soundOn;
  game.AudioEngine.resetAvailability();
  game.AudioEngine.ctx = null;

  // In Node (no window), playTone returns false without throwing
  game.state.progress.soundOn = true;
  assert.equal(game.AudioEngine.playTone(440, 440, 0.1), false);

  // Simulate throwing AudioContext on window
  const origWindow = global.window;
  global.window = {
    AudioContext: function BrokenAudioContext() {
      throw new Error("Autoplay blocked");
    }
  };
  try {
    game.AudioEngine.resetAvailability();
    assert.equal(game.AudioEngine.ensureContext(), null);
    assert.equal(game.AudioEngine.unavailable, true);
    assert.equal(game.AudioEngine.playTone(440, 880, 0.1), false);

    // Muted state returns false immediately
    game.state.progress.soundOn = false;
    assert.equal(game.AudioEngine.playTone(440, 880, 0.1), false);
  } finally {
    global.window = origWindow;
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = prevSound;
  }
});

test("getHazardGraceRatio tracks remaining hazard grace countdown smoothly", () => {
  resetToTestState({ levelIndex: 0 });
  game.rotatePrism("P1", 1); // Illuminate (4,2) 'H'
  game.state.player.x = 3;
  game.state.player.y = 2;
  game.movePlayer(1, 0); // Step onto lit (4,2)
  assert.equal(game.getHazardGraceRatio(), 0);

  // Rotate P1 away so hazard corridor under player loses beam
  game.rotatePrism("P1", 1);
  assert.equal(game.state.hazardGraceActive, true);
  assert.equal(game.getHazardGraceRatio(), 1);

  game.checkCollisions(game.HAZARD_GRACE_DURATION / 2);
  assert.ok(Math.abs(game.getHazardGraceRatio() - 0.5) < 0.02);

  // Re-align beam restores safety immediately
  game.rotatePrism("P1", -1);
  assert.equal(game.state.hazardGraceActive, false);
  assert.equal(game.getHazardGraceRatio(), 0);
});

test("reducedMotion setting persists via localStorage and suppresses tremor shake", () => {
  const store = new Map();
  const origLS = global.localStorage;
  global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  try {
    game.state.progress.reducedMotion = true;
    game.saveProgress();
    game.state.progress.reducedMotion = false;
    game.loadProgress();
    assert.equal(game.isReducedMotionActive(), true);

    resetToTestState({ levelIndex: 1 });
    game.triggerMagneticTremor();
    assert.equal(game.state.shakeIntensity, 0);
  } finally {
    global.localStorage = origLS;
    game.state.progress.reducedMotion = false;
  }
});

test("Keyboard supports CCW rotation (Shift+1..4, Q/E), M mute, and skips text inputs", () => {
  resetToTestState({ levelIndex: 0 });
  const makeEvt = (key, extra = {}) => ({
    key,
    code: extra.code || "",
    shiftKey: Boolean(extra.shiftKey),
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    repeat: false,
    target: extra.target || null,
    preventDefault() {}
  });

  const p1Initial = game.state.periscopes[0].dir;
  // Shift+1 via Digit1 rotates CCW
  game.handleKeyDown(makeEvt("!", { code: "Digit1", shiftKey: true }));
  assert.equal(game.state.periscopes[0].dir, (p1Initial + 3) % 4);

  // 'e' rotates CW back to initial
  game.handleKeyDown(makeEvt("e"));
  assert.equal(game.state.periscopes[0].dir, p1Initial);

  // 'm' toggles sound mute
  const soundBefore = game.state.progress.soundOn;
  game.handleKeyDown(makeEvt("m"));
  assert.equal(game.state.progress.soundOn, !soundBefore);

  // Shortcuts ignored while typing in a text input
  game.handleKeyDown(makeEvt("m", { target: { tagName: "INPUT", type: "text" } }));
  assert.equal(game.state.progress.soundOn, !soundBefore);
  game.state.progress.soundOn = soundBefore;
});

test("formatElapsedTime and bestTime record tracking work accurately across completions and restarts", () => {
  assert.equal(game.formatElapsedTime(0), "00:00");
  assert.equal(game.formatElapsedTime(65.9), "01:05");

  game.state.progress.completed = {};
  resetToTestState({ levelIndex: 0 });
  game.state.elapsedTime = 42.3;
  game.completeLevel();
  assert.equal(game.state.progress.completed[1].bestTime, 42.3);

  // Slower completion should keep 42.3
  resetToTestState({ levelIndex: 0 });
  assert.equal(game.state.elapsedTime, 0);
  game.state.elapsedTime = 55.0;
  game.completeLevel();
  assert.equal(game.state.progress.completed[1].bestTime, 42.3);

  // Faster completion updates bestTime
  resetToTestState({ levelIndex: 0 });
  game.state.elapsedTime = 28.1;
  game.completeLevel();
  assert.equal(game.state.progress.completed[1].bestTime, 28.1);

  // Failed attempt does not overwrite bestTime
  resetToTestState({ levelIndex: 0 });
  game.state.elapsedTime = 12.0;
  game.triggerGameOver("Test fail");
  assert.equal(game.state.progress.completed[1].bestTime, 28.1);
});

test("calculateEfficiencyStars rates 1-3 stars fairly and preserves bestStars", () => {
  assert.equal(game.formatStarRating(3), "★★★");
  assert.equal(game.formatStarRating(1), "★☆☆");

  assert.equal(
    game.calculateEfficiencyStars({ remainingMoves: 10, maxMoves: 24, refundsEarned: 1, elapsedTime: 25 }),
    3
  );
  assert.equal(
    game.calculateEfficiencyStars({ remainingMoves: 5, maxMoves: 24, refundsEarned: 0, elapsedTime: 70 }),
    2
  );
  assert.equal(
    game.calculateEfficiencyStars({ remainingMoves: 0, maxMoves: 24, refundsEarned: 0, elapsedTime: 90 }),
    1
  );

  // Verify bestStars keeps highest earned rating
  game.state.progress.completed = {};
  resetToTestState({ levelIndex: 0 });
  game.state.remainingMoves = 10;
  game.state.refundsEarned = 2;
  game.state.elapsedTime = 20;
  game.completeLevel();
  assert.equal(game.state.progress.completed[1].bestStars, 3);

  resetToTestState({ levelIndex: 0 });
  game.state.remainingMoves = 0;
  game.state.refundsEarned = 0;
  game.state.elapsedTime = 95;
  game.completeLevel();
  assert.equal(game.state.progress.completed[1].bestStars, 3);
});

test("openModal, closeModal, and trapModalTabFocus manage focus inside modals", () => {
  const makeBtn = (id) => ({
    id,
    isConnected: true,
    offsetParent: {},
    focused: false,
    focus() { this.focused = true; }
  });
  const btn1 = makeBtn("b1");
  const btn2 = makeBtn("b2");
  const triggerBtn = makeBtn("trigger");

  const origDoc = global.document;
  const fakeModal = {
    classes: new Set(["hidden"]),
    classList: {
      add(c) { fakeModal.classes.add(c); },
      remove(c) { fakeModal.classes.delete(c); },
      contains(c) { return fakeModal.classes.has(c); }
    },
    contains(el) { return el === btn1 || el === btn2; },
    querySelectorAll() { return [btn1, btn2]; }
  };

  global.document = { activeElement: triggerBtn };
  try {
    game.openModal(fakeModal);
    assert.equal(fakeModal.classes.has("hidden"), false);
    assert.equal(btn1.focused, true);

    // Tabbing from last element wraps to first
    global.document.activeElement = btn2;
    btn1.focused = false;
    let prevented = false;
    game.trapModalTabFocus({ shiftKey: false, preventDefault() { prevented = true; } }, fakeModal);
    assert.equal(prevented, true);
    assert.equal(btn1.focused, true);

    // Closing restores focus to trigger element
    game.closeModal(fakeModal);
    assert.equal(fakeModal.classes.has("hidden"), true);
    assert.equal(triggerBtn.focused, true);
  } finally {
    global.document = origDoc;
  }
});

test("Escape navigates back cleanly from Level Select and Instructions screens", () => {
  const makeEsc = () => ({
    key: "Escape",
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    repeat: false,
    target: null,
    preventDefault() {}
  });

  game.showScreen("levels");
  assert.equal(game.state.screen, "levels");
  game.handleKeyDown(makeEsc());
  assert.equal(game.state.screen, "title");

  game.showScreen("instructions");
  assert.equal(game.state.screen, "instructions");
  game.handleKeyDown(makeEsc());
  assert.equal(game.state.screen, "title");
});

test("highContrast accessibility mode persists via localStorage and keeps 3 original levels", () => {
  assert.equal(game.LEVELS.length, 3);
  const store = new Map();
  const origLS = global.localStorage;
  global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  try {
    game.state.progress.highContrast = true;
    game.saveProgress();
    game.state.progress.highContrast = false;
    game.loadProgress();
    assert.equal(game.isHighContrastActive(), true);
  } finally {
    global.localStorage = origLS;
    game.state.progress.highContrast = false;
  }
});

test("setMasterVolume clamps volume, persists via localStorage, and scales audio output", () => {
  assert.equal(game.clampVolume(-0.5), 0);
  assert.equal(game.clampVolume(1.5), 1);
  assert.equal(game.clampVolume(0.45), 0.45);

  const store = new Map();
  const origLS = global.localStorage;
  global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  try {
    game.setMasterVolume(0.35);
    game.state.progress.volume = 0.8;
    game.loadProgress();
    assert.equal(game.state.progress.volume, 0.35);

    // Volume 0 silences playTone cleanly
    game.setMasterVolume(0);
    game.state.progress.soundOn = true;
    assert.equal(game.AudioEngine.playTone(440, 440, 0.1), false);
  } finally {
    global.localStorage = origLS;
    game.state.progress.volume = 0.8;
  }
});

test("computeAggregateStats aggregates attempts, moves, refunds, stars, and fastest time", () => {
  game.state.progress.completed = {};
  game.state.progress.stats = { totalAttempts: 0, totalMoves: 0, totalRefunds: 0 };

  resetToTestState({ levelIndex: 0 });
  game.rotatePrism("P1", 1); // Light M at (3,2)
  game.movePlayer(1, 0); // (2,4)
  game.movePlayer(0, -1); // (2,3)
  game.movePlayer(0, -1); // (2,2)
  game.movePlayer(1, 0); // (3,2) M -> refund +1
  game.state.elapsedTime = 19.5;
  game.completeLevel();

  const agg = game.computeAggregateStats();
  assert.equal(agg.completedCount, 1);
  assert.equal(agg.totalLevels, 3);
  assert.equal(agg.completionPercent, 33);
  assert.equal(agg.totalStars, 3);
  assert.equal(agg.fastestTime, 19.5);
  assert.equal(agg.totalAttempts, 1);
  assert.equal(agg.totalMoves, 4);
  assert.equal(agg.totalRefunds, 1);
});
