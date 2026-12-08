const test = require("node:test");
const assert = require("node:assert/strict");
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
