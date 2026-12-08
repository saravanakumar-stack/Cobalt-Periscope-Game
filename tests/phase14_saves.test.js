const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const game = require("../script.js");

test("Task 109: Save data versioning migrates legacy v1 payloads cleanly to schema v2", () => {
  const prevStorage = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    // Legacy v1 payload (no version field, no animationIntensity field)
    store.set(
      game.STORAGE_KEY,
      JSON.stringify({
        unlockedLevel: 2,
        completed: { "1": { bestMovesLeft: 6, bestRefunds: 1, bestTime: 24.5, bestStars: 3 } },
        reducedMotion: true,
        soundOn: false
      })
    );

    game.loadProgress();
    assert.equal(game.state.progress.version, game.SAVE_SCHEMA_VERSION);
    assert.equal(game.state.progress.unlockedLevel, 2);
    assert.equal(game.state.progress.animationIntensity, "minimal");
    assert.equal(game.state.progress.soundOn, false);
    assert.equal(game.state.progress.completed["1"].bestStars, 3);

    // Migrated v2 save should immediately persist back to storage
    const saved = JSON.parse(store.get(game.STORAGE_KEY));
    assert.equal(saved.version, game.SAVE_SCHEMA_VERSION);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test("Task 110: validateSaveData and sanitizeCompletedRecords reject malformed payloads and clamp record bounds", () => {
  assert.equal(game.validateSaveData(null).valid, false);
  assert.equal(game.validateSaveData([1, 2]).valid, false);
  assert.equal(game.validateSaveData({ version: 99, unlockedLevel: 1 }).valid, false);
  assert.equal(game.validateSaveData({ unlockedLevel: -5, completed: [] }).valid, false);

  const ok = game.validateSaveData({
    version: 2,
    unlockedLevel: 3,
    completed: {
      "1": { bestMovesLeft: 9, bestRefunds: 2, bestTime: 18.4, bestStars: 5 },
      "99": { bestMovesLeft: 1, bestStars: 3 },
      "2": "bad-entry"
    },
    stats: { totalAttempts: 4, totalMoves: 40, totalRefunds: 3 }
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized.completed["1"].bestStars, 3);
  assert.equal(ok.normalized.completed["99"], undefined);
  assert.equal(ok.normalized.completed["2"], undefined);
});

test("Task 111: Corrupted save JSON or invalid structures quarantine backup and restore valid defaults", () => {
  const prevStorage = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    store.set(game.STORAGE_KEY, "{broken-json");
    game.loadProgress();
    assert.equal(game.state.progress.version, game.SAVE_SCHEMA_VERSION);
    assert.equal(game.state.progress.unlockedLevel, 1);
    assert.ok(game.state.saveRecoveryNotice);
    assert.equal(store.get(`${game.STORAGE_KEY}_corrupt_backup`), "{broken-json");

    // Clean reload afterward clears notice and reads restored valid JSON
    game.loadProgress();
    assert.equal(game.state.saveRecoveryNotice, null);
    assert.equal(JSON.parse(store.get(game.STORAGE_KEY)).version, game.SAVE_SCHEMA_VERSION);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test("Task 112: resetAllProgress clears campaign progress/checkpoints, exits locked sector, and preserves prefs", () => {
  const prevStorage = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    game.state.progress.unlockedLevel = 3;
    game.state.progress.completed = { "1": { bestMovesLeft: 5, bestRefunds: 1, bestTime: 22, bestStars: 3 } };
    game.state.progress.highContrast = true;
    game.state.progress.volume = 0.45;
    game.state.checkpoint = { levelId: 3 };
    game.loadLevel(2);
    game.state.screen = "game";

    game.resetAllProgress();
    assert.equal(game.state.progress.version, game.SAVE_SCHEMA_VERSION);
    assert.equal(game.state.progress.unlockedLevel, 1);
    assert.deepEqual(game.state.progress.completed, {});
    assert.equal(game.state.checkpoint, null);
    assert.equal(game.state.level.id, 1);
    assert.equal(game.state.progress.highContrast, true);
    assert.equal(game.state.progress.volume, 0.45);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test("Task 113: exportSettingsJson and importSettingsJson round-trip preferences without overwriting progress", () => {
  const prevStorage = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    game.state.progress = game.createDefaultProgress();
    game.state.progress.unlockedLevel = 2;
    game.state.progress.highContrast = true;
    game.state.progress.volume = 0.55;
    game.setAnimationIntensity("subtle");

    const exported = game.exportSettingsJson();
    game.state.progress.highContrast = false;
    game.state.progress.volume = 0.9;
    game.setAnimationIntensity("full");

    const res = game.importSettingsJson(exported);
    assert.equal(res.ok, true);
    assert.equal(game.state.progress.highContrast, true);
    assert.equal(game.state.progress.volume, 0.55);
    assert.equal(game.state.progress.animationIntensity, "subtle");
    assert.equal(game.state.progress.unlockedLevel, 2);

    assert.equal(game.importSettingsJson("").ok, false);
    assert.equal(game.importSettingsJson("{bad").ok, false);
    assert.equal(game.importSettingsJson(JSON.stringify({ kind: "wrong", volume: 0.5 })).ok, false);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test("Task 114: exportProgressJson serializes full validated save bundle with sector records and schema version", () => {
  const prev = JSON.parse(JSON.stringify(game.state.progress));
  try {
    game.state.progress = game.createDefaultProgress();
    game.state.progress.unlockedLevel = 3;
    game.state.progress.completed = {
      "1": { bestMovesLeft: 7, bestRefunds: 1, bestTime: 19.2, bestStars: 3 },
      "2": { bestMovesLeft: 4, bestRefunds: 2, bestTime: 34.5, bestStars: 2 }
    };
    game.state.progress.stats = { totalAttempts: 5, totalMoves: 62, totalRefunds: 4 };

    const bundle = JSON.parse(game.exportProgressJson());
    assert.equal(bundle.kind, "cobalt_periscope_save");
    assert.equal(bundle.version, game.SAVE_SCHEMA_VERSION);
    assert.equal(bundle.progress.unlockedLevel, 3);
    assert.equal(bundle.progress.completed["1"].bestStars, 3);
    assert.equal(bundle.progress.completed["2"].bestTime, 34.5);
    assert.equal(bundle.progress.stats.totalRefunds, 4);
  } finally {
    game.state.progress = prev;
  }
});

test("Task 115: importProgressJson validates, upgrades v1 saves, and leaves state untouched on failure", () => {
  const prevStorage = globalThis.localStorage;
  const prev = JSON.parse(JSON.stringify(game.state.progress));
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    // Export and re-import round trip
    game.state.progress = game.createDefaultProgress();
    game.state.progress.unlockedLevel = 3;
    game.state.progress.completed = { "1": { bestMovesLeft: 8, bestRefunds: 1, bestTime: 16.5, bestStars: 3 } };
    const exported = game.exportProgressJson();

    game.state.progress = game.createDefaultProgress();
    const okRes = game.importProgressJson(exported);
    assert.equal(okRes.ok, true);
    assert.equal(game.state.progress.unlockedLevel, 3);
    assert.equal(game.state.progress.completed["1"].bestStars, 3);

    // Invalid import leaves existing progress completely untouched
    const badRes = game.importProgressJson(JSON.stringify({ kind: "cobalt_periscope_settings", settings: {} }));
    assert.equal(badRes.ok, false);
    assert.equal(game.state.progress.unlockedLevel, 3);
    assert.equal(game.importProgressJson("{invalid").ok, false);
    assert.equal(game.state.progress.unlockedLevel, 3);
  } finally {
    globalThis.localStorage = prevStorage;
    game.state.progress = prev;
  }
});

test("Task 116: Save import validation UI exists in index.html and handleSaveImportInput surfaces clear status", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /id="btn-setting-transfer"/);
  assert.match(html, /id="modal-save-transfer"[^>]*role="dialog"/);
  assert.match(html, /id="save-transfer-textarea"/);
  assert.match(html, /id="save-transfer-feedback"[^>]*role="status"/);

  const prevStorage = globalThis.localStorage;
  const prev = JSON.parse(JSON.stringify(game.state.progress));
  const origFeedback = game.dom.saveTransferFeedback;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    const fb = { className: "", textContent: "" };
    game.dom.saveTransferFeedback = fb;
    const errRes = game.handleSaveImportInput("not json");
    assert.equal(errRes.ok, false);
    assert.equal(fb.className.includes("err"), true);
    assert.ok(fb.textContent.length > 0);

    const validJson = game.exportProgressJson();
    const okRes = game.handleSaveImportInput(validJson);
    assert.equal(okRes.ok, true);
    assert.equal(fb.className.includes("ok"), true);
  } finally {
    game.dom.saveTransferFeedback = origFeedback;
    globalThis.localStorage = prevStorage;
    game.state.progress = prev;
  }
});
