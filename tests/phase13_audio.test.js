const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

function createMockAudioHarness() {
  const createdOscillators = [];
  const createdGains = [];
  let closedCount = 0;

  class MockAudioContext {
    constructor() {
      this.currentTime = 1.0;
      this.state = "running";
      this.destination = { kind: "destination" };
    }
    resume() {
      this.state = "running";
      return Promise.resolve();
    }
    close() {
      closedCount += 1;
      this.state = "closed";
      return Promise.resolve();
    }
    createOscillator() {
      const osc = {
        type: "sine",
        starts: [],
        stops: [],
        ramps: [],
        frequency: {
          value: 0,
          setValueAtTime: (v, t) => {
            osc.frequency.value = v;
            osc.ramps.push({ kind: "set", v, t });
          },
          exponentialRampToValueAtTime: (v, t) => {
            osc.ramps.push({ kind: "exp", v, t });
          }
        },
        connect() {},
        disconnect() {},
        start(t) {
          osc.starts.push(t);
        },
        stop(t) {
          osc.stops.push(t);
        }
      };
      createdOscillators.push(osc);
      return osc;
    }
    createGain() {
      const gain = {
        ramps: [],
        gain: {
          setValueAtTime: (v, t) => gain.ramps.push({ kind: "set", v, t }),
          linearRampToValueAtTime: (v, t) => gain.ramps.push({ kind: "lin", v, t }),
          exponentialRampToValueAtTime: (v, t) => gain.ramps.push({ kind: "exp", v, t })
        },
        connect() {},
        disconnect() {}
      };
      createdGains.push(gain);
      return gain;
    }
  }

  return {
    MockAudioContext,
    createdOscillators,
    createdGains,
    getClosedCount: () => closedCount
  };
}

test("Task 99: AudioEngine.rotatePrism distinguishes CW vs CCW pitch sweeps cleanly", () => {
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  const prevVol = game.state.progress.volume;
  const harness = createMockAudioHarness();
  globalThis.window = { AudioContext: harness.MockAudioContext };

  try {
    game.AudioEngine.ctx = null;
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = true;
    game.state.progress.volume = 0.8;

    game.AudioEngine.rotatePrism(1, 0);
    assert.equal(game.AudioEngine.lastCue, "rotatePrism");
    assert.equal(harness.createdOscillators.length, 2);
    const cwStart = harness.createdOscillators[0].ramps[0].v;
    const cwEnd = harness.createdOscillators[0].ramps[1].v;
    assert.ok(cwEnd > cwStart, "CW rotation sweeps upward");

    game.AudioEngine.rotatePrism(-1, 2);
    assert.equal(harness.createdOscillators.length, 4);
    const ccwStart = harness.createdOscillators[2].ramps[0].v;
    const ccwEnd = harness.createdOscillators[2].ramps[1].v;
    assert.ok(ccwEnd < ccwStart, "CCW rotation sweeps downward");
  } finally {
    game.AudioEngine.ctx = null;
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
    game.state.progress.volume = prevVol;
  }
});

test("Task 100: AudioEngine.linkBeam scales harmonic pitch by relay chain depth", () => {
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  const prevVol = game.state.progress.volume;
  const harness = createMockAudioHarness();
  globalThis.window = { AudioContext: harness.MockAudioContext };

  try {
    game.AudioEngine.ctx = null;
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = true;
    game.state.progress.volume = 0.8;

    game.AudioEngine.linkBeam(1);
    const f1 = harness.createdOscillators[0].ramps[0].v;
    game.AudioEngine.linkBeam(3);
    const f3 = harness.createdOscillators[2].ramps[0].v;
    assert.equal(game.AudioEngine.lastCue, "linkBeam");
    assert.ok(f3 > f1);
  } finally {
    game.AudioEngine.ctx = null;
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
    game.state.progress.volume = prevVol;
  }
});

test("Task 101: AudioEngine.receptorActivate plays distinct 3-note harmonic triad on receptor unlock", () => {
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  const prevVol = game.state.progress.volume;
  const harness = createMockAudioHarness();
  globalThis.window = { AudioContext: harness.MockAudioContext };

  try {
    game.AudioEngine.ctx = null;
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = true;
    game.state.progress.volume = 0.8;

    game.AudioEngine.receptorActivate();
    assert.equal(game.AudioEngine.lastCue, "receptorActivate");
    assert.equal(harness.createdOscillators.length, 3);
    assert.ok(harness.createdOscillators[2].ramps[0].v > harness.createdOscillators[0].ramps[0].v);
  } finally {
    game.AudioEngine.ctx = null;
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
    game.state.progress.volume = prevVol;
  }
});

test("Task 102: AudioEngine.hazardWarn triggers urgency-scaled warning pulses", () => {
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  const prevVol = game.state.progress.volume;
  const harness = createMockAudioHarness();
  globalThis.window = { AudioContext: harness.MockAudioContext };

  try {
    game.AudioEngine.ctx = null;
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = true;
    game.state.progress.volume = 0.8;

    game.AudioEngine.hazardWarn(0);
    const lowFreq = harness.createdOscillators[0].ramps[0].v;
    game.AudioEngine.hazardWarn(1);
    const highFreq = harness.createdOscillators[2].ramps[0].v;
    assert.equal(game.AudioEngine.lastCue, "hazardWarn");
    assert.ok(highFreq > lowFreq);
  } finally {
    game.AudioEngine.ctx = null;
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
    game.state.progress.volume = prevVol;
  }
});

test("Task 103: AudioEngine.sentryAlert fires radar chirp once per detection cycle", () => {
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  const prevVol = game.state.progress.volume;
  const harness = createMockAudioHarness();
  globalThis.window = { AudioContext: harness.MockAudioContext };

  try {
    game.AudioEngine.ctx = null;
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = true;
    game.state.progress.volume = 0.8;

    const sentry = { x: 2, y: 2, angle: 0, alertState: "patrol", recoveryTimer: 0, detectFlash: 0, detectNotified: false };
    game.updateSentryAlertState(sentry, true, 0.05);
    assert.equal(game.AudioEngine.lastCue, "sentryAlert");
    assert.equal(harness.createdOscillators.length, 2);

    // Subsequent spotted frame must not spam extra chirps
    game.updateSentryAlertState(sentry, true, 0.05);
    assert.equal(harness.createdOscillators.length, 2);
  } finally {
    game.AudioEngine.ctx = null;
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
    game.state.progress.volume = prevVol;
  }
});

test("Task 104: AudioEngine.win layers harmonic fanfare and extends cadence on final sector", () => {
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  const prevVol = game.state.progress.volume;
  const harness = createMockAudioHarness();
  globalThis.window = { AudioContext: harness.MockAudioContext };

  try {
    game.AudioEngine.ctx = null;
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = true;
    game.state.progress.volume = 0.8;

    game.AudioEngine.win(false);
    const stdCount = harness.createdOscillators.length;
    game.AudioEngine.win(true);
    const totalCount = harness.createdOscillators.length;
    assert.equal(game.AudioEngine.lastCue, "win");
    assert.ok(totalCount - stdCount > stdCount);
  } finally {
    game.AudioEngine.ctx = null;
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
    game.state.progress.volume = prevVol;
  }
});

test("Task 105: AudioEngine.lose distinguishes hazard, sentry, and moves failure curves", () => {
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  const prevVol = game.state.progress.volume;
  const harness = createMockAudioHarness();
  globalThis.window = { AudioContext: harness.MockAudioContext };

  try {
    game.AudioEngine.ctx = null;
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = true;
    game.state.progress.volume = 0.8;

    game.AudioEngine.lose("hazard");
    const hazStart = harness.createdOscillators[0].ramps[0].v;
    game.AudioEngine.lose("sentry");
    const sentryStart = harness.createdOscillators[3].ramps[0].v;
    assert.equal(game.AudioEngine.lastCue, "lose");
    assert.equal(harness.createdOscillators.length, 6);
    assert.ok(hazStart > sentryStart);
  } finally {
    game.AudioEngine.ctx = null;
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
    game.state.progress.volume = prevVol;
  }
});

test("Task 106: Volume clamping, mute toggle, UI sync, and zero-volume silence guard persist across reloads", () => {
  const prevStorage = globalThis.localStorage;
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  const prevVol = game.state.progress.volume;
  const store = new Map();
  const harness = createMockAudioHarness();
  globalThis.window = { AudioContext: harness.MockAudioContext };
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    game.AudioEngine.ctx = null;
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = true;

    game.setMasterVolume(1.7);
    assert.equal(game.state.progress.volume, 1);

    game.setMasterVolume(-0.4);
    assert.equal(game.state.progress.volume, 0);
    assert.equal(game.AudioEngine.playTone(440, 440, 0.1, "sine", 0.2), false);

    game.setMasterVolume(0.25);
    assert.equal(game.AudioEngine.playTone(440, 440, 0.1, "sine", 0.2), true);
    const peakGain = harness.createdGains[0].ramps.find((r) => r.kind === "lin").v;
    assert.ok(Math.abs(peakGain - 0.05) < 1e-6);

    game.toggleSound();
    assert.equal(game.state.progress.soundOn, false);
    assert.equal(game.AudioEngine.playTone(440, 440, 0.1, "sine", 0.2), false);

    // Simulate page reload from persisted localStorage
    game.state.progress.soundOn = true;
    game.state.progress.volume = 0.8;
    game.loadProgress();
    assert.equal(game.state.progress.soundOn, false);
    assert.equal(game.state.progress.volume, 0.25);
  } finally {
    game.AudioEngine.ctx = null;
    globalThis.localStorage = prevStorage;
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
    game.state.progress.volume = prevVol;
  }
});

test("Task 107: AudioEngine.stopAll and dispose clean up active nodes, close context, and allow re-init", () => {
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  const prevVol = game.state.progress.volume;
  const harness = createMockAudioHarness();
  globalThis.window = { AudioContext: harness.MockAudioContext };

  try {
    game.AudioEngine.ctx = null;
    game.AudioEngine.activeNodes.clear();
    game.AudioEngine.resetAvailability();
    game.state.progress.soundOn = true;
    game.state.progress.volume = 0.8;

    game.AudioEngine.win(true);
    assert.ok(game.AudioEngine.activeNodes.size >= 5);

    // Muting mid-fanfare halts active nodes cleanly
    game.toggleSound();
    assert.equal(game.state.progress.soundOn, false);
    assert.equal(game.AudioEngine.activeNodes.size, 0);

    // Disposing closes AudioContext and clears cached reference safely
    game.AudioEngine.dispose();
    assert.equal(game.AudioEngine.ctx, null);
    assert.equal(harness.getClosedCount(), 1);

    // Re-enabling sound creates a fresh context cleanly
    game.toggleSound();
    assert.equal(game.state.progress.soundOn, true);
    assert.ok(game.AudioEngine.ctx);
  } finally {
    game.AudioEngine.dispose();
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
    game.state.progress.volume = prevVol;
  }
});

test("Task 108: All cues are safe without AudioContext and retain full visual/SR feedback when muted", () => {
  const prevWin = globalThis.window;
  const prevSound = game.state.progress.soundOn;
  globalThis.window = undefined;

  try {
    game.AudioEngine.dispose();
    game.state.progress.soundOn = false;

    const cueCalls = [
      () => game.AudioEngine.click(),
      () => game.AudioEngine.rotatePrism(1, 0),
      () => game.AudioEngine.linkBeam(2),
      () => game.AudioEngine.receptorActivate(),
      () => game.AudioEngine.step(),
      () => game.AudioEngine.exactMatchRefund(),
      () => game.AudioEngine.wallBump(),
      () => game.AudioEngine.lockedExit(),
      () => game.AudioEngine.tremorWarn(),
      () => game.AudioEngine.tremorStrike(),
      () => game.AudioEngine.hazardWarn(0.5),
      () => game.AudioEngine.disruption(),
      () => game.AudioEngine.sentryAlert(),
      () => game.AudioEngine.win(true),
      () => game.AudioEngine.lose("hazard")
    ];
    for (const invoke of cueCalls) {
      assert.doesNotThrow(invoke);
    }

    // Gameplay feedback events deliver visual + SR equivalents without audio
    game.loadLevel(2);
    game.state.screen = "game";
    game.state.disruptionTimer = 0.01;
    game.updateLaserDisruptions(0.05);
    assert.equal(game.state.lastVisualCue.kind, "disruption");
    assert.ok(game.state.lastSrAnnouncement.message.includes("CORE SURGE"));

    game.triggerGameOverSequence();
    assert.equal(game.state.damageFlash, 1);
    assert.ok(game.state.floatingTexts.some((t) => t.text === "SIGNAL LOST"));
  } finally {
    game.AudioEngine.dispose();
    globalThis.window = prevWin;
    game.state.progress.soundOn = prevSound;
  }
});
