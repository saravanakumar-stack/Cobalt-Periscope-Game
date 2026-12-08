/* ============================================================================
   G0865: COBALT PERISCOPE
   Complete HTML5 Canvas 2D Puzzle-Stealth Game (No External Game Engine)
   ============================================================================ */

"use strict";

// ----------------------------------------------------------------------------
// CONSTANTS & DIRECTION HELPERS
// ----------------------------------------------------------------------------
const STORAGE_KEY = "cobalt_periscope_g0865_save_v1";
const SAVE_SCHEMA_VERSION = 2;
const HAZARD_GRACE_DURATION = 2.6;
const SENTRY_HIT_RADIUS = 0.5;

const DIR_VECTORS = [
  { dx: 0, dy: -1, name: "UP", arrow: "↑" },    // 0: North
  { dx: 1, dy: 0, name: "RIGHT", arrow: "→" },  // 1: East
  { dx: 0, dy: 1, name: "DOWN", arrow: "↓" },   // 2: South
  { dx: -1, dy: 0, name: "LEFT", arrow: "←" }   // 3: West
];

const TILE_WALL = "#";
const TILE_CRYSTAL = "C";
const TILE_FLOOR = ".";
const TILE_HAZARD = "H";
const TILE_MATCH = "M";
const TILE_MIRROR_FWD = "/";
const TILE_MIRROR_BACK = "\\";
const TILE_START = "S";
const TILE_EXIT = "E";
const TILE_RECEPTOR = "R";
const TILE_PERISCOPE = "P";

// ----------------------------------------------------------------------------
// THREE DISTINCT PLAYABLE LEVELS
// ----------------------------------------------------------------------------
const LEVELS = [
  {
    id: 1,
    code: "LVL 1",
    name: "BEGINNER MINE",
    difficulty: "EASY",
    diffClass: "diff-easy",
    description:
      "Single-screen introductory sector. Rotate two cobalt periscope nodes to stabilize volatile corridors, earn exact-match step refunds, and slip past slow sentries.",
    moveBudget: 24,
    requiresReceptor: false,
    tremorConfig: {
      enabled: false,
      interval: 0,
      warningDuration: 0,
      shiftCount: 0
    },
    disruptionConfig: {
      enabled: false,
      interval: 0,
      duration: 0
    },
    tutorialText:
      "1) Click P1 & P2 prisms to aim the blue laser across red Hazard Corridors. 2) Step on beam-lit ◇ pads for +1 Move Refunds. 3) Move with Arrow Keys / WASD, dodge slow sentries, reach EXIT.",
    map: [
      "############",
      "#...###C#.C#",
      "#P.MHHMP#..#",
      "#...##.M#..#",
      "#S..#C#H#..#",
      "#...###H#.E#",
      "#...#C#M...#",
      "#C..###...C#",
      "############"
    ],
    periscopes: [
      { id: "P1", x: 1, y: 2, dir: 0, emitter: true },
      { id: "P2", x: 7, y: 2, dir: 1, emitter: false }
    ],
    sentries: [
      { id: "S1", waypoints: [[2, 6], [2, 3]], speed: 1.25 },
      { id: "S2", waypoints: [[9, 3], [9, 7]], speed: 1.25 }
    ]
  },
  {
    id: 2,
    code: "LVL 2",
    name: "MAGNETIC MINE",
    difficulty: "MEDIUM",
    diffClass: "diff-medium",
    description:
      "Expanded magnetic gallery with three connected periscopes, a 45-degree crystal reflector, four sentries, tighter move budget, and periodic magnetic ore tremors.",
    moveBudget: 18,
    requiresReceptor: true,
    tremorConfig: {
      enabled: true,
      interval: 14.0,
      warningDuration: 3.0,
      shiftCount: 1
    },
    disruptionConfig: {
      enabled: false,
      interval: 0,
      duration: 0
    },
    tutorialText:
      "Magnetic Ore Tremors shift prism alignment every 14s! Re-align P1→P2→P3 to keep bridges blue, reach the Exit chamber, then aim P3 UP to energize Receptor [R] and unlock EXIT.",
    map: [
      "################",
      "#PMMHHMM\\#....C#",
      "#....#..M#..#..#",
      "#....#C.M#.#R#.#",
      "#S...##.H.##H#.#",
      "#.#..#..PMHMP#.#",
      "#.#C.#C####.M..#",
      "#....#....##H..#",
      "#....#....##H..#",
      "#C..C#....##M.E#",
      "################"
    ],
    periscopes: [
      { id: "P1", x: 1, y: 1, dir: 2, emitter: true },
      { id: "P2", x: 8, y: 5, dir: 3, emitter: false },
      { id: "P3", x: 12, y: 5, dir: 1, emitter: false }
    ],
    sentries: [
      { id: "S1", waypoints: [[2, 2], [4, 2]], speed: 1.95 },
      { id: "S2", waypoints: [[4, 3], [1, 3]], speed: 1.95 },
      { id: "S3", waypoints: [[7, 2], [7, 4]], speed: 1.95 },
      { id: "S4", waypoints: [[13, 6], [13, 9]], speed: 2.05 }
    ]
  },
  {
    id: 3,
    code: "LVL 3",
    name: "COBALT CORE",
    difficulty: "HARD",
    diffClass: "diff-hard",
    description:
      "Deep Cobalt Core nexus. Four interconnected periscopes, multiple crystal reflections, narrow bridges, fast sentries, strict move budget, frequent tremors, and core laser disruptions.",
    moveBudget: 15,
    requiresReceptor: true,
    tremorConfig: {
      enabled: true,
      interval: 10.0,
      warningDuration: 2.5,
      shiftCount: 2
    },
    disruptionConfig: {
      enabled: true,
      interval: 12.0,
      warningDuration: 2.2,
      duration: 2.4
    },
    tutorialText:
      "Link all 4 nodes (P1→P2→P3→P4→R) across 4 crystal reflectors. Watch for Magnetic Tremors (every 10s) and Core Laser Disruptions (every 12s). Claim every ◇ Exact-Match refund!",
    map: [
      "##################",
      "#PMMMHM\\####R...C#",
      "#.S..#.M##..M.E#.#",
      "#....#.H##.#H###.#",
      "#.#..#.M..#.M##..#",
      "#.#..#.H.#..\\HMP.#",
      "#....##PMHM\\###..#",
      "#C....#####M#C...#",
      "#..#....#..H#....#",
      "#..#.#..#..M#.#..#",
      "#.......#..P.../C#",
      "##################"
    ],
    periscopes: [
      { id: "P1", x: 1, y: 1, dir: 3, emitter: true },
      { id: "P2", x: 7, y: 6, dir: 0, emitter: false },
      { id: "P3", x: 11, y: 10, dir: 3, emitter: false },
      { id: "P4", x: 15, y: 5, dir: 2, emitter: false }
    ],
    sentries: [
      { id: "S1", waypoints: [[3, 5], [3, 2]], speed: 2.55 },
      { id: "S2", waypoints: [[6, 4], [6, 2]], speed: 2.55 },
      { id: "S3", waypoints: [[9, 4], [8, 4], [8, 5]], speed: 2.45 },
      { id: "S4", waypoints: [[15, 1], [13, 1], [13, 2]], speed: 2.45 },
      { id: "S5", waypoints: [[15, 6], [15, 9]], speed: 2.7 }
    ]
  }
];

// ----------------------------------------------------------------------------
// GLOBAL GAME STATE & SETTINGS
// ----------------------------------------------------------------------------
const state = {
  screen: "title", // title | levels | instructions | game
  previousScreen: "title",
  paused: false,
  ended: false,
  currentLevelIndex: 0,
  level: null,

  // Grid & entities
  cols: 0,
  rows: 0,
  grid: [],
  conduitPaths: [],
  startPos: { x: 1, y: 1 },
  exitPos: { x: 1, y: 1 },
  receptorPos: null,
  receptorAligned: false,
  receptorPowered: false,
  receptorActivationAnim: 0,

  player: {
    x: 1,
    y: 1,
    renderX: 1,
    renderY: 1,
    facing: 1,
    visualFacing: 0,
    stepGlow: 0,
    moveBob: 0,
    idleTime: 0
  },
  stepTrails: [],
  blockedBump: null,
  bumpToastCooldown: 0,
  damageFlash: 0,
  checkpoint: null,
  checkpointShieldTimer: 0,
  undoStack: [],

  periscopes: [],
  beamSegments: [],
  beamReflections: [],
  beamIntersections: [],
  hasComputedInitialBeams: false,
  illuminatedTiles: new Set(),
  tileTransitions: new Map(),
  consumedMatchTiles: new Set(),

  sentries: [],

  // Budget & scoring
  maxMoves: 0,
  remainingMoves: 0,
  movesTaken: 0,
  refundsEarned: 0,
  prismRotations: 0,
  elapsedTime: 0,

  // Hazards & environment timers
  hazardGraceTimer: 0,
  hazardGraceActive: false,

  tremorTimer: 0,
  tremorWarning: false,
  tremorFlashTimer: 0,
  tremorCount: 0,
  tremorWaves: [],
  lastShiftedIds: [],
  shakeIntensity: 0,

  disruptionTimer: 0,
  disruptionWarning: false,
  laserDisrupted: false,
  disruptionRemaining: 0,

  // Visual FX
  time: 0,
  tileSize: 48,
  boardOriginX: 0,
  boardOriginY: 0,
  hoverNodeId: null,
  touchRotateDir: 1,
  ambientParticles: [],
  menuParticles: [],
  fxParticles: [],
  floatingTexts: [],
  toastTimer: 0,
  toastPriority: 0,
  lastNotification: null,
  lastFocusedElement: null,
  confirmAction: null,
  confirmCancelAction: null,
  transitionTimeout: null,
  transitionHideTimeout: null,
  transitionToken: 0,
  orientationResizeTimeout: null,
  isLoadingLevel: false,

  // Progress & preferences
  progress: {
    version: SAVE_SCHEMA_VERSION,
    unlockedLevel: 1,
    completed: {},
    stats: {
      totalAttempts: 0,
      totalMoves: 0,
      totalRefunds: 0
    },
    soundOn: true,
    volume: 0.8,
    shakeOn: true,
    particlesOn: true,
    reducedMotion: false,
    animationIntensity: "full", // full | subtle | minimal
    highContrast: false,
    touchMode: "auto" // auto | on | off
  }
};

// ----------------------------------------------------------------------------
// WEB AUDIO SYNTHESIZER (NO EXTERNAL ASSETS)
// ----------------------------------------------------------------------------
const AudioEngine = {
  ctx: null,
  unavailable: false,
  lastCue: null,
  activeNodes: new Set(),

  ensureContext() {
    if (!state.progress.soundOn || this.unavailable || typeof window === "undefined") {
      return null;
    }
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
          this.unavailable = true;
          return null;
        }
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended" && typeof this.ctx.resume === "function") {
        const p = this.ctx.resume();
        if (p && typeof p.catch === "function") {
          p.catch(() => { });
        }
      }
      if (this.ctx && this.ctx.state === "closed") {
        this.ctx = null;
        return null;
      }
      return this.ctx;
    } catch (err) {
      this.unavailable = true;
      this.ctx = null;
      return null;
    }
  },

  resetAvailability() {
    this.unavailable = false;
  },

  playTone(freq, endFreq, duration, type = "sine", volume = 0.12, delay = 0) {
    const masterVol = clampVolume(state.progress.volume);
    if (!state.progress.soundOn || masterVol <= 0) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;

    try {
      const now = ctx.currentTime + Math.max(0, delay);
      const safeDur = Math.max(0.01, duration);
      const safeVol = Math.max(0.0001, volume * masterVol);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + safeDur);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(safeVol, now + Math.min(0.012, safeDur * 0.5));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      const entry = { osc, gain };
      this.activeNodes.add(entry);
      osc.onended = () => {
        this.activeNodes.delete(entry);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (err) {
          // Ignore cleanup errors on already-disconnected nodes
        }
      };
      osc.start(now);
      osc.stop(now + safeDur + 0.02);
      return true;
    } catch (err) {
      return false;
    }
  },

  stopAll() {
    for (const entry of Array.from(this.activeNodes)) {
      this.activeNodes.delete(entry);
      try {
        if (entry.osc && typeof entry.osc.stop === "function") entry.osc.stop(0);
      } catch (err) {
        // Ignore already-stopped oscillators
      }
      try {
        if (entry.osc && typeof entry.osc.disconnect === "function") entry.osc.disconnect();
        if (entry.gain && typeof entry.gain.disconnect === "function") entry.gain.disconnect();
      } catch (err) {
        // Ignore cleanup errors on already-disconnected nodes
      }
    }
  },

  dispose() {
    this.stopAll();
    const ctx = this.ctx;
    this.ctx = null;
    this.lastCue = null;
    if (ctx && ctx.state !== "closed" && typeof ctx.close === "function") {
      try {
        const res = ctx.close();
        if (res && typeof res.catch === "function") {
          res.catch(() => { });
        }
      } catch (err) {
        // Ignore close errors in restricted contexts
      }
    }
  },

  click() {
    this.playTone(540, 680, 0.06, "triangle", 0.08);
  },

  rotatePrism(dirDelta = 1, prismDir = 0) {
    this.lastCue = "rotatePrism";
    const stepShift = (Number(prismDir) || 0) * 32;
    const isCCW = Number(dirDelta) < 0;
    const startFreq = (isCCW ? 520 : 320) + stepShift;
    const endFreq = (isCCW ? 290 : 620) + stepShift;
    this.playTone(startFreq, endFreq, 0.09, "sawtooth", 0.055);
    this.playTone(isCCW ? 760 + stepShift : 880 + stepShift, isCCW ? 640 + stepShift : 1100 + stepShift, 0.075, "sine", 0.065, 0.025);
  },

  linkBeam(linkedCount = 1) {
    this.lastCue = "linkBeam";
    const depth = Math.max(1, Math.min(4, Number(linkedCount) || 1));
    const baseFreq = 440 + (depth - 1) * 90;
    this.playTone(baseFreq, baseFreq * 1.5, 0.14, "sine", 0.085);
    this.playTone(baseFreq * 2, baseFreq * 2.25, 0.12, "triangle", 0.045, 0.03);
  },

  receptorActivate() {
    this.lastCue = "receptorActivate";
    this.playTone(523.25, 523.25, 0.11, "triangle", 0.095, 0);
    this.playTone(783.99, 783.99, 0.13, "sine", 0.1, 0.055);
    this.playTone(1046.5, 1174.66, 0.24, "sine", 0.12, 0.11);
  },

  step() {
    this.playTone(190, 110, 0.055, "triangle", 0.07);
  },

  exactMatchRefund() {
    this.playTone(587.33, 587.33, 0.09, "sine", 0.1);
    this.playTone(880, 1174.66, 0.16, "sine", 0.12, 0.055);
  },

  wallBump() {
    this.playTone(115, 65, 0.08, "square", 0.06);
  },

  lockedExit() {
    this.playTone(220, 165, 0.09, "triangle", 0.08, 0);
    this.playTone(185, 130, 0.12, "triangle", 0.08, 0.07);
  },

  tremorWarn() {
    this.lastCue = "tremorWarn";
    this.playTone(95, 72, 0.25, "sawtooth", 0.08);
  },

  hazardWarn(urgency = 0) {
    this.lastCue = "hazardWarn";
    const lift = Math.max(0, Math.min(1, Number(urgency) || 0)) * 110;
    this.playTone(460 + lift, 340 + lift, 0.1, "triangle", 0.085, 0);
    this.playTone(580 + lift, 430 + lift, 0.11, "sine", 0.07, 0.09);
  },

  sentryAlert() {
    this.lastCue = "sentryAlert";
    this.playTone(840, 1260, 0.07, "square", 0.05, 0);
    this.playTone(1260, 980, 0.09, "triangle", 0.07, 0.065);
  },

  tremorStrike() {
    this.playTone(140, 48, 0.35, "sawtooth", 0.14);
    this.playTone(420, 180, 0.22, "square", 0.06, 0.04);
  },

  disruption() {
    this.playTone(260, 140, 0.18, "sawtooth", 0.07);
  },

  win(isFinal = false) {
    this.lastCue = "win";
    this.playTone(130.81, 130.81, 0.25, "sine", 0.08, 0);
    this.playTone(523.25, 523.25, 0.12, "triangle", 0.11, 0);
    this.playTone(659.25, 659.25, 0.12, "triangle", 0.11, 0.09);
    this.playTone(783.99, 783.99, 0.15, "triangle", 0.12, 0.18);
    this.playTone(1046.5, 1046.5, 0.34, "sine", 0.14, 0.28);
    if (isFinal) {
      this.playTone(1318.51, 1318.51, 0.36, "sine", 0.1, 0.42);
      this.playTone(1567.98, 1567.98, 0.42, "triangle", 0.11, 0.52);
    }
  },

  lose(cause = "default") {
    this.lastCue = "lose";
    const startFreq = cause === "hazard" ? 340 : cause === "sentry" ? 280 : 260;
    this.playTone(startFreq, 175, 0.16, "sawtooth", 0.1, 0);
    this.playTone(175, 70, 0.34, "sawtooth", 0.11, 0.14);
    this.playTone(115, 52, 0.38, "triangle", 0.09, 0.14);
  }
};

// ----------------------------------------------------------------------------
// DOM REFERENCES
// ----------------------------------------------------------------------------
const dom = {};

function cacheDom() {
  dom.appShell = document.getElementById("app");
  dom.srAnnouncer = document.getElementById("sr-announcer");
  dom.screens = {
    title: document.getElementById("screen-title"),
    levels: document.getElementById("screen-levels"),
    instructions: document.getElementById("screen-instructions"),
    game: document.getElementById("screen-game")
  };

  dom.menuBgCanvas = document.getElementById("menuBgCanvas");
  dom.menuBgCtx = dom.menuBgCanvas ? dom.menuBgCanvas.getContext("2d") : null;

  dom.levelTransition = document.getElementById("level-transition");
  dom.transitionTitle = document.getElementById("transition-title");
  dom.transitionSub = document.getElementById("transition-sub");
  dom.transitionBarFill = document.getElementById("transition-bar-fill");

  dom.btnStartGame = document.getElementById("btn-start-game");
  dom.btnLevelSelect = document.getElementById("btn-level-select");
  dom.btnInstructions = document.getElementById("btn-instructions");
  dom.btnSettings = document.getElementById("btn-settings");
  dom.btnTitleSound = document.getElementById("btn-title-sound");
  dom.titleProgressNote = document.getElementById("title-progress-note");

  dom.btnLevelsBack = document.getElementById("btn-levels-back");
  dom.levelStatsPanel = document.getElementById("level-stats-panel");
  dom.levelCardsGrid = document.getElementById("level-cards-grid");

  dom.btnInstructionsBack = document.getElementById("btn-instructions-back");

  // HUD
  dom.hudLevelName = document.getElementById("hud-level-name");
  dom.hudSectorBar = document.getElementById("hud-sector-bar");
  dom.hudPlayerPos = document.getElementById("hud-player-pos");
  dom.hudTimer = document.getElementById("hud-timer");
  dom.hudMoves = document.getElementById("hud-moves");
  dom.hudMovesBar = document.getElementById("hud-moves-bar");
  dom.hudNodes = document.getElementById("hud-nodes");
  dom.hudNodesBar = document.getElementById("hud-nodes-bar");
  dom.hudPrismDirs = document.getElementById("hud-prism-dirs");
  dom.hudTremor = document.getElementById("hud-tremor");
  dom.hudTremorBox = document.getElementById("hud-tremor-box");
  dom.hudTremorBar = document.getElementById("hud-tremor-bar");
  dom.btnHudUndo = document.getElementById("btn-hud-undo");
  dom.btnHudPause = document.getElementById("btn-hud-pause");
  dom.btnHudRestart = document.getElementById("btn-hud-restart");
  dom.btnHudSound = document.getElementById("btn-hud-sound");

  // Tutorial & Canvas
  dom.tutorialBanner = document.getElementById("tutorial-banner");
  dom.tutorialText = document.getElementById("tutorial-text");
  dom.btnTutorialDismiss = document.getElementById("btn-tutorial-dismiss");
  dom.canvasStage = document.getElementById("canvas-stage");
  dom.canvas = document.getElementById("gameCanvas");
  dom.ctx = dom.canvas.getContext("2d");
  dom.canvasToast = document.getElementById("canvas-toast");

  // Touch controls
  dom.touchControls = document.getElementById("touch-controls");
  dom.dpadUp = document.getElementById("dpad-up");
  dom.dpadDown = document.getElementById("dpad-down");
  dom.dpadLeft = document.getElementById("dpad-left");
  dom.dpadRight = document.getElementById("dpad-right");
  dom.btnTouchDir = document.getElementById("btn-touch-dir");
  dom.prismTouchButtons = document.getElementById("prism-touch-buttons");

  // Modals
  dom.modalSettings = document.getElementById("modal-settings");
  dom.btnSettingSound = document.getElementById("btn-setting-sound");
  dom.inputSettingVolume = document.getElementById("input-setting-volume");
  dom.labelSettingVolume = document.getElementById("label-setting-volume");
  dom.btnSettingShake = document.getElementById("btn-setting-shake");
  dom.btnSettingParticles = document.getElementById("btn-setting-particles");
  dom.btnSettingAnimationIntensity = document.getElementById("btn-setting-animation-intensity");
  dom.btnSettingReducedMotion = document.getElementById("btn-setting-reduced-motion");
  dom.btnSettingHighContrast = document.getElementById("btn-setting-high-contrast");
  dom.btnSettingControls = document.getElementById("btn-setting-controls");
  dom.btnSettingTransfer = document.getElementById("btn-setting-transfer");
  dom.btnSettingReset = document.getElementById("btn-setting-reset");
  dom.btnSettingsClose = document.getElementById("btn-settings-close");

  dom.modalPause = document.getElementById("modal-pause");
  dom.pauseMissionSummary = document.getElementById("pause-mission-summary");
  dom.btnPauseResume = document.getElementById("btn-pause-resume");
  dom.btnPauseRestart = document.getElementById("btn-pause-restart");
  dom.btnPauseSettings = document.getElementById("btn-pause-settings");
  dom.btnPauseShortcuts = document.getElementById("btn-pause-shortcuts");
  dom.btnPauseInstructions = document.getElementById("btn-pause-instructions");
  dom.btnPauseMenu = document.getElementById("btn-pause-menu");

  dom.modalComplete = document.getElementById("modal-complete");
  dom.completeSubtitle = document.getElementById("complete-subtitle");
  dom.completeStats = document.getElementById("complete-stats");
  dom.btnCompleteNext = document.getElementById("btn-complete-next");
  dom.btnCompleteRestart = document.getElementById("btn-complete-restart");
  dom.btnCompleteMenu = document.getElementById("btn-complete-menu");

  dom.modalGameOver = document.getElementById("modal-gameover");
  dom.gameoverReason = document.getElementById("gameover-reason");
  dom.gameoverStats = document.getElementById("gameover-stats");
  dom.btnGameOverCheckpoint = document.getElementById("btn-gameover-checkpoint");
  dom.btnGameOverRestart = document.getElementById("btn-gameover-restart");
  dom.btnGameOverMenu = document.getElementById("btn-gameover-menu");

  dom.modalVictory = document.getElementById("modal-victory");
  dom.victoryStats = document.getElementById("victory-stats");
  dom.btnVictoryReplay = document.getElementById("btn-victory-replay");
  dom.btnVictoryLevels = document.getElementById("btn-victory-levels");
  dom.btnVictoryMenu = document.getElementById("btn-victory-menu");

  dom.modalConfirm = document.getElementById("modal-confirm");
  dom.confirmTitle = document.getElementById("confirm-title");
  dom.confirmMessage = document.getElementById("confirm-message");
  dom.btnConfirmAccept = document.getElementById("btn-confirm-accept");
  dom.btnConfirmCancel = document.getElementById("btn-confirm-cancel");

  dom.modalShortcuts = document.getElementById("modal-shortcuts");
  dom.shortcutsList = document.getElementById("shortcuts-list");
  dom.btnShortcutsClose = document.getElementById("btn-shortcuts-close");

  dom.modalSaveTransfer = document.getElementById("modal-save-transfer");
  dom.saveTransferTextarea = document.getElementById("save-transfer-textarea");
  dom.saveTransferFeedback = document.getElementById("save-transfer-feedback");
  dom.btnSaveExport = document.getElementById("btn-save-export");
  dom.btnSaveCopy = document.getElementById("btn-save-copy");
  dom.btnSaveImport = document.getElementById("btn-save-import");
  dom.btnSaveTransferClose = document.getElementById("btn-save-transfer-close");
}

// ----------------------------------------------------------------------------
// PROGRESS & SETTINGS PERSISTENCE
// ----------------------------------------------------------------------------
function clampVolume(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0.8;
  return Math.max(0, Math.min(1, num));
}

function setMasterVolume(value) {
  state.progress.volume = clampVolume(value);
  saveProgress();
  syncSettingsUI();
}

function prefersSystemReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function getAnimationIntensity() {
  if (state.progress.reducedMotion) return "minimal";
  const raw = state.progress.animationIntensity;
  if (raw === "minimal" || raw === "subtle" || raw === "full") return raw;
  return "full";
}

function getAnimationScale() {
  const mode = getAnimationIntensity();
  if (mode === "minimal") return 0;
  if (mode === "subtle") return 0.45;
  return 1;
}

function setAnimationIntensity(level) {
  const normalized = ["full", "subtle", "minimal"].includes(level) ? level : "full";
  state.progress.animationIntensity = normalized;
  state.progress.reducedMotion = normalized === "minimal";
  saveProgress();
  syncSettingsUI();
  applyAccessibilityPreferences();
  return normalized;
}

function isReducedMotionActive() {
  return Boolean(state.progress.reducedMotion) || state.progress.animationIntensity === "minimal";
}

function areEnvironmentalParticlesEnabled() {
  return state.progress.particlesOn !== false && !isReducedMotionActive();
}

function isHighContrastActive() {
  return Boolean(state.progress.highContrast);
}

function applyAccessibilityPreferences() {
  if (typeof document === "undefined" || !document.body) return;
  const intensity = getAnimationIntensity();
  document.body.classList.toggle("reduced-motion", intensity === "minimal");
  document.body.classList.toggle("subtle-motion", intensity === "subtle");
  document.body.classList.toggle("high-contrast", isHighContrastActive());
}

function sanitizeCompletedRecords(rawCompleted) {
  const sanitized = {};
  if (!rawCompleted || typeof rawCompleted !== "object" || Array.isArray(rawCompleted)) {
    return sanitized;
  }
  const validIds = new Set(LEVELS.map((l) => l.id));
  for (const [key, entry] of Object.entries(rawCompleted)) {
    const lvlId = Number(key);
    if (!Number.isInteger(lvlId) || !validIds.has(lvlId)) continue;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const bestMovesLeft = Math.max(0, Math.floor(Number(entry.bestMovesLeft) || 0));
    const bestRefunds = Math.max(0, Math.floor(Number(entry.bestRefunds) || 0));
    const rawStars = Number(entry.bestStars);
    const bestStars = Number.isFinite(rawStars) ? Math.max(0, Math.min(3, Math.round(rawStars))) : 0;
    const rawTime = Number(entry.bestTime);
    const bestTime = Number.isFinite(rawTime) && rawTime > 0 ? Math.min(86400, rawTime) : null;
    sanitized[lvlId] = { bestMovesLeft, bestRefunds, bestTime, bestStars };
  }
  return sanitized;
}

function validateSaveData(raw) {
  const errors = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    errors.push("Save payload must be a JSON object.");
    return { valid: false, errors, normalized: null };
  }
  if (raw.version !== undefined) {
    const v = Number(raw.version);
    if (!Number.isFinite(v) || v < 1 || v > SAVE_SCHEMA_VERSION) {
      errors.push(`Unsupported save version: ${raw.version}`);
    }
  }
  if (raw.unlockedLevel !== undefined) {
    const ul = Number(raw.unlockedLevel);
    if (!Number.isFinite(ul) || ul < 1) {
      errors.push("unlockedLevel must be a positive number.");
    }
  }
  if (raw.completed !== undefined && (typeof raw.completed !== "object" || Array.isArray(raw.completed) || raw.completed === null)) {
    errors.push("completed records must be an object map.");
  }
  if (raw.stats !== undefined && (typeof raw.stats !== "object" || Array.isArray(raw.stats) || raw.stats === null)) {
    errors.push("stats must be an object.");
  }

  const normalized = migrateSaveData(raw);
  return {
    valid: errors.length === 0 && normalized !== null,
    errors,
    normalized
  };
}

function migrateSaveData(parsed) {
  const defaultReduced = prefersSystemReducedMotion();
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }
  const sourceVersion = Math.max(1, Math.floor(Number(parsed.version) || 1));
  const parsedStats = parsed.stats && typeof parsed.stats === "object" ? parsed.stats : {};
  const reducedMotion = parsed.reducedMotion !== undefined ? Boolean(parsed.reducedMotion) : defaultReduced;
  let animationIntensity = ["full", "subtle", "minimal"].includes(parsed.animationIntensity)
    ? parsed.animationIntensity
    : (reducedMotion ? "minimal" : "full");
  if (reducedMotion) {
    animationIntensity = "minimal";
  }

  return {
    version: SAVE_SCHEMA_VERSION,
    migratedFrom: sourceVersion < SAVE_SCHEMA_VERSION ? sourceVersion : null,
    unlockedLevel: Math.max(1, Math.min(LEVELS.length, Number(parsed.unlockedLevel) || 1)),
    completed: sanitizeCompletedRecords(parsed.completed),
    stats: {
      totalAttempts: Math.max(0, Math.floor(Number(parsedStats.totalAttempts) || 0)),
      totalMoves: Math.max(0, Math.floor(Number(parsedStats.totalMoves) || 0)),
      totalRefunds: Math.max(0, Math.floor(Number(parsedStats.totalRefunds) || 0))
    },
    soundOn: parsed.soundOn !== undefined ? Boolean(parsed.soundOn) : true,
    volume: parsed.volume !== undefined ? clampVolume(parsed.volume) : 0.8,
    shakeOn: parsed.shakeOn !== undefined ? Boolean(parsed.shakeOn) : true,
    particlesOn: parsed.particlesOn !== undefined ? Boolean(parsed.particlesOn) : true,
    reducedMotion: reducedMotion || animationIntensity === "minimal",
    animationIntensity,
    highContrast: parsed.highContrast !== undefined ? Boolean(parsed.highContrast) : false,
    touchMode: ["auto", "on", "off"].includes(parsed.touchMode) ? parsed.touchMode : "auto"
  };
}

function createDefaultProgress() {
  const defaultReduced = prefersSystemReducedMotion();
  return {
    version: SAVE_SCHEMA_VERSION,
    unlockedLevel: 1,
    completed: {},
    stats: {
      totalAttempts: 0,
      totalMoves: 0,
      totalRefunds: 0
    },
    soundOn: true,
    volume: 0.8,
    shakeOn: true,
    particlesOn: true,
    reducedMotion: defaultReduced,
    animationIntensity: defaultReduced ? "minimal" : "full",
    highContrast: false,
    touchMode: "auto"
  };
}

function quarantineCorruptedSave(raw) {
  try {
    if (typeof raw === "string" && raw.length > 0) {
      localStorage.setItem(`${STORAGE_KEY}_corrupt_backup`, raw.slice(0, 4096));
    }
  } catch (err) {
    // Ignore backup write failures
  }
}

function loadProgress() {
  state.saveRecoveryNotice = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      let parsed = null;
      try {
        parsed = JSON.parse(raw);
      } catch (parseErr) {
        quarantineCorruptedSave(raw);
        state.progress = createDefaultProgress();
        state.saveRecoveryNotice = "Corrupted save data was backed up and reset to defaults.";
        saveProgress();
        return;
      }

      const migrated = migrateSaveData(parsed);
      if (migrated) {
        const { migratedFrom, ...clean } = migrated;
        state.progress = clean;
        if (migratedFrom) {
          saveProgress();
        }
      } else {
        quarantineCorruptedSave(raw);
        state.progress = createDefaultProgress();
        state.saveRecoveryNotice = "Unrecognized save structure was backed up and reset to defaults.";
        saveProgress();
      }
    } else {
      state.progress = createDefaultProgress();
    }
  } catch (err) {
    state.progress = createDefaultProgress();
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
  } catch (err) {
    // Ignore storage errors
  }
}

function exportSettingsJson() {
  return JSON.stringify(
    {
      kind: "cobalt_periscope_settings",
      version: SAVE_SCHEMA_VERSION,
      settings: {
        soundOn: Boolean(state.progress.soundOn),
        volume: clampVolume(state.progress.volume),
        shakeOn: Boolean(state.progress.shakeOn),
        particlesOn: state.progress.particlesOn !== false,
        reducedMotion: isReducedMotionActive(),
        animationIntensity: getAnimationIntensity(),
        highContrast: isHighContrastActive(),
        touchMode: ["auto", "on", "off"].includes(state.progress.touchMode) ? state.progress.touchMode : "auto"
      }
    },
    null,
    2
  );
}

function importSettingsJson(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    return { ok: false, error: "Settings JSON cannot be empty." };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return { ok: false, error: "Malformed settings JSON." };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Settings payload must be a JSON object." };
  }
  if (parsed.kind && parsed.kind !== "cobalt_periscope_settings" && parsed.kind !== "cobalt_periscope_save") {
    return { ok: false, error: `Unsupported settings bundle type: ${parsed.kind}` };
  }

  const src = parsed.settings && typeof parsed.settings === "object" && !Array.isArray(parsed.settings)
    ? parsed.settings
    : parsed;
  const knownKeys = ["soundOn", "volume", "shakeOn", "particlesOn", "reducedMotion", "animationIntensity", "highContrast", "touchMode"];
  if (!knownKeys.some((k) => Object.prototype.hasOwnProperty.call(src, k))) {
    return { ok: false, error: "No valid settings fields found." };
  }

  const reduced = src.reducedMotion !== undefined ? Boolean(src.reducedMotion) : isReducedMotionActive();
  let intensity = ["full", "subtle", "minimal"].includes(src.animationIntensity)
    ? src.animationIntensity
    : (reduced ? "minimal" : getAnimationIntensity());
  if (reduced) intensity = "minimal";

  state.progress.soundOn = src.soundOn !== undefined ? Boolean(src.soundOn) : state.progress.soundOn;
  state.progress.volume = src.volume !== undefined ? clampVolume(src.volume) : state.progress.volume;
  state.progress.shakeOn = src.shakeOn !== undefined ? Boolean(src.shakeOn) : state.progress.shakeOn;
  state.progress.particlesOn = src.particlesOn !== undefined ? Boolean(src.particlesOn) : state.progress.particlesOn;
  state.progress.reducedMotion = reduced || intensity === "minimal";
  state.progress.animationIntensity = intensity;
  state.progress.highContrast = src.highContrast !== undefined ? Boolean(src.highContrast) : state.progress.highContrast;
  if (["auto", "on", "off"].includes(src.touchMode)) {
    state.progress.touchMode = src.touchMode;
  }

  saveProgress();
  syncSoundUI();
  syncSettingsUI();
  applyAccessibilityPreferences();
  syncTouchControlsVisibility();
  return { ok: true, settings: JSON.parse(exportSettingsJson()).settings };
}

function exportProgressJson() {
  const validated = validateSaveData(state.progress);
  const cleanProgress = validated.normalized || createDefaultProgress();
  return JSON.stringify(
    {
      kind: "cobalt_periscope_save",
      game: "G0865: Cobalt Periscope",
      version: SAVE_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      progress: cleanProgress
    },
    null,
    2
  );
}

function importProgressJson(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    return { ok: false, error: "Save JSON cannot be empty." };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return { ok: false, error: "Malformed JSON save data." };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Save payload must be a JSON object." };
  }
  if (parsed.kind && parsed.kind !== "cobalt_periscope_save") {
    return { ok: false, error: `Unsupported bundle type: ${parsed.kind}` };
  }

  const candidate = parsed.progress && typeof parsed.progress === "object" && !Array.isArray(parsed.progress)
    ? parsed.progress
    : parsed;

  if (
    candidate.unlockedLevel === undefined &&
    candidate.completed === undefined &&
    candidate.stats === undefined
  ) {
    return { ok: false, error: "Missing campaign progress fields (unlockedLevel / completed / stats)." };
  }

  const check = validateSaveData(candidate);
  if (!check.valid || !check.normalized) {
    return { ok: false, error: check.errors[0] || "Save data failed schema validation." };
  }

  const { migratedFrom, ...clean } = check.normalized;
  state.progress = clean;
  state.checkpoint = null;
  state.undoStack = [];
  saveProgress();
  syncSoundUI();
  syncSettingsUI();
  applyAccessibilityPreferences();
  syncTouchControlsVisibility();
  renderLevelSelectCards();
  updateTitleProgressNote();
  announceStatus("Save data imported successfully.");
  return { ok: true, progress: state.progress, migratedFrom };
}

// ----------------------------------------------------------------------------
// 1. GAME INITIALIZATION
// ----------------------------------------------------------------------------
let lastFrameTime = 0;
let instructionsReturnScreen = "title";

function initGame() {
  cacheDom();
  loadProgress();
  initMenuBackdropParticles();
  bindUIEvents();
  syncSoundUI();
  syncSettingsUI();
  applyAccessibilityPreferences();
  syncTouchControlsVisibility();
  renderLevelSelectCards();
  updateTitleProgressNote();
  resizeMenuCanvas();
  if (state.saveRecoveryNotice) {
    announceStatus(state.saveRecoveryNotice, "polite");
  }

  window.addEventListener("resize", handleViewportResize);
  window.addEventListener("orientationchange", () => {
    handleViewportResize();
    if (state.orientationResizeTimeout) clearTimeout(state.orientationResizeTimeout);
    state.orientationResizeTimeout = setTimeout(() => {
      state.orientationResizeTimeout = null;
      handleViewportResize();
    }, 90);
  });
  if (window.visualViewport && typeof window.visualViewport.addEventListener === "function") {
    window.visualViewport.addEventListener("resize", handleViewportResize);
  }
  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => resizeCanvas());
    observer.observe(dom.canvasStage);
  }

  lastFrameTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function initMenuBackdropParticles() {
  state.menuParticles = [];
  for (let i = 0; i < 55; i++) {
    state.menuParticles.push({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.018,
      vy: -0.01 - Math.random() * 0.022,
      size: 1.2 + Math.random() * 2.4,
      alpha: 0.2 + Math.random() * 0.55,
      hue: Math.random() < 0.7 ? "0, 208, 255" : "148, 163, 184"
    });
  }
}

function handleViewportResize() {
  resizeMenuCanvas();
  resizeCanvas();
}

function isCompactMobileDevice() {
  if (typeof window === "undefined") return false;
  const narrow = typeof window.innerWidth === "number" && window.innerWidth <= 768;
  const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  return Boolean(narrow || coarse);
}

function getEffectiveDpr(rawDpr = typeof window !== "undefined" ? window.devicePixelRatio : 1, compact = isCompactMobileDevice()) {
  const maxDpr = compact ? 1.5 : 2;
  return Math.max(1, Math.min(maxDpr, Number(rawDpr) || 1));
}

function resizeMenuCanvas() {
  if (!dom.menuBgCanvas) return;
  const dpr = getEffectiveDpr();
  dom.menuBgCanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
  dom.menuBgCanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
}

function bindUIEvents() {
  // Title Screen
  dom.btnStartGame.addEventListener("click", () => {
    AudioEngine.click();
    const targetIdx = Math.min(state.progress.unlockedLevel - 1, LEVELS.length - 1);
    startLevelFromMenu(targetIdx);
  });

  dom.btnLevelSelect.addEventListener("click", () => {
    AudioEngine.click();
    renderLevelSelectCards();
    showScreen("levels");
  });

  dom.btnInstructions.addEventListener("click", () => {
    AudioEngine.click();
    instructionsReturnScreen = "title";
    showScreen("instructions");
  });

  dom.btnSettings.addEventListener("click", () => {
    AudioEngine.click();
    syncSettingsUI();
    openModal(dom.modalSettings);
  });

  dom.btnTitleSound.addEventListener("click", toggleSound);

  // Level Select
  dom.btnLevelsBack.addEventListener("click", () => {
    AudioEngine.click();
    showScreen("title");
  });

  // Instructions
  dom.btnInstructionsBack.addEventListener("click", () => {
    AudioEngine.click();
    showScreen(instructionsReturnScreen);
    if (instructionsReturnScreen === "game" && state.paused) {
      openModal(dom.modalPause);
    }
  });

  // Settings Modal
  dom.btnSettingSound.addEventListener("click", () => {
    toggleSound();
    syncSettingsUI();
  });

  if (dom.inputSettingVolume) {
    dom.inputSettingVolume.addEventListener("input", (e) => {
      setMasterVolume(Number(e.target.value) / 100);
    });
    dom.inputSettingVolume.addEventListener("change", () => {
      AudioEngine.click();
    });
  }

  dom.btnSettingShake.addEventListener("click", () => {
    state.progress.shakeOn = !state.progress.shakeOn;
    AudioEngine.click();
    saveProgress();
    syncSettingsUI();
  });

  if (dom.btnSettingParticles) {
    dom.btnSettingParticles.addEventListener("click", () => {
      state.progress.particlesOn = state.progress.particlesOn === false;
      AudioEngine.click();
      saveProgress();
      syncSettingsUI();
    });
  }

  if (dom.btnSettingAnimationIntensity) {
    dom.btnSettingAnimationIntensity.addEventListener("click", () => {
      const order = ["full", "subtle", "minimal"];
      const curr = getAnimationIntensity();
      const next = order[(order.indexOf(curr) + 1) % order.length];
      AudioEngine.click();
      setAnimationIntensity(next);
      announceStatus(`Animation intensity set to ${next}`);
    });
  }

  if (dom.btnSettingReducedMotion) {
    dom.btnSettingReducedMotion.addEventListener("click", () => {
      state.progress.reducedMotion = !state.progress.reducedMotion;
      state.progress.animationIntensity = state.progress.reducedMotion ? "minimal" : "full";
      AudioEngine.click();
      saveProgress();
      syncSettingsUI();
      applyAccessibilityPreferences();
    });
  }

  if (dom.btnSettingHighContrast) {
    dom.btnSettingHighContrast.addEventListener("click", () => {
      state.progress.highContrast = !state.progress.highContrast;
      AudioEngine.click();
      saveProgress();
      syncSettingsUI();
      applyAccessibilityPreferences();
    });
  }

  dom.btnSettingControls.addEventListener("click", () => {
    const order = ["auto", "on", "off"];
    const next = order[(order.indexOf(state.progress.touchMode) + 1) % order.length];
    state.progress.touchMode = next;
    AudioEngine.click();
    saveProgress();
    syncSettingsUI();
    syncTouchControlsVisibility();
    resizeCanvas();
  });

  if (dom.btnSettingTransfer) {
    dom.btnSettingTransfer.addEventListener("click", () => {
      AudioEngine.click();
      dom.modalSettings.classList.add("hidden");
      if (dom.saveTransferTextarea) {
        dom.saveTransferTextarea.value = exportProgressJson();
      }
      if (dom.saveTransferFeedback) {
        dom.saveTransferFeedback.className = "save-transfer-feedback";
        dom.saveTransferFeedback.textContent = "Current save exported below.";
      }
      openModal(dom.modalSaveTransfer);
    });
  }

  dom.btnSettingReset.addEventListener("click", () => {
    AudioEngine.click();
    dom.modalSettings.classList.add("hidden");
    openConfirmDialog({
      title: "RESET SAVED PROGRESS?",
      message: "This will lock Levels 2 & 3 and clear all best move, time, star, and telemetry records.",
      confirmLabel: "RESET ALL",
      onConfirm: () => {
        resetAllProgress();
        openModal(dom.modalSettings);
        showToast("Saved progress reset. Level 1 unlocked.", "warn");
      },
      onCancel: () => {
        openModal(dom.modalSettings);
      }
    });
  });

  dom.btnSettingsClose.addEventListener("click", () => {
    AudioEngine.click();
    closeModal(dom.modalSettings);
    if (state.screen === "game" && state.paused && !state.ended) {
      renderPauseSummary();
      openModal(dom.modalPause);
    }
  });

  // HUD Controls
  if (dom.btnHudUndo) {
    dom.btnHudUndo.addEventListener("click", () => {
      AudioEngine.click();
      undoLastAction();
    });
  }

  dom.btnHudPause.addEventListener("click", () => {
    AudioEngine.click();
    togglePause();
  });

  dom.btnHudRestart.addEventListener("click", () => {
    AudioEngine.click();
    requestRestartWithConfirmation();
  });

  dom.btnHudSound.addEventListener("click", toggleSound);

  dom.btnTutorialDismiss.addEventListener("click", () => {
    AudioEngine.click();
    dom.tutorialBanner.classList.add("hidden");
    resizeCanvas();
  });

  // Pause Modal
  dom.btnPauseResume.addEventListener("click", () => {
    AudioEngine.click();
    togglePause(false);
  });

  dom.btnPauseRestart.addEventListener("click", () => {
    AudioEngine.click();
    dom.modalPause.classList.add("hidden");
    requestRestartWithConfirmation();
  });

  if (dom.btnPauseSettings) {
    dom.btnPauseSettings.addEventListener("click", () => {
      AudioEngine.click();
      dom.modalPause.classList.add("hidden");
      syncSettingsUI();
      openModal(dom.modalSettings);
    });
  }

  if (dom.btnPauseShortcuts) {
    dom.btnPauseShortcuts.addEventListener("click", () => {
      AudioEngine.click();
      dom.modalPause.classList.add("hidden");
      toggleShortcutsModal(true);
    });
  }

  dom.btnPauseInstructions.addEventListener("click", () => {
    AudioEngine.click();
    dom.modalPause.classList.add("hidden");
    instructionsReturnScreen = "game";
    showScreen("instructions");
  });

  dom.btnPauseMenu.addEventListener("click", () => {
    AudioEngine.click();
    if (shouldConfirmRestart()) {
      dom.modalPause.classList.add("hidden");
      openConfirmDialog({
        title: "RETURN TO MAIN MENU?",
        message: "Abort the active mission? Current run progress will be discarded.",
        confirmLabel: "MAIN MENU",
        onConfirm: () => returnToMainMenu(),
        onCancel: () => openModal(dom.modalPause)
      });
    } else {
      returnToMainMenu();
    }
  });

  // Complete Modal
  dom.btnCompleteNext.addEventListener("click", () => {
    AudioEngine.click();
    dom.modalComplete.classList.add("hidden");
    const nextIdx = state.currentLevelIndex + 1;
    if (nextIdx < LEVELS.length) {
      loadLevel(nextIdx);
      playLevelTransition(LEVELS[nextIdx]);
    } else {
      openVictoryModal();
    }
  });

  dom.btnCompleteRestart.addEventListener("click", () => {
    AudioEngine.click();
    dom.modalComplete.classList.add("hidden");
    restartLevel();
  });

  dom.btnCompleteMenu.addEventListener("click", () => {
    AudioEngine.click();
    returnToMainMenu();
  });

  // Game Over Modal
  if (dom.btnGameOverCheckpoint) {
    dom.btnGameOverCheckpoint.addEventListener("click", () => {
      AudioEngine.click();
      recoverFromCheckpoint();
    });
  }

  dom.btnGameOverRestart.addEventListener("click", () => {
    AudioEngine.click();
    dom.modalGameOver.classList.add("hidden");
    restartLevel();
  });

  dom.btnGameOverMenu.addEventListener("click", () => {
    AudioEngine.click();
    returnToMainMenu();
  });

  // Victory Modal
  dom.btnVictoryReplay.addEventListener("click", () => {
    AudioEngine.click();
    dom.modalVictory.classList.add("hidden");
    loadLevel(0);
    playLevelTransition(LEVELS[0]);
  });

  dom.btnVictoryLevels.addEventListener("click", () => {
    AudioEngine.click();
    dom.modalVictory.classList.add("hidden");
    renderLevelSelectCards();
    showScreen("levels");
  });

  dom.btnVictoryMenu.addEventListener("click", () => {
    AudioEngine.click();
    returnToMainMenu();
  });

  if (dom.btnConfirmAccept) {
    dom.btnConfirmAccept.addEventListener("click", () => {
      AudioEngine.click();
      const cb = state.confirmAction;
      state.confirmAction = null;
      state.confirmCancelAction = null;
      closeModal(dom.modalConfirm, false);
      if (typeof cb === "function") cb();
    });
  }

  if (dom.btnConfirmCancel) {
    dom.btnConfirmCancel.addEventListener("click", () => {
      AudioEngine.click();
      const onCancel = state.confirmCancelAction;
      state.confirmAction = null;
      state.confirmCancelAction = null;
      closeModal(dom.modalConfirm);
      if (typeof onCancel === "function") onCancel();
    });
  }

  // Keyboard Controls
  window.addEventListener("keydown", handleKeyDown);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("blur", handleWindowBlur);
  window.addEventListener("pagehide", () => AudioEngine.dispose());
  window.addEventListener("beforeunload", () => AudioEngine.dispose());

  // Canvas Click / Touch / Hover for Prism Rotation
  dom.canvas.addEventListener("pointerdown", handleCanvasPointerDown);
  dom.canvas.addEventListener("pointermove", handleCanvasPointerMove);
  dom.canvas.addEventListener("pointerleave", () => {
    state.hoverNodeId = null;
  });
  dom.canvas.addEventListener("touchmove", (e) => {
    if (state.screen === "game") e.preventDefault();
  }, { passive: false });
  dom.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  // Mobile D-Pad (supports both snappy pointerdown and accessible/synthetic click without double-stepping)
  const bindDpad = (btn, dx, dy) => {
    let lastPointerMove = 0;
    const clearPressed = () => btn.classList.remove("pressed");
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.classList.add("pressed");
      lastPointerMove = performance.now();
      movePlayer(dx, dy);
    });
    btn.addEventListener("pointerup", clearPressed);
    btn.addEventListener("pointercancel", clearPressed);
    btn.addEventListener("pointerleave", clearPressed);
    btn.addEventListener("click", (e) => {
      if (performance.now() - lastPointerMove > 350) {
        e.preventDefault();
        movePlayer(dx, dy);
      }
    });
  };
  bindDpad(dom.dpadUp, 0, -1);
  bindDpad(dom.dpadDown, 0, 1);
  bindDpad(dom.dpadLeft, -1, 0);
  bindDpad(dom.dpadRight, 1, 0);

  if (dom.btnShortcutsClose) {
    dom.btnShortcutsClose.addEventListener("click", () => {
      AudioEngine.click();
      toggleShortcutsModal(false);
    });
  }

  if (dom.btnSaveExport) {
    dom.btnSaveExport.addEventListener("click", () => {
      AudioEngine.click();
      if (dom.saveTransferTextarea) {
        dom.saveTransferTextarea.value = exportProgressJson();
      }
      if (dom.saveTransferFeedback) {
        dom.saveTransferFeedback.className = "save-transfer-feedback ok";
        dom.saveTransferFeedback.textContent = "Exported current progress as JSON.";
      }
    });
  }

  if (dom.btnSaveCopy) {
    dom.btnSaveCopy.addEventListener("click", () => {
      AudioEngine.click();
      const text = dom.saveTransferTextarea ? dom.saveTransferTextarea.value : exportProgressJson();
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text).then(
          () => {
            if (dom.saveTransferFeedback) {
              dom.saveTransferFeedback.className = "save-transfer-feedback ok";
              dom.saveTransferFeedback.textContent = "Save JSON copied to clipboard.";
            }
          },
          () => {
            if (dom.saveTransferFeedback) {
              dom.saveTransferFeedback.className = "save-transfer-feedback";
              dom.saveTransferFeedback.textContent = "Select and copy JSON manually from box.";
            }
          }
        );
      } else if (dom.saveTransferFeedback) {
        dom.saveTransferFeedback.className = "save-transfer-feedback";
        dom.saveTransferFeedback.textContent = "Select and copy JSON manually from box.";
      }
    });
  }

  if (dom.btnSaveImport) {
    dom.btnSaveImport.addEventListener("click", () => {
      AudioEngine.click();
      handleSaveImportInput(dom.saveTransferTextarea ? dom.saveTransferTextarea.value : "");
    });
  }

  if (dom.btnSaveTransferClose) {
    dom.btnSaveTransferClose.addEventListener("click", () => {
      AudioEngine.click();
      closeModal(dom.modalSaveTransfer);
      openModal(dom.modalSettings);
    });
  }

  if (dom.btnTouchDir) {
    dom.btnTouchDir.addEventListener("click", () => {
      AudioEngine.click();
      toggleTouchRotateDir();
    });
  }
}

function isModalOpen(modalEl) {
  return Boolean(modalEl && !modalEl.classList.contains("hidden"));
}

function isAnyModalOpen() {
  return (
    isModalOpen(dom.modalSettings) ||
    isModalOpen(dom.modalPause) ||
    isModalOpen(dom.modalComplete) ||
    isModalOpen(dom.modalGameOver) ||
    isModalOpen(dom.modalVictory) ||
    isModalOpen(dom.modalConfirm) ||
    isModalOpen(dom.modalShortcuts) ||
    isModalOpen(dom.modalSaveTransfer)
  );
}

function isTextInputTarget(target) {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName ? target.tagName.toUpperCase() : "";
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (target.type || "text").toLowerCase();
    return !["button", "submit", "reset", "checkbox", "radio", "range"].includes(type);
  }
  return false;
}

function navigateBackFromMenuScreen() {
  if (state.screen === "levels") {
    AudioEngine.click();
    showScreen("title");
    return true;
  }
  if (state.screen === "instructions") {
    AudioEngine.click();
    showScreen(instructionsReturnScreen);
    if (instructionsReturnScreen === "game" && state.paused) {
      openModal(dom.modalPause);
    }
    return true;
  }
  return false;
}

function handleKeyDown(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (isTextInputTarget(e.target)) return;

  const key = (e.key || "").toLowerCase();

  if (key === "tab") {
    const activeModal = getActiveModal();
    if (activeModal) {
      trapModalTabFocus(e, activeModal);
    }
    return;
  }

  if (isModalOpen(dom.modalConfirm)) {
    if (key === "escape" && !e.repeat) {
      e.preventDefault();
      const onCancel = state.confirmCancelAction;
      state.confirmAction = null;
      state.confirmCancelAction = null;
      closeModal(dom.modalConfirm);
      if (typeof onCancel === "function") onCancel();
    }
    return;
  }

  if (isModalOpen(dom.modalSettings)) {
    if (key === "escape" && !e.repeat) {
      e.preventDefault();
      closeModal(dom.modalSettings);
      if (state.screen === "game" && state.paused && !state.ended) {
        renderPauseSummary();
        openModal(dom.modalPause);
      }
    }
    return;
  }

  if (isModalOpen(dom.modalSaveTransfer)) {
    if (key === "escape" && !e.repeat) {
      e.preventDefault();
      closeModal(dom.modalSaveTransfer);
      openModal(dom.modalSettings);
    }
    return;
  }

  if (isModalOpen(dom.modalShortcuts)) {
    if ((key === "escape" || key === "?") && !e.repeat) {
      e.preventDefault();
      toggleShortcutsModal(false);
    }
    return;
  }

  if (key === "?" && !e.repeat && !isAnyModalOpen()) {
    e.preventDefault();
    toggleShortcutsModal(true);
    return;
  }

  if (key === "m" && !e.repeat && !isAnyModalOpen()) {
    e.preventDefault();
    toggleSound();
    if (state.screen === "game") {
      showToast(state.progress.soundOn ? "Audio: ON" : "Audio: MUTED", "info", 1.4);
    }
    return;
  }

  if (state.screen !== "game") {
    if (key === "escape" && !e.repeat) {
      if (navigateBackFromMenuScreen()) {
        e.preventDefault();
      }
    }
    return;
  }

  if (key === "escape" || key === "p") {
    if (!state.ended && !e.repeat) {
      e.preventDefault();
      togglePause();
    }
    return;
  }

  if (key === "r") {
    const canRestart =
      !e.repeat &&
      !isModalOpen(dom.modalComplete) &&
      !isModalOpen(dom.modalVictory) &&
      (!state.ended || isModalOpen(dom.modalGameOver));
    if (canRestart) {
      e.preventDefault();
      hideAllGameplayModals();
      requestRestartWithConfirmation();
    }
    return;
  }

  if (state.paused || state.ended || isAnyModalOpen()) return;

  const digitMatch = /^Digit([1-4])$/.exec(e.code || "");
  const shiftedSymbols = { "!": 0, "@": 1, "#": 2, "$": 3 };
  if (digitMatch) {
    const idx = Number(digitMatch[1]) - 1;
    if (state.periscopes[idx]) {
      e.preventDefault();
      rotatePrism(state.periscopes[idx].id, e.shiftKey ? -1 : 1);
    }
    return;
  }
  if (key in shiftedSymbols) {
    const idx = shiftedSymbols[key];
    if (state.periscopes[idx]) {
      e.preventDefault();
      rotatePrism(state.periscopes[idx].id, -1);
    }
    return;
  }

  if (key === "arrowup" || key === "w") {
    e.preventDefault();
    movePlayer(0, -1);
  } else if (key === "arrowdown" || key === "s") {
    e.preventDefault();
    movePlayer(0, 1);
  } else if (key === "arrowleft" || key === "a") {
    e.preventDefault();
    movePlayer(-1, 0);
  } else if (key === "arrowright" || key === "d") {
    e.preventDefault();
    movePlayer(1, 0);
  } else if (key === "q" || key === "e") {
    const targetId = state.hoverNodeId || state.periscopes[0]?.id;
    if (targetId) {
      e.preventDefault();
      rotatePrism(targetId, key === "q" ? -1 : 1);
    }
  } else if (key === "f") {
    const targetId = state.hoverNodeId || state.periscopes[0]?.id;
    if (targetId) {
      e.preventDefault();
      rotatePrism(targetId, 2);
    }
  } else if ((key === "z" || key === "backspace") && !e.repeat) {
    e.preventDefault();
    undoLastAction();
  } else if (["1", "2", "3", "4"].includes(key)) {
    const idx = Number(key) - 1;
    if (state.periscopes[idx]) {
      e.preventDefault();
      rotatePrism(state.periscopes[idx].id, e.shiftKey ? -1 : 1);
    }
  }
}

function handleCanvasPointerDown(e) {
  if (state.screen !== "game" || state.paused || state.ended) return;

  const tile = pointerEventToTile(e);
  if (!tile) return;

  const node = state.periscopes.find((p) => p.x === tile.x && p.y === tile.y);
  if (node) {
    e.preventDefault();
    const delta = e.button === 2 ? -1 : e.button === 1 ? 2 : 1;
    rotatePrism(node.id, delta);
  }
}

function handleCanvasPointerMove(e) {
  if (state.screen !== "game") return;
  const tile = pointerEventToTile(e);
  if (!tile) {
    state.hoverNodeId = null;
    dom.canvas.style.cursor = "default";
    return;
  }
  const node = state.periscopes.find((p) => p.x === tile.x && p.y === tile.y);
  state.hoverNodeId = node ? node.id : null;
  dom.canvas.style.cursor = node ? "pointer" : "default";
}

function pointerEventToTile(e) {
  const rect = dom.canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const scaleX = dom.canvas.width / rect.width;
  const scaleY = dom.canvas.height / rect.height;
  const px = (e.clientX - rect.left) * scaleX;
  const py = (e.clientY - rect.top) * scaleY;

  const gx = Math.floor((px - state.boardOriginX) / state.tileSize);
  const gy = Math.floor((py - state.boardOriginY) / state.tileSize);

  if (gx < 0 || gx >= state.cols || gy < 0 || gy >= state.rows) return null;
  return { x: gx, y: gy };
}

// ----------------------------------------------------------------------------
// UI, LEVEL TRANSITION & NAVIGATION HELPERS
// ----------------------------------------------------------------------------
function showScreen(name) {
  if (!["title", "levels", "instructions", "game"].includes(name)) return false;
  if (state.screen !== name) {
    state.previousScreen = state.screen;
  }
  state.screen = name;
  if (dom.modalSettings) dom.modalSettings.classList.add("hidden");
  if (dom.modalConfirm) dom.modalConfirm.classList.add("hidden");
  if (dom.modalShortcuts) dom.modalShortcuts.classList.add("hidden");
  if (dom.screens) {
    Object.entries(dom.screens).forEach(([key, el]) => {
      if (!el) return;
      const active = key === name;
      el.classList.toggle("active", active);
      if (active) el.scrollTop = 0;
    });
  }
  if (dom.menuBgCanvas) {
    dom.menuBgCanvas.style.display = name === "game" ? "none" : "block";
  }
  if (name === "game") {
    resizeCanvas();
  } else if (name === "levels" && dom.btnLevelsBack && typeof dom.btnLevelsBack.focus === "function") {
    dom.btnLevelsBack.focus();
  } else if (name === "instructions" && dom.btnInstructionsBack && typeof dom.btnInstructionsBack.focus === "function") {
    dom.btnInstructionsBack.focus();
  } else if (name === "title" && dom.btnStartGame && typeof dom.btnStartGame.focus === "function") {
    dom.btnStartGame.focus();
  }
  return true;
}

function setLoadingState(active, subtitle = "") {
  state.isLoadingLevel = Boolean(active);
  if (dom.appShell && typeof dom.appShell.setAttribute === "function") {
    dom.appShell.setAttribute("aria-busy", String(state.isLoadingLevel));
  }
  if (dom.transitionSub && subtitle) {
    dom.transitionSub.textContent = subtitle;
  }
}

function clearLevelTransition() {
  if (state.transitionTimeout) {
    clearTimeout(state.transitionTimeout);
    state.transitionTimeout = null;
  }
  if (state.transitionHideTimeout) {
    clearTimeout(state.transitionHideTimeout);
    state.transitionHideTimeout = null;
  }
  state.transitionToken += 1;
  setLoadingState(false);
  if (dom.levelTransition) {
    dom.levelTransition.classList.remove("active");
    dom.levelTransition.classList.add("hidden");
  }
}

function playLevelTransition(levelDef) {
  if (!dom.levelTransition || !levelDef) return;
  clearLevelTransition();
  const token = state.transitionToken;
  setLoadingState(true);

  dom.transitionTitle.textContent = `LEVEL ${levelDef.id}: ${levelDef.name}`;
  dom.transitionSub.textContent =
    levelDef.id === 1
      ? "INITIALIZING PRIMARY TWO-NODE PERISCOPE ARRAY..."
      : levelDef.id === 2
        ? "COMPENSATING FOR MAGNETIC ORE INTERFERENCE..."
        : "ENTERING COBALT CORE // MULTI-REFLECTION MATRIX ACTIVE...";

  dom.transitionBarFill.style.width = "0%";
  dom.levelTransition.classList.remove("hidden");
  void dom.levelTransition.offsetWidth;
  dom.levelTransition.classList.add("active");

  requestAnimationFrame(() => {
    if (state.transitionToken !== token) return;
    dom.transitionBarFill.style.width = "100%";
  });

  state.transitionTimeout = setTimeout(() => {
    state.transitionTimeout = null;
    if (state.transitionToken !== token) return;
    dom.levelTransition.classList.remove("active");
    state.transitionHideTimeout = setTimeout(() => {
      state.transitionHideTimeout = null;
      if (state.transitionToken !== token) return;
      dom.levelTransition.classList.add("hidden");
      setLoadingState(false);
    }, 260);
  }, 520);
}

function getModalFocusableElements(modalEl) {
  if (!modalEl || typeof modalEl.querySelectorAll !== "function") return [];
  const selector = [
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "a[href]",
    '[tabindex]:not([tabindex="-1"])'
  ].join(",");
  return Array.from(modalEl.querySelectorAll(selector)).filter((el) => {
    return el.offsetParent !== null || el === document.activeElement;
  });
}

function getActiveModal() {
  const modals = [
    dom.modalSettings,
    dom.modalPause,
    dom.modalComplete,
    dom.modalGameOver,
    dom.modalVictory,
    dom.modalConfirm,
    dom.modalShortcuts,
    dom.modalSaveTransfer
  ];
  return modals.find((m) => isModalOpen(m)) || null;
}

function handleSaveImportInput(rawText) {
  const result = importProgressJson(rawText);
  if (dom.saveTransferFeedback) {
    dom.saveTransferFeedback.className = `save-transfer-feedback ${result.ok ? "ok" : "err"}`;
    dom.saveTransferFeedback.textContent = result.ok
      ? "Save imported and verified!"
      : result.error || "Import failed.";
  }
  return result;
}

function getKeyboardShortcutList() {
  return [
    {
      group: "MOVEMENT & SAFETY",
      items: [
        { keys: "WASD / Arrow Keys", action: "Move operator 1 tile" },
        { keys: "Z / Backspace", action: "Undo last eligible move or prism turn" }
      ]
    },
    {
      group: "PRISM OPTICS",
      items: [
        { keys: "1 – 4 / E", action: "Rotate periscope CW (+90°)" },
        { keys: "Shift+1–4 / Q", action: "Rotate periscope CCW (-90°)" },
        { keys: "F / Mid-Click", action: "Flip selected periscope 180°" }
      ]
    },
    {
      group: "SYSTEM & ACCESSIBILITY",
      items: [
        { keys: "P / Escape", action: "Pause / resume mission" },
        { keys: "R", action: "Restart current sector" },
        { keys: "M", action: "Toggle audio mute" },
        { keys: "?", action: "Open / close keyboard shortcuts" }
      ]
    }
  ];
}

function renderShortcutsModal() {
  if (!dom.shortcutsList) return;
  const groups = getKeyboardShortcutList();
  dom.shortcutsList.innerHTML = groups
    .map(
      (g) => `
      <div class="shortcuts-group-card" role="listitem">
        <h3>${g.group}</h3>
        ${g.items
          .map(
            (item) =>
              `<div class="controls-ref-row"><span>${item.action}</span><span class="mono">${item.keys}</span></div>`
          )
          .join("")}
      </div>`
    )
    .join("");
}

function toggleShortcutsModal(forceOpen = null) {
  const open = forceOpen !== null ? Boolean(forceOpen) : !isModalOpen(dom.modalShortcuts);
  if (open) {
    state.shortcutsOpenedFromPause = state.screen === "game" && state.paused && !state.ended;
    if (state.screen === "game" && !state.paused && !state.ended) {
      state.paused = true;
    }
    renderShortcutsModal();
    openModal(dom.modalShortcuts);
    announceStatus("Keyboard shortcuts dialog opened.");
  } else {
    closeModal(dom.modalShortcuts);
    if (state.screen === "game" && !state.ended) {
      if (state.shortcutsOpenedFromPause) {
        renderPauseSummary();
        openModal(dom.modalPause);
      } else {
        state.paused = false;
      }
    }
    state.shortcutsOpenedFromPause = false;
  }
  return open;
}

function openModal(modalEl) {
  if (!modalEl) return;
  if (typeof document !== "undefined" && document.activeElement && !modalEl.contains(document.activeElement)) {
    state.lastFocusedElement = document.activeElement;
  }
  modalEl.classList.remove("hidden");
  const focusables = getModalFocusableElements(modalEl);
  if (focusables.length > 0 && typeof focusables[0].focus === "function") {
    focusables[0].focus();
  }
}

function closeModal(modalEl, restoreFocus = true) {
  if (!modalEl) return;
  modalEl.classList.add("hidden");
  if (restoreFocus && !getActiveModal() && state.lastFocusedElement) {
    const target = state.lastFocusedElement;
    state.lastFocusedElement = null;
    if (target.isConnected && typeof target.focus === "function") {
      target.focus();
    }
  }
}

function trapModalTabFocus(e, modalEl) {
  const focusables = getModalFocusableElements(modalEl);
  if (focusables.length === 0) {
    e.preventDefault();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const current = typeof document !== "undefined" ? document.activeElement : null;

  if (e.shiftKey) {
    if (!current || current === first || !modalEl.contains(current)) {
      e.preventDefault();
      last.focus();
    }
  } else if (!current || current === last || !modalEl.contains(current)) {
    e.preventDefault();
    first.focus();
  }
}

function hideAllGameplayModals() {
  if (!dom.modalPause) return;
  dom.modalPause.classList.add("hidden");
  dom.modalComplete.classList.add("hidden");
  dom.modalGameOver.classList.add("hidden");
  dom.modalVictory.classList.add("hidden");
  if (dom.modalConfirm) dom.modalConfirm.classList.add("hidden");
  if (dom.modalShortcuts) dom.modalShortcuts.classList.add("hidden");
  state.confirmAction = null;
  state.confirmCancelAction = null;
  state.lastFocusedElement = null;
}

function startLevelFromMenu(index) {
  hideAllGameplayModals();
  showScreen("game");
  loadLevel(index);
  playLevelTransition(LEVELS[index]);
}

function returnToMainMenu() {
  clearLevelTransition();
  state.paused = false;
  state.ended = false;
  hideAllGameplayModals();
  renderLevelSelectCards();
  updateTitleProgressNote();
  showScreen("title");
}

function autoPauseForBackground() {
  if (state.screen === "game" && !state.paused && !state.ended) {
    togglePause(true);
    showToast("Mission auto-paused while window inactive.", "warn", 2.0);
  }
}

function handleVisibilityChange() {
  if (typeof document === "undefined") return;
  if (document.hidden) {
    autoPauseForBackground();
  } else {
    lastFrameTime = performance.now();
  }
}

function handleWindowBlur() {
  autoPauseForBackground();
}

function getPauseSummaryData() {
  return {
    sector: state.level ? `${state.level.code}: ${state.level.name}` : "NONE",
    moves: `${state.remainingMoves} / ${state.maxMoves}`,
    time: formatElapsedTime(state.elapsedTime),
    audio: state.progress.soundOn ? `${Math.round(clampVolume(state.progress.volume) * 100)}%` : "MUTED"
  };
}

function renderPauseSummary() {
  if (!dom.pauseMissionSummary || !state.level) return;
  const info = getPauseSummaryData();
  dom.pauseMissionSummary.innerHTML = `
    <div class="stat-cell"><span class="k">SECTOR</span><span class="v">${info.sector}</span></div>
    <div class="stat-cell"><span class="k">BUDGET LEFT</span><span class="v">${info.moves}</span></div>
    <div class="stat-cell"><span class="k">MISSION TIME</span><span class="v">${info.time}</span></div>
    <div class="stat-cell"><span class="k">AUDIO</span><span class="v">${info.audio}</span></div>
  `;
}

function togglePause(forceState) {
  if (state.ended) return;
  state.paused = typeof forceState === "boolean" ? forceState : !state.paused;
  if (!state.paused && typeof performance !== "undefined") {
    lastFrameTime = performance.now();
  }
  if (dom.modalPause) {
    if (state.paused) {
      renderPauseSummary();
      openModal(dom.modalPause);
    } else {
      closeModal(dom.modalPause);
    }
  }
}

function toggleSound() {
  state.progress.soundOn = !state.progress.soundOn;
  saveProgress();
  syncSoundUI();
  syncSettingsUI();
  if (state.progress.soundOn) {
    AudioEngine.click();
  } else {
    AudioEngine.stopAll();
  }
}

function syncSoundUI() {
  const on = state.progress.soundOn;
  if (dom.btnTitleSound) {
    dom.btnTitleSound.textContent = on ? "SOUND: ON" : "SOUND: OFF";
    dom.btnTitleSound.setAttribute("aria-pressed", String(on));
  }
  if (dom.btnHudSound) {
    dom.btnHudSound.textContent = on ? "SFX: ON" : "SFX: OFF";
    dom.btnHudSound.setAttribute("aria-pressed", String(on));
  }
}

function syncSettingsUI() {
  if (dom.btnSettingSound) {
    dom.btnSettingSound.textContent = state.progress.soundOn ? "ON" : "OFF";
    dom.btnSettingSound.setAttribute("aria-pressed", String(Boolean(state.progress.soundOn)));
  }
  if (dom.inputSettingVolume) {
    const pct = Math.round(clampVolume(state.progress.volume) * 100);
    dom.inputSettingVolume.value = String(pct);
    dom.inputSettingVolume.setAttribute("aria-valuenow", String(pct));
    dom.inputSettingVolume.setAttribute("aria-valuetext", `${pct} percent`);
    if (dom.labelSettingVolume) {
      dom.labelSettingVolume.textContent = `${pct}%`;
    }
  }
  if (dom.btnSettingShake) {
    dom.btnSettingShake.textContent = state.progress.shakeOn ? "ON" : "OFF";
    dom.btnSettingShake.setAttribute("aria-pressed", String(Boolean(state.progress.shakeOn)));
  }
  if (dom.btnSettingParticles) {
    const particlesEnabled = state.progress.particlesOn !== false;
    dom.btnSettingParticles.textContent = particlesEnabled ? "ON" : "OFF";
    dom.btnSettingParticles.setAttribute("aria-pressed", String(particlesEnabled));
  }
  if (dom.btnSettingAnimationIntensity) {
    const level = getAnimationIntensity().toUpperCase();
    dom.btnSettingAnimationIntensity.textContent = level;
    dom.btnSettingAnimationIntensity.setAttribute("aria-label", `Animation intensity: ${level}`);
  }
  if (dom.btnSettingReducedMotion) {
    dom.btnSettingReducedMotion.textContent = state.progress.reducedMotion ? "ON" : "OFF";
    dom.btnSettingReducedMotion.setAttribute("aria-pressed", String(Boolean(state.progress.reducedMotion)));
  }
  if (dom.btnSettingHighContrast) {
    dom.btnSettingHighContrast.textContent = state.progress.highContrast ? "ON" : "OFF";
    dom.btnSettingHighContrast.setAttribute("aria-pressed", String(Boolean(state.progress.highContrast)));
  }
  if (dom.btnSettingControls) {
    dom.btnSettingControls.textContent = state.progress.touchMode.toUpperCase();
    dom.btnSettingControls.setAttribute("aria-label", `On-screen controls mode: ${state.progress.touchMode.toUpperCase()}`);
  }
}

function syncTouchControlsVisibility() {
  if (!dom.touchControls) return;
  dom.touchControls.classList.remove("auto-visible", "force-visible");
  if (state.progress.touchMode === "on") {
    dom.touchControls.classList.add("force-visible");
  } else if (state.progress.touchMode === "auto") {
    dom.touchControls.classList.add("auto-visible");
  }
}

function getPrimaryStartLabel() {
  const doneCount = Object.keys(state.progress.completed || {}).length;
  if (doneCount >= LEVELS.length) {
    return `CONTINUE SECTOR ${state.progress.unlockedLevel} (ALL CLEARED)`;
  }
  if (state.progress.unlockedLevel > 1) {
    return `CONTINUE MISSION • LEVEL ${state.progress.unlockedLevel}`;
  }
  return "START MISSION";
}

function formatProgressSummary() {
  const doneCount = Object.keys(state.progress.completed).length;
  return `Progress saved locally • ${doneCount}/${LEVELS.length} Sectors Completed • Highest Unlocked: Level ${state.progress.unlockedLevel}`;
}

function formatStarRating(stars) {
  const clamped = Math.max(0, Math.min(3, Math.round(Number(stars) || 0)));
  return "★".repeat(clamped) + "☆".repeat(3 - clamped);
}

function calculateEfficiencyStars({ remainingMoves, maxMoves, refundsEarned, elapsedTime }) {
  const safeMax = Math.max(1, Number(maxMoves) || 1);
  const rem = Math.max(0, Number(remainingMoves) || 0);
  const refunds = Math.max(0, Number(refundsEarned) || 0);
  const time = Math.max(0, Number(elapsedTime) || 0);

  const threeStarThreshold = Math.max(4, Math.ceil(safeMax * 0.35));
  if (rem >= threeStarThreshold && (refunds >= 1 || time <= 45)) {
    return 3;
  }
  const twoStarThreshold = Math.max(2, Math.floor(safeMax * 0.2));
  if (rem >= twoStarThreshold || (refunds >= 1 && rem >= 1)) {
    return 2;
  }
  return 1;
}

function formatElapsedTime(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const totalSec = Math.floor(safe);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateTitleProgressNote() {
  if (dom.btnStartGame) {
    dom.btnStartGame.innerHTML = `<span class="btn-icon">▶</span> ${getPrimaryStartLabel()}`;
  }
  if (!dom.titleProgressNote) return;
  dom.titleProgressNote.textContent = formatProgressSummary();
}

function computeAggregateStats() {
  const completedEntries = Object.values(state.progress.completed || {});
  const completedCount = Object.keys(state.progress.completed || {}).length;
  const totalLevels = LEVELS.length;
  const completionPercent = Math.round((completedCount / Math.max(1, totalLevels)) * 100);
  const totalStars = completedEntries.reduce((sum, item) => sum + (item.bestStars || 0), 0);
  const maxStars = totalLevels * 3;
  const validTimes = completedEntries
    .map((item) => item.bestTime)
    .filter((t) => typeof t === "number" && Number.isFinite(t) && t > 0);
  const fastestTime = validTimes.length > 0 ? Math.min(...validTimes) : null;
  const stats = state.progress.stats || {};

  return {
    completedCount,
    totalLevels,
    completionPercent,
    totalStars,
    maxStars,
    fastestTime,
    totalAttempts: stats.totalAttempts || 0,
    totalMoves: stats.totalMoves || 0,
    totalRefunds: stats.totalRefunds || 0
  };
}

function renderAggregateStatsPanel() {
  if (!dom.levelStatsPanel) return;
  const s = computeAggregateStats();
  const bestTimeLabel = s.fastestTime !== null ? formatElapsedTime(s.fastestTime) : "--:--";
  dom.levelStatsPanel.innerHTML = `
    <div class="telemetry-stat"><span class="k">SECTORS CLEARED</span><span class="v">${s.completedCount} / ${s.totalLevels}</span></div>
    <div class="telemetry-stat"><span class="k">OVERALL PROGRESS</span><span class="v">${s.completionPercent}%</span></div>
    <div class="telemetry-stat"><span class="k">TOTAL STARS</span><span class="v stars-display">${s.totalStars} / ${s.maxStars} ★</span></div>
    <div class="telemetry-stat"><span class="k">FASTEST SECTOR</span><span class="v">${bestTimeLabel}</span></div>
    <div class="telemetry-stat"><span class="k">TOTAL ATTEMPTS</span><span class="v">${s.totalAttempts}</span></div>
    <div class="telemetry-stat"><span class="k">TOTAL MOVES</span><span class="v">${s.totalMoves}</span></div>
  `;
}

function buildLevelCardModel(lvl) {
  const unlocked = lvl.id <= state.progress.unlockedLevel;
  const record = state.progress.completed[lvl.id] || null;
  const bestTimeStr = record && typeof record.bestTime === "number"
    ? ` • Best: ${formatElapsedTime(record.bestTime)}`
    : "";
  const bestStarsStr = record && record.bestStars
    ? ` <span class="stars-display" aria-label="${record.bestStars} of 3 stars">${formatStarRating(record.bestStars)}</span>`
    : "";
  const statusLine = record
    ? `CLEARED • Best Left: ${record.bestMovesLeft} moves${bestTimeStr}${bestStarsStr}`
    : unlocked
      ? "READY • Unlocked for deployment"
      : `LOCKED • Complete Level ${lvl.id - 1} to unlock`;
  const reflectorCount = lvl.map.join("").match(/[/\\]/g)?.length || 0;
  const gridLabel = `${lvl.map[0]?.length || 0}×${lvl.map.length}`;

  return {
    unlocked,
    completed: Boolean(record),
    record,
    statusLine,
    reflectorCount,
    gridLabel,
    ctaLabel: unlocked ? (record ? `REPLAY LEVEL ${lvl.id}` : `DEPLOY LEVEL ${lvl.id}`) : "LOCKED"
  };
}

function renderLevelSelectCards() {
  if (!dom.levelCardsGrid) return;
  renderAggregateStatsPanel();
  dom.levelCardsGrid.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const model = buildLevelCardModel(lvl);

    const card = document.createElement("article");
    card.className = `level-card ${model.unlocked ? "unlocked" : "locked"} ${model.completed ? "completed" : ""}`.trim();

    card.innerHTML = `
      <div>
        <div class="level-card-top">
          <span class="level-num">SECTOR ${String(lvl.id).padStart(2, "0")}</span>
          <span class="diff-badge ${lvl.diffClass}">${lvl.difficulty}</span>
        </div>
        <h3>${lvl.name}</h3>
        <p>${lvl.description}</p>
        <div class="level-schematic">
          <span>GRID: ${model.gridLabel}</span>
          <span>OPTICS: ${lvl.periscopes.length}</span>
          <span>MIRRORS: ${model.reflectorCount}</span>
        </div>
      </div>
      <div>
        <div class="level-meta">
          <span>Budget: <strong>${lvl.moveBudget} moves</strong></span>
          <span>Sentries: <strong>${lvl.sentries.length}</strong></span>
          <span>Tremors: <strong>${lvl.tremorConfig.enabled ? `${lvl.tremorConfig.interval}s` : "None"}</strong></span>
          <span>Surges: <strong>${lvl.disruptionConfig.enabled ? `${lvl.disruptionConfig.interval}s` : "None"}</strong></span>
        </div>
        <div class="level-card-footer" style="margin-top:10px;">
          <div class="level-status-line ${model.completed ? "done" : ""}">${model.statusLine}</div>
          <button class="btn ${model.unlocked ? "btn-primary btn-glow" : "btn-ghost"}" type="button" ${model.unlocked ? "" : "disabled"
      }>${model.ctaLabel}</button>
        </div>
      </div>
    `;

    const deployBtn = card.querySelector("button");
    if (model.unlocked) {
      deployBtn.addEventListener("click", () => {
        AudioEngine.click();
        startLevelFromMenu(idx);
      });
    }

    dom.levelCardsGrid.appendChild(card);
  });
}

function announceStatus(message, politeness = "polite") {
  const clean = typeof message === "string" ? message.trim() : "";
  if (!clean) return "";
  const level = politeness === "assertive" ? "assertive" : "polite";
  state.lastSrAnnouncement = { message: clean, politeness: level };
  if (dom.srAnnouncer) {
    dom.srAnnouncer.setAttribute("aria-live", level);
    dom.srAnnouncer.textContent = clean;
  }
  return clean;
}

function triggerVisualCue(kind, opts = {}) {
  const cue = {
    kind: String(kind || "info"),
    label: String(opts.label || kind || ""),
    time: state.time,
    x: typeof opts.x === "number" ? opts.x : null,
    y: typeof opts.y === "number" ? opts.y : null
  };
  state.lastVisualCue = cue;

  if (opts.floatText && cue.x !== null && cue.y !== null) {
    state.floatingTexts.push({
      x: cue.x,
      y: cue.y - 0.1,
      text: opts.floatText,
      color: opts.color || "#38bdf8",
      life: opts.life || 0.85,
      maxLife: opts.life || 0.85
    });
  }
  return cue;
}

function getToastPriority(variant) {
  if (variant === "danger") return 2;
  if (variant === "warn") return 1;
  return 0;
}

function showToast(msg, variant = "info", duration = 2.4, priority = null) {
  const nextPriority = priority !== null ? priority : getToastPriority(variant);
  if (state.toastTimer > 0.35 && nextPriority < (state.toastPriority || 0)) {
    return false;
  }

  state.toastPriority = nextPriority;
  state.toastTimer = duration;
  state.lastNotification = { msg, variant, priority: nextPriority };
  announceStatus(msg, variant === "danger" ? "assertive" : "polite");

  if (!dom.canvasToast) return true;
  dom.canvasToast.textContent = msg;
  dom.canvasToast.className = "canvas-toast";
  if (variant === "warn") dom.canvasToast.classList.add("warn");
  if (variant === "danger") dom.canvasToast.classList.add("danger");
  return true;
}

// ----------------------------------------------------------------------------
// 2. LEVEL LOADING
// ----------------------------------------------------------------------------
function loadLevel(levelIndex) {
  const def = LEVELS[levelIndex];
  if (!def) return;

  state.currentLevelIndex = levelIndex;
  state.level = def;
  state.paused = false;
  state.ended = false;
  hideAllGameplayModals();

  state.rows = def.map.length;
  state.cols = def.map[0].length;
  state.grid = def.map.map((row) => row.split(""));

  state.startPos = { x: 1, y: 1 };
  state.exitPos = { x: 1, y: 1 };
  state.receptorPos = null;
  state.receptorAligned = !def.requiresReceptor;
  state.receptorPowered = !def.requiresReceptor;
  state.receptorActivationAnim = 0;

  // Locate special tiles and build decorative under-floor conduits
  state.conduitPaths = [];
  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) {
      const ch = state.grid[y][x];
      if (ch === TILE_START) state.startPos = { x, y };
      else if (ch === TILE_EXIT) state.exitPos = { x, y };
      else if (ch === TILE_RECEPTOR) state.receptorPos = { x, y };
      else if (ch === TILE_FLOOR && (x + y) % 5 === 0) {
        state.conduitPaths.push({ x, y, horizontal: (x * 3 + y) % 2 === 0 });
      }
    }
  }

  // Initialize Player
  state.player = {
    x: state.startPos.x,
    y: state.startPos.y,
    renderX: state.startPos.x,
    renderY: state.startPos.y,
    facing: 1,
    visualFacing: 0,
    stepGlow: 0,
    moveBob: 0,
    idleTime: 0
  };

  // Initialize Periscopes
  state.periscopes = def.periscopes.map((p) => ({
    id: p.id,
    x: p.x,
    y: p.y,
    dir: p.dir,
    visualAngle: p.dir * (Math.PI / 2),
    rotTrail: 0,
    rotAnimProgress: 0,
    emitter: Boolean(p.emitter),
    linked: Boolean(p.emitter),
    blockedImmediately: false,
    linkFlash: 0,
    unlinkFlash: 0,
    pulse: 0
  }));

  // Initialize Sentries
  state.sentries = def.sentries.map((s) => {
    const wp0 = s.waypoints[0];
    const wp1 = s.waypoints[1] || wp0;
    const initAngle = Math.atan2(wp1[1] - wp0[1], wp1[0] - wp0[0]);
    return {
      id: s.id,
      waypoints: s.waypoints.map(([wx, wy]) => ({ x: wx, y: wy })),
      speed: s.speed,
      waypointIndex: 0,
      forward: true,
      x: wp0[0],
      y: wp0[1],
      prevX: wp0[0],
      prevY: wp0[1],
      angle: initAngle,
      visualAngle: initAngle,
      scanPulse: Math.random() * Math.PI * 2,
      detectFlash: 0,
      detectNotified: false,
      alertState: "patrol",
      recoveryTimer: 0,
      trail: []
    };
  });

  // Reset Budgets & Tracking
  if (!state.progress.stats) {
    state.progress.stats = { totalAttempts: 0, totalMoves: 0, totalRefunds: 0 };
  }
  state.progress.stats.totalAttempts += 1;
  saveProgress();

  state.maxMoves = def.moveBudget;
  state.remainingMoves = def.moveBudget;
  state.movesTaken = 0;
  state.refundsEarned = 0;
  state.prismRotations = 0;
  state.elapsedTime = 0;

  state.consumedMatchTiles = new Set();
  state.illuminatedTiles = new Set();
  state.tileTransitions = new Map();
  state.beamSegments = [];
  state.beamReflections = [];
  state.beamIntersections = [];
  state.hasComputedInitialBeams = false;

  // Reset Hazard & Tremor & Disruption State
  state.hazardGraceTimer = 0;
  state.hazardGraceActive = false;

  state.tremorTimer = def.tremorConfig.enabled ? def.tremorConfig.interval : 0;
  state.tremorWarning = false;
  state.tremorFlashTimer = 0;
  state.tremorCount = 0;
  state.tremorWaves = [];
  state.lastShiftedIds = [];
  state.shakeIntensity = 0;

  state.disruptionTimer = def.disruptionConfig.enabled ? def.disruptionConfig.interval : 0;
  state.disruptionWarning = false;
  state.laserDisrupted = false;
  state.disruptionRemaining = 0;

  state.fxParticles = [];
  state.floatingTexts = [];
  state.stepTrails = [];
  state.blockedBump = null;
  state.bumpToastCooldown = 0;
  state.damageFlash = 0;
  state.checkpoint = null;
  state.checkpointShieldTimer = 0;
  state.undoStack = [];
  state.hoverNodeId = null;
  state.toastTimer = 0;
  state.toastPriority = 0;
  state.lastNotification = null;
  if (dom.canvasToast) {
    dom.canvasToast.classList.add("hidden");
  }

  // Tutorial banner
  if (dom.tutorialBanner && dom.tutorialText) {
    if (def.tutorialText) {
      dom.tutorialText.textContent = def.tutorialText;
      dom.tutorialBanner.classList.remove("hidden");
    } else {
      dom.tutorialBanner.classList.add("hidden");
    }
  }

  initAmbientParticles();
  buildHudPrismChips();
  buildTouchPrismButtons();
  calculatePeriscopeBeams();
  seedTileTransitions();
  validatePuzzleState(true);
  resizeCanvas();
  updateHUD();
}

function initAmbientParticles() {
  state.ambientParticles = [];
  const count = isCompactMobileDevice() ? 28 : 56;
  for (let i = 0; i < count; i++) {
    state.ambientParticles.push({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.016,
      vy: -0.008 - Math.random() * 0.019,
      radius: 0.9 + Math.random() * 2.2,
      alpha: 0.16 + Math.random() * 0.45,
      color: Math.random() < 0.72 ? "56, 189, 248" : "203, 213, 225"
    });
  }
}

function toggleTouchRotateDir() {
  state.touchRotateDir = state.touchRotateDir === -1 ? 1 : -1;
  if (dom.btnShortcutsClose) {
    dom.btnShortcutsClose.addEventListener("click", () => {
      AudioEngine.click();
      toggleShortcutsModal(false);
    });
  }

  if (dom.btnSaveExport) {
    dom.btnSaveExport.addEventListener("click", () => {
      AudioEngine.click();
      if (dom.saveTransferTextarea) {
        dom.saveTransferTextarea.value = exportProgressJson();
      }
      if (dom.saveTransferFeedback) {
        dom.saveTransferFeedback.className = "save-transfer-feedback ok";
        dom.saveTransferFeedback.textContent = "Exported current progress as JSON.";
      }
    });
  }

  if (dom.btnSaveCopy) {
    dom.btnSaveCopy.addEventListener("click", () => {
      AudioEngine.click();
      const text = dom.saveTransferTextarea ? dom.saveTransferTextarea.value : exportProgressJson();
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text).then(
          () => {
            if (dom.saveTransferFeedback) {
              dom.saveTransferFeedback.className = "save-transfer-feedback ok";
              dom.saveTransferFeedback.textContent = "Save JSON copied to clipboard.";
            }
          },
          () => {
            if (dom.saveTransferFeedback) {
              dom.saveTransferFeedback.className = "save-transfer-feedback";
              dom.saveTransferFeedback.textContent = "Select and copy JSON manually from box.";
            }
          }
        );
      } else if (dom.saveTransferFeedback) {
        dom.saveTransferFeedback.className = "save-transfer-feedback";
        dom.saveTransferFeedback.textContent = "Select and copy JSON manually from box.";
      }
    });
  }

  if (dom.btnSaveImport) {
    dom.btnSaveImport.addEventListener("click", () => {
      AudioEngine.click();
      handleSaveImportInput(dom.saveTransferTextarea ? dom.saveTransferTextarea.value : "");
    });
  }

  if (dom.btnSaveTransferClose) {
    dom.btnSaveTransferClose.addEventListener("click", () => {
      AudioEngine.click();
      closeModal(dom.modalSaveTransfer);
      openModal(dom.modalSettings);
    });
  }

  if (dom.btnTouchDir) {
    const isCcw = state.touchRotateDir === -1;
    dom.btnTouchDir.textContent = isCcw ? "DIR: CCW ↺" : "DIR: CW ↻";
    dom.btnTouchDir.setAttribute("aria-pressed", String(isCcw));
  }
  return state.touchRotateDir;
}

function bindPrismControlButton(btn, nodeId, useTouchDir = false) {
  btn.addEventListener("click", () => {
    if (!state.paused && !state.ended) {
      rotatePrism(nodeId, useTouchDir ? state.touchRotateDir : 1);
    }
  });
  btn.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (!state.paused && !state.ended) {
      rotatePrism(nodeId, -1);
    }
  });
  btn.addEventListener("pointerenter", () => {
    state.hoverNodeId = nodeId;
  });
  btn.addEventListener("pointerleave", () => {
    if (state.hoverNodeId === nodeId) state.hoverNodeId = null;
  });
}

function buildHudPrismChips() {
  if (!dom.hudPrismDirs) return;
  dom.hudPrismDirs.innerHTML = "";
  state.periscopes.forEach((node) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "prism-chip";
    chip.dataset.nodeId = node.id;
    chip.title = `Rotate ${node.id} (Click CW / Right-click CCW)`;
    chip.textContent = `${node.id}:${DIR_VECTORS[node.dir].arrow}`;
    chip.setAttribute("aria-label", `Rotate ${node.id}, currently pointing ${DIR_VECTORS[node.dir].name}`);
    bindPrismControlButton(chip, node.id);
    dom.hudPrismDirs.appendChild(chip);
  });
}

function buildTouchPrismButtons() {
  if (!dom.prismTouchButtons) return;
  dom.prismTouchButtons.innerHTML = "";
  state.periscopes.forEach((node) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "prism-touch-btn";
    btn.dataset.nodeId = node.id;
    btn.title = `Rotate ${node.id} (Tap to rotate / Right-click CCW)`;
    btn.textContent = `${node.id} ${DIR_VECTORS[node.dir].arrow}`;
    btn.setAttribute("aria-label", `Rotate ${node.id}, currently pointing ${DIR_VECTORS[node.dir].name}`);
    bindPrismControlButton(btn, node.id, true);
    dom.prismTouchButtons.appendChild(btn);
  });
}

// ----------------------------------------------------------------------------
// 3. PLAYER MOVEMENT
// ----------------------------------------------------------------------------
function movePlayer(dx, dy) {
  if (state.screen !== "game" || state.paused || state.ended) return;

  const targetX = state.player.x + dx;
  const targetY = state.player.y + dy;

  if (dx === 0 && dy === -1) state.player.facing = 0;
  else if (dx === 1 && dy === 0) state.player.facing = 1;
  else if (dx === 0 && dy === 1) state.player.facing = 2;
  else if (dx === -1 && dy === 0) state.player.facing = 3;

  if (!isTileWalkable(targetX, targetY)) {
    AudioEngine.wallBump();
    triggerVisualCue("wallBump", { label: "Blocked", x: targetX + 0.5, y: targetY + 0.5 });
    state.blockedBump = { x: targetX, y: targetY, dx, dy, timer: 0.28, duration: 0.28 };
    if (!isReducedMotionActive()) {
      state.player.renderX = state.player.x + dx * 0.14;
      state.player.renderY = state.player.y + dy * 0.14;
    }
    spawnBurst(targetX + 0.5, targetY + 0.5, "#94a3b8", 7, 1.8);
    if (state.bumpToastCooldown <= 0) {
      const blockedTile = state.grid[targetY]?.[targetX];
      const msg =
        blockedTile === TILE_CRYSTAL
          ? "Path blocked by Cobalt Crystal cluster."
          : blockedTile === TILE_MIRROR_FWD || blockedTile === TILE_MIRROR_BACK
            ? "Cannot step onto Crystal Reflector mount."
            : blockedTile === TILE_RECEPTOR
              ? "Exit Receptor [R] pedestal — aim laser onto it."
              : state.periscopes.some((p) => p.x === targetX && p.y === targetY)
                ? "Periscope pedestal occupies that tile."
                : "Path blocked by mine bulkhead.";
      showToast(msg, "warn", 1.4);
      state.bumpToastCooldown = 2.2;
    }
    return false;
  }

  const tile = state.grid[targetY][targetX];

  if (tile === TILE_EXIT && state.level.requiresReceptor && !state.receptorPowered) {
    AudioEngine.lockedExit();
    triggerVisualCue("lockedExit", {
      label: "Exit Locked",
      x: targetX + 0.5,
      y: targetY + 0.5,
      floatText: "LOCKED",
      color: "#ffb020"
    });
    showToast(getLockedExitMessage(), "warn", 2.4);
    spawnBurst(targetX + 0.5, targetY + 0.5, "#ffb020", 12, 2.4);
    return;
  }

  pushUndoSnapshot("move");

  const prevX = state.player.x;
  const prevY = state.player.y;
  state.player.x = targetX;
  state.player.y = targetY;
  state.player.stepGlow = 1;
  state.player.moveBob = 1;
  state.player.idleTime = 0;
  state.stepTrails.push({ x: prevX, y: prevY, life: 0.55, maxLife: 0.55 });
  if (state.stepTrails.length > 4) state.stepTrails.shift();
  if (!isReducedMotionActive()) {
    spawnBurst(targetX + 0.5, targetY + 0.5, "#38bdf8", 5, 1.3);
  }
  state.movesTaken += 1;
  if (!state.progress.stats) {
    state.progress.stats = { totalAttempts: 0, totalMoves: 0, totalRefunds: 0 };
  }
  state.progress.stats.totalMoves += 1;

  const key = `${targetX},${targetY}`;
  const isIlluminated = state.illuminatedTiles.has(key) && !state.laserDisrupted;

  if (tile === TILE_HAZARD && !isIlluminated) {
    AudioEngine.lose("hazard");
    spawnBurst(targetX + 0.5, targetY + 0.5, "#ff3b5c", 30, 4.4);
    triggerGameOver(
      "Entered an unstabilized Volatile Hazard Corridor! Rotate periscopes so a cobalt laser stabilizes the corridor first."
    );
    return;
  }

  if (tile !== TILE_HAZARD || isIlluminated) {
    state.hazardGraceActive = false;
    state.hazardGraceTimer = 0;
  }

  const survivedBudget = manageMoveBudget(targetX, targetY, tile, isIlluminated);
  updateHUD();

  if (!survivedBudget) return;

  if (tile === TILE_EXIT && (!state.level.requiresReceptor || state.receptorPowered)) {
    completeLevel();
  }
}

function validatePuzzleState(repair = false) {
  const issues = [];
  if (!state.level || !Array.isArray(state.grid) || state.grid.length !== state.rows) {
    issues.push("Grid rows mismatch");
    return { valid: false, issues };
  }
  if (state.rows === 0 || state.cols === 0 || state.grid.some((r) => !Array.isArray(r) || r.length !== state.cols)) {
    issues.push("Non-rectangular grid");
    return { valid: false, issues };
  }

  if (!isTileWalkable(state.player.x, state.player.y)) {
    issues.push(`Player at non-walkable position (${state.player.x}, ${state.player.y})`);
    if (repair && isTileWalkable(state.startPos.x, state.startPos.y)) {
      state.player.x = state.startPos.x;
      state.player.y = state.startPos.y;
      state.player.renderX = state.startPos.x;
      state.player.renderY = state.startPos.y;
    }
  }

  const seenCoords = new Set();
  let needsBeamRecalc = false;
  state.periscopes.forEach((p) => {
    if (p.x < 0 || p.x >= state.cols || p.y < 0 || p.y >= state.rows) {
      issues.push(`Periscope ${p.id} out of bounds`);
    }
    const coordKey = `${p.x},${p.y}`;
    if (seenCoords.has(coordKey)) {
      issues.push(`Duplicate periscope at (${coordKey})`);
    }
    seenCoords.add(coordKey);
    if (![0, 1, 2, 3].includes(p.dir)) {
      issues.push(`Periscope ${p.id} invalid direction ${p.dir}`);
      if (repair) {
        p.dir = normalizeDirection(Math.round(Number(p.dir) || 0)) ?? 0;
        p.visualAngle = p.dir * (Math.PI / 2);
        needsBeamRecalc = true;
      }
    }
  });

  if (state.remainingMoves < 0 || !Number.isFinite(state.remainingMoves)) {
    issues.push(`Invalid remainingMoves: ${state.remainingMoves}`);
    if (repair) state.remainingMoves = 0;
  }
  if (state.elapsedTime < 0 || !Number.isFinite(state.elapsedTime)) {
    issues.push(`Invalid elapsedTime: ${state.elapsedTime}`);
    if (repair) state.elapsedTime = 0;
  }
  if (state.level.requiresReceptor && state.laserDisrupted && state.receptorPowered) {
    issues.push("Receptor cannot be powered while laser is disrupted");
    if (repair) {
      state.receptorPowered = false;
      needsBeamRecalc = true;
    }
  }

  if (repair && needsBeamRecalc) {
    calculatePeriscopeBeams();
  }

  return { valid: issues.length === 0, issues };
}

function getReceptorGuidance() {
  if (!state.level || !state.level.requiresReceptor) {
    return { status: "not_required", reason: "Receptor not required in this sector.", unlinkedNodes: [] };
  }
  if (state.laserDisrupted && state.receptorAligned) {
    return {
      status: "disrupted",
      reason: "Core Surge disrupting Receptor [R] — wait for stabilization.",
      unlinkedNodes: []
    };
  }
  if (state.receptorPowered) {
    return { status: "powered", reason: "Receptor [R] energized — Exit unlocked.", unlinkedNodes: [] };
  }
  const emitter = state.periscopes.find((p) => p.emitter);
  const unlinked = state.periscopes.filter((p) => !p.linked);
  const unlinkedIds = unlinked.map((n) => n.id);
  if (emitter && emitter.blockedImmediately) {
    return {
      status: "emitter_blocked",
      reason: `Emitter ${emitter.id} is blocked by an obstacle — rotate ${emitter.id}.`,
      unlinkedNodes: unlinkedIds
    };
  }
  if (unlinked.length > 0) {
    return {
      status: "relay_broken",
      reason: `Relay chain incomplete — link ${unlinkedIds.join(" → ")} to reach Receptor [R].`,
      unlinkedNodes: unlinkedIds
    };
  }
  const lastNode = state.periscopes[state.periscopes.length - 1];
  return {
    status: "final_aim",
    reason: `All relays linked — aim ${lastNode ? lastNode.id : "final prism"} onto Receptor [R].`,
    unlinkedNodes: []
  };
}

function getLockedExitMessage() {
  if (state.laserDisrupted) {
    return state.receptorAligned
      ? "EXIT LOCKED! Core Surge disrupting Receptor [R] — wait for stabilization."
      : "EXIT LOCKED! Core Surge active — align beam onto Receptor [R] once restored.";
  }
  return `EXIT LOCKED! Align beam onto Receptor [R] — ${getReceptorGuidance().reason}`;
}

function isTileWalkable(x, y) {
  if (x < 0 || x >= state.cols || y < 0 || y >= state.rows) return false;
  const tile = state.grid[y][x];
  if (
    tile === TILE_WALL ||
    tile === TILE_CRYSTAL ||
    tile === TILE_MIRROR_FWD ||
    tile === TILE_MIRROR_BACK ||
    tile === TILE_RECEPTOR ||
    tile === TILE_PERISCOPE
  ) {
    return false;
  }
  if (state.periscopes.some((p) => p.x === x && p.y === y)) return false;
  return true;
}

// ----------------------------------------------------------------------------
// 4. MOVE BUDGET MANAGEMENT
// ----------------------------------------------------------------------------
function saveCheckpoint(reason = "Safe Pad") {
  if (!state.level || state.ended) return false;
  const tile = state.grid[state.player.y]?.[state.player.x];
  const lit = state.illuminatedTiles.has(`${state.player.x},${state.player.y}`) && !state.laserDisrupted;
  if (tile === TILE_HAZARD && !lit) return false;

  state.checkpoint = {
    levelId: state.level.id,
    reason,
    playerX: state.player.x,
    playerY: state.player.y,
    facing: state.player.facing,
    periscopeDirs: state.periscopes.map((p) => ({ id: p.id, dir: p.dir })),
    remainingMoves: Math.max(1, state.remainingMoves),
    movesTaken: state.movesTaken,
    refundsEarned: state.refundsEarned,
    prismRotations: state.prismRotations,
    elapsedTime: state.elapsedTime,
    consumedMatchTiles: Array.from(state.consumedMatchTiles),
    sentries: state.sentries.map((s) => ({
      id: s.id,
      x: s.x,
      y: s.y,
      waypointIndex: s.waypointIndex,
      forward: s.forward
    }))
  };
  return true;
}

function pushUndoSnapshot(kind = "action") {
  if (!state.level || state.ended) return false;
  state.undoStack.push({
    kind,
    levelId: state.level.id,
    playerX: state.player.x,
    playerY: state.player.y,
    facing: state.player.facing,
    periscopeDirs: state.periscopes.map((p) => ({ id: p.id, dir: p.dir })),
    remainingMoves: state.remainingMoves,
    movesTaken: state.movesTaken,
    refundsEarned: state.refundsEarned,
    prismRotations: state.prismRotations,
    consumedMatchTiles: Array.from(state.consumedMatchTiles),
    tremorCount: state.tremorCount
  });
  if (state.undoStack.length > 30) state.undoStack.shift();
  return true;
}

function validateUndoSnapshot(snap) {
  if (!snap || typeof snap !== "object" || !state.level) return false;
  if (snap.levelId !== state.level.id) return false;
  if (!isTileWalkable(snap.playerX, snap.playerY)) return false;
  if (!Number.isInteger(snap.remainingMoves) || snap.remainingMoves < 0) return false;
  if (!Number.isInteger(snap.movesTaken) || snap.movesTaken < 0) return false;
  if (snap.tremorCount !== state.tremorCount) return false;
  if (!Array.isArray(snap.periscopeDirs) || snap.periscopeDirs.length !== state.periscopes.length) {
    return false;
  }
  for (const saved of snap.periscopeDirs) {
    if (![0, 1, 2, 3].includes(saved.dir)) return false;
    if (!state.periscopes.some((p) => p.id === saved.id)) return false;
  }
  return true;
}

function undoLastAction() {
  if (state.screen !== "game" || state.paused || state.ended) return false;
  if (!state.level || state.undoStack.length === 0) return false;

  while (state.undoStack.length > 0) {
    const snap = state.undoStack.pop();
    if (!validateUndoSnapshot(snap)) {
      continue;
    }

    state.player.x = snap.playerX;
    state.player.y = snap.playerY;
    state.player.facing = snap.facing;
    state.player.stepGlow = 0.6;
    state.player.idleTime = 0;

    snap.periscopeDirs.forEach((saved) => {
      const node = state.periscopes.find((p) => p.id === saved.id);
      if (node) node.dir = saved.dir;
    });

    state.remainingMoves = snap.remainingMoves;
    state.movesTaken = snap.movesTaken;
    state.refundsEarned = snap.refundsEarned;
    state.prismRotations = snap.prismRotations;
    state.consumedMatchTiles = new Set(snap.consumedMatchTiles);
    state.hazardGraceActive = false;
    state.hazardGraceTimer = 0;

    calculatePeriscopeBeams();
    validatePuzzleState(true);
    updateHUD();
    showToast("Undid last action.", "info", 1.3);
    return true;
  }

  updateHUD();
  showToast("No valid undo history available.", "warn", 1.4);
  return false;
}

function recoverFromCheckpoint() {
  const cp = state.checkpoint;
  if (!cp || !state.level || cp.levelId !== state.level.id) return false;
  if (!isTileWalkable(cp.playerX, cp.playerY)) return false;

  state.ended = false;
  state.paused = false;
  state.player.x = cp.playerX;
  state.player.y = cp.playerY;
  state.player.renderX = cp.playerX;
  state.player.renderY = cp.playerY;
  state.player.facing = cp.facing;
  state.player.visualFacing = cp.facing * (Math.PI / 2) - Math.PI / 2;
  state.player.stepGlow = 1;
  state.player.moveBob = 0;

  cp.periscopeDirs.forEach((saved) => {
    const node = state.periscopes.find((p) => p.id === saved.id);
    if (node && [0, 1, 2, 3].includes(saved.dir)) {
      node.dir = saved.dir;
      node.visualAngle = saved.dir * (Math.PI / 2);
    }
  });

  if (Array.isArray(cp.sentries)) {
    cp.sentries.forEach((saved) => {
      const s = state.sentries.find((item) => item.id === saved.id);
      if (s) {
        s.x = saved.x;
        s.y = saved.y;
        s.waypointIndex = saved.waypointIndex;
        s.forward = saved.forward;
        s.trail = [];
      }
    });
  }

  state.remainingMoves = Math.max(1, cp.remainingMoves);
  state.movesTaken = cp.movesTaken;
  state.refundsEarned = cp.refundsEarned;
  state.prismRotations = cp.prismRotations;
  state.elapsedTime = cp.elapsedTime;
  state.consumedMatchTiles = new Set(cp.consumedMatchTiles);
  state.hazardGraceActive = false;
  state.hazardGraceTimer = 0;
  state.damageFlash = 0;
  state.laserDisrupted = false;
  state.disruptionRemaining = 0;
  state.checkpointShieldTimer = 1.2;

  hideAllGameplayModals();
  calculatePeriscopeBeams();
  seedTileTransitions();
  validatePuzzleState(true);
  updateHUD();
  showToast(`Checkpoint restored (${cp.reason})!`, "info", 2.0);
  return true;
}

function manageMoveBudget(x, y, tile, isIlluminated) {
  const key = `${x},${y}`;
  state.remainingMoves -= 1;

  if (tile === TILE_MATCH && isIlluminated && !state.consumedMatchTiles.has(key)) {
    state.consumedMatchTiles.add(key);
    state.remainingMoves += 1;
    state.refundsEarned += 1;
    if (!state.progress.stats) {
      state.progress.stats = { totalAttempts: 0, totalMoves: 0, totalRefunds: 0 };
    }
    state.progress.stats.totalRefunds += 1;

    AudioEngine.exactMatchRefund();
    spawnBurst(x + 0.5, y + 0.5, "#00d8ff", 20, 3.4);
    state.floatingTexts.push({
      x: x + 0.5,
      y: y + 0.25,
      text: "EXACT MATCH +1",
      color: "#00f0ff",
      life: 1.05,
      maxLife: 1.05
    });
    if (dom.hudMoves) {
      dom.hudMoves.classList.remove("hud-refund-flash");
      void dom.hudMoves.offsetWidth;
      dom.hudMoves.classList.add("hud-refund-flash");
    }
    showToast("EXACT MATCH! Step cost refunded (+1 Move) • Checkpoint saved.", "info", 1.8);
    saveCheckpoint("Exact-Match Pad");
  } else {
    AudioEngine.step();
  }

  const atUnlockedExit =
    tile === TILE_EXIT && (!state.level.requiresReceptor || state.receptorPowered);

  if (state.remainingMoves <= 0 && !atUnlockedExit) {
    state.remainingMoves = 0;
    updateHUD();
    AudioEngine.lose("moves");
    triggerGameOver(
      "Move budget exhausted! Use beam-lit Exact-Match (◇) pads to refund steps along the route."
    );
    return false;
  }

  return true;
}

// ----------------------------------------------------------------------------
// 5. PRISM ROTATION
// ----------------------------------------------------------------------------
function normalizeDirection(dir) {
  const num = Number(dir);
  if (!Number.isInteger(num)) return null;
  return ((num % 4) + 4) % 4;
}

function applyPrismOrientation(node, nextDir, trailSign = 1) {
  pushUndoSnapshot("rotate");
  const prevReceptor = state.receptorPowered;
  const prevLinkedCount = state.periscopes.filter((p) => p.linked).length;

  node.dir = nextDir;
  node.pulse = 1.0;
  node.rotTrail = trailSign;
  node.rotAnimProgress = 1.0;
  state.prismRotations += 1;
  state.lastShiftedIds = state.lastShiftedIds.filter((id) => id !== node.id);

  AudioEngine.rotatePrism(trailSign, nextDir);
  triggerVisualCue("rotatePrism", { label: `${node.id} ${DIR_VECTORS[node.dir].name}`, x: node.x + 0.5, y: node.y + 0.5 });
  spawnBurst(node.x + 0.5, node.y + 0.5, "#38bdf8", 14, 2.6);

  calculatePeriscopeBeams();
  updateHUD();

  const newLinkedCount = state.periscopes.filter((p) => p.linked).length;
  if (!prevReceptor && state.receptorPowered) {
    AudioEngine.receptorActivate();
    triggerVisualCue("linkBeam", {
      label: "Exit Receptor Energized",
      x: node.x + 0.5,
      y: node.y + 0.5,
      floatText: "RECEPTOR ON!",
      color: "#10e8a4"
    });
    saveCheckpoint("Exit Receptor Energized");
    showToast("EXIT RECEPTOR [R] ENERGIZED — EXIT UNLOCKED!", "info", 2.5);
  } else if (newLinkedCount > prevLinkedCount) {
    AudioEngine.linkBeam(newLinkedCount);
    triggerVisualCue("linkBeam", {
      label: "Relay Linked",
      x: node.x + 0.5,
      y: node.y + 0.5,
      floatText: !state.progress.soundOn ? "LINKED" : "",
      color: "#00d8ff"
    });
  }
}

function setPrismDirection(nodeId, targetDir) {
  if (state.screen !== "game" || state.paused || state.ended) return false;
  const normalized = normalizeDirection(targetDir);
  if (normalized === null) return false;

  const node = state.periscopes.find((p) => p.id === nodeId);
  if (!node || node.dir === normalized) return false;

  const diff = ((normalized - node.dir + 4) % 4);
  const trailSign = diff === 3 ? -1 : 1;
  applyPrismOrientation(node, normalized, trailSign);
  return true;
}

function rotatePrism(nodeId, delta = 1) {
  if (state.screen !== "game" || state.paused || state.ended) return false;

  const node = state.periscopes.find((p) => p.id === nodeId);
  if (!node) return false;

  const step = Number.isInteger(delta) ? delta : delta >= 0 ? 1 : -1;
  if (step % 4 === 0) return false;
  const nextDir = normalizeDirection(node.dir + step);
  if (nextDir === null) return false;

  const trailSign = step < 0 ? -1.0 : 1.0;
  applyPrismOrientation(node, nextDir, trailSign);
  return true;
}

// ----------------------------------------------------------------------------
// 6. PERISCOPE BEAM CALCULATIONS
// ----------------------------------------------------------------------------
function calculatePeriscopeBeams() {
  const prevLinkedMap = new Map(state.periscopes.map((n) => [n.id, Boolean(n.linked)]));
  const prevReceptorPowered = Boolean(state.receptorPowered);
  state.beamSegments = [];
  state.beamReflections = [];
  state.beamIntersections = [];
  state.illuminatedTiles = new Set();

  state.periscopes.forEach((node) => {
    node.linked = node.emitter;
  });

  state.receptorAligned = !state.level.requiresReceptor;
  state.receptorPowered = !state.level.requiresReceptor;

  const queue = [];
  const emittedNodes = new Set();

  state.periscopes.forEach((node) => {
    if (node.emitter) {
      queue.push(node);
      emittedNodes.add(node.id);
    }
  });

  let guard = 0;
  while (queue.length > 0 && guard < 16) {
    guard++;
    const sourceNode = queue.shift();
    traceBeamFromNode(sourceNode, queue, emittedNodes);
  }

  state.beamIntersections = findBeamIntersections(state.beamSegments);

  if (state.hasComputedInitialBeams) {
    state.periscopes.forEach((node) => {
      if (node.emitter) return;
      const wasLinked = prevLinkedMap.get(node.id) || false;
      if (!wasLinked && node.linked) {
        node.linkFlash = 1.0;
        node.unlinkFlash = 0;
        spawnBurst(node.x + 0.5, node.y + 0.5, "#10e8a4", 12, 2.4);
        state.floatingTexts.push({
          x: node.x + 0.5,
          y: node.y + 0.15,
          text: `${node.id} LINKED`,
          color: "#67f7ff",
          life: 0.9,
          maxLife: 0.9
        });
      } else if (wasLinked && !node.linked) {
        node.unlinkFlash = 1.0;
        node.linkFlash = 0;
        state.floatingTexts.push({
          x: node.x + 0.5,
          y: node.y + 0.15,
          text: `${node.id} UNLINKED`,
          color: "#ffb020",
          life: 0.9,
          maxLife: 0.9
        });
      }
    });
  }
  state.hasComputedInitialBeams = true;

  if (state.level.requiresReceptor && !prevReceptorPowered && state.receptorPowered) {
    state.receptorActivationAnim = 1.0;
    if (state.receptorPos && !isReducedMotionActive()) {
      spawnBurst(state.receptorPos.x + 0.5, state.receptorPos.y + 0.5, "#10e8a4", 18, 3.0);
      spawnBurst(state.exitPos.x + 0.5, state.exitPos.y + 0.5, "#10e8a4", 14, 2.6);
    }
  }

  const playerKey = `${state.player.x},${state.player.y}`;
  const playerTile = state.grid[state.player.y]?.[state.player.x];
  const playerTileSafe = state.illuminatedTiles.has(playerKey) && !state.laserDisrupted;

  if (playerTile === TILE_HAZARD && !playerTileSafe) {
    if (!state.hazardGraceActive) {
      state.hazardGraceActive = true;
      state.hazardGraceTimer = HAZARD_GRACE_DURATION;
      AudioEngine.hazardWarn(0.5);
      showToast("BEAM LOST! Re-align prism or step off corridor!", "danger", 2.4);
    } else if (state.tremorFlashTimer > 1.5) {
      state.hazardGraceTimer = Math.max(state.hazardGraceTimer, HAZARD_GRACE_DURATION - 0.2);
    }
  } else {
    state.hazardGraceActive = false;
    state.hazardGraceTimer = 0;
  }
}

function findBeamIntersections(segments) {
  if (!Array.isArray(segments) || segments.length < 2) return [];
  const horizontals = [];
  const verticals = [];
  const seen = new Set();
  const intersections = [];

  segments.forEach((seg) => {
    const dx = Math.abs(seg.x2 - seg.x1);
    const dy = Math.abs(seg.y2 - seg.y1);
    if (dy < 0.001 && dx >= 0.5) {
      horizontals.push({
        y: seg.y1,
        minX: Math.min(seg.x1, seg.x2),
        maxX: Math.max(seg.x1, seg.x2)
      });
    } else if (dx < 0.001 && dy >= 0.5) {
      verticals.push({
        x: seg.x1,
        minY: Math.min(seg.y1, seg.y2),
        maxY: Math.max(seg.y1, seg.y2)
      });
    }
  });

  horizontals.forEach((h) => {
    verticals.forEach((v) => {
      if (v.x > h.minX + 0.05 && v.x < h.maxX - 0.05 && h.y > v.minY + 0.05 && h.y < v.maxY - 0.05) {
        const key = `${v.x.toFixed(2)},${h.y.toFixed(2)}`;
        if (!seen.has(key)) {
          seen.add(key);
          intersections.push({ x: v.x, y: h.y });
        }
      }
    });
  });

  return intersections;
}

function traceRayFromGrid(startX, startY, dirIndex, callbacks = {}) {
  let cx = startX;
  let cy = startY;
  let { dx, dy } = DIR_VECTORS[dirIndex];

  let segStartX = cx + 0.5;
  let segStartY = cy + 0.5;
  const visitedRayStates = new Set();
  const segments = [];
  const reflections = [];

  for (let step = 0; step < 64; step++) {
    const stateKey = `${cx},${cy},${dx},${dy}`;
    if (visitedRayStates.has(stateKey)) break;
    visitedRayStates.add(stateKey);

    const nx = cx + dx;
    const ny = cy + dy;

    if (nx < 0 || nx >= state.cols || ny < 0 || ny >= state.rows) {
      segments.push({ x1: segStartX, y1: segStartY, x2: cx + 0.5, y2: cy + 0.5 });
      reflections.push({
        x: cx + 0.5,
        y: cy + 0.5,
        kind: "boundary",
        dx,
        dy,
        distance: step
      });
      break;
    }

    const tile = state.grid[ny][nx];

    if (tile === TILE_WALL || tile === TILE_CRYSTAL) {
      const hitX = cx + 0.5 + dx * 0.5;
      const hitY = cy + 0.5 + dy * 0.5;
      segments.push({ x1: segStartX, y1: segStartY, x2: hitX, y2: hitY });
      reflections.push({
        x: hitX,
        y: hitY,
        kind: tile === TILE_CRYSTAL ? "crystal" : "impact",
        dx,
        dy,
        blockerTile: tile,
        distance: step
      });
      break;
    }

    const hitNode = state.periscopes.find((p) => p.x === nx && p.y === ny);
    if (hitNode) {
      segments.push({ x1: segStartX, y1: segStartY, x2: nx + 0.5, y2: ny + 0.5 });
      reflections.push({ x: nx + 0.5, y: ny + 0.5, kind: "node" });
      if (callbacks.onHitNode) callbacks.onHitNode(hitNode);
      break;
    }

    if (tile === TILE_RECEPTOR) {
      segments.push({ x1: segStartX, y1: segStartY, x2: nx + 0.5, y2: ny + 0.5 });
      reflections.push({ x: nx + 0.5, y: ny + 0.5, kind: "receptor" });
      if (callbacks.onReceptor) callbacks.onReceptor();
      break;
    }

    if (tile === TILE_MIRROR_FWD || tile === TILE_MIRROR_BACK) {
      const centerX = nx + 0.5;
      const centerY = ny + 0.5;
      segments.push({ x1: segStartX, y1: segStartY, x2: centerX, y2: centerY });
      reflections.push({ x: centerX, y: centerY, kind: "mirror" });

      const nextDx = tile === TILE_MIRROR_FWD ? -dy : dy;
      const nextDy = tile === TILE_MIRROR_FWD ? -dx : dx;

      dx = nextDx;
      dy = nextDy;
      cx = nx;
      cy = ny;
      segStartX = centerX;
      segStartY = centerY;
      continue;
    }

    if (callbacks.onTileLit) callbacks.onTileLit(nx, ny);
    cx = nx;
    cy = ny;
  }

  return { segments, reflections };
}

function traceBeamFromNode(sourceNode, queue, emittedNodes) {
  let poweredReceptor = false;
  let linkedTarget = false;
  const { segments, reflections } = traceRayFromGrid(sourceNode.x, sourceNode.y, sourceNode.dir, {
    onHitNode(hitNode) {
      linkedTarget = true;
      if (!state.laserDisrupted) {
        hitNode.linked = true;
      }
      if (!emittedNodes.has(hitNode.id)) {
        emittedNodes.add(hitNode.id);
        queue.push(hitNode);
      }
    },
    onReceptor() {
      poweredReceptor = true;
      state.receptorAligned = true;
      if (!state.laserDisrupted) {
        state.receptorPowered = true;
      }
    },
    onTileLit(nx, ny) {
      if (!state.laserDisrupted) {
        state.illuminatedTiles.add(`${nx},${ny}`);
      }
    }
  });

  const powerLevel = poweredReceptor ? 3 : linkedTarget || !sourceNode.emitter ? 2 : 1;
  const firstRef = reflections[0];
  sourceNode.blockedImmediately = Boolean(
    firstRef && (firstRef.kind === "impact" || firstRef.kind === "crystal") && firstRef.distance === 0
  );
  segments.forEach((seg) => {
    seg.sourceId = sourceNode.id;
    seg.powered = !state.laserDisrupted && powerLevel >= 2;
    seg.powerLevel = state.laserDisrupted ? 0 : powerLevel;
  });

  state.beamSegments.push(...segments);
  state.beamReflections.push(...reflections);
}

function computePreviewBeamSegments(nodeId, delta = 1) {
  const node = state.periscopes.find((p) => p.id === nodeId);
  if (!node || !state.grid.length) return { nextDir: 0, segments: [], reflections: [] };
  const nextDir = (node.dir + (delta >= 0 ? 1 : 3)) % 4;
  const { segments, reflections } = traceRayFromGrid(node.x, node.y, nextDir);
  return { nextDir, segments, reflections };
}

// ----------------------------------------------------------------------------
// 7. ENEMY PATROL MOVEMENT
// ----------------------------------------------------------------------------
function hasTileLineOfSight(x1, y1, x2, y2) {
  const steps = Math.max(4, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 4));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const gx = Math.floor(x1 + (x2 - x1) * t + 0.5);
    const gy = Math.floor(y1 + (y2 - y1) * t + 0.5);
    const tile = state.grid[gy]?.[gx];
    if (tile === TILE_WALL || tile === TILE_CRYSTAL) return false;
  }
  return true;
}

function isPlayerInSentryVision(sentry, px = state.player.renderX, py = state.player.renderY) {
  const dx = px - sentry.x;
  const dy = py - sentry.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 2.35) return false;
  if (dist > 1.15) {
    const ux = dx / dist;
    const uy = dy / dist;
    const dot = ux * Math.cos(sentry.angle) + uy * Math.sin(sentry.angle);
    if (dot < 0.45) return false;
  }
  return hasTileLineOfSight(sentry.x, sentry.y, px, py);
}

function updateSentryAlertState(sentry, spotted, dt) {
  if (spotted) {
    sentry.alertState = "alert";
    sentry.recoveryTimer = 1.5;
    sentry.detectFlash = Math.max(sentry.detectFlash || 0, 0.85);
    if (!sentry.detectNotified) {
      sentry.detectNotified = true;
      AudioEngine.sentryAlert();
      spawnBurst(sentry.x + 0.5, sentry.y + 0.5, "#ffb020", 8, 2.0);
    }
    return;
  }

  sentry.detectNotified = false;
  if (sentry.alertState === "alert" || sentry.alertState === "recovery") {
    sentry.recoveryTimer = Math.max(0, (sentry.recoveryTimer || 0) - dt);
    sentry.alertState = sentry.recoveryTimer > 0 ? "recovery" : "patrol";
  } else {
    sentry.alertState = "patrol";
  }
}

function stepSentryAnimations(sentry, dt) {
  const reduced = isReducedMotionActive();
  const target = sentry.angle || 0;
  const current = typeof sentry.visualAngle === "number" ? sentry.visualAngle : target;
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  sentry.visualAngle = current + diff * (reduced ? 1 : Math.min(1, dt * 14));
}

function updateEnemyPatrols(dt) {
  const safeDt = Math.max(0, Number(dt) || 0);
  if (safeDt <= 0) return;

  state.sentries.forEach((sentry) => {
    sentry.prevX = sentry.x;
    sentry.prevY = sentry.y;
    sentry.scanPulse += safeDt * 4.8;
    if (sentry.detectFlash > 0) {
      sentry.detectFlash = Math.max(0, sentry.detectFlash - safeDt * 1.8);
    }
    const spotted = isPlayerInSentryVision(sentry);
    updateSentryAlertState(sentry, spotted, safeDt);
    if (sentry.waypoints.length < 2) return;

    // Record light trail history for robotic hover glow
    sentry.trail.push({ x: sentry.x, y: sentry.y, alpha: 0.65 });
    if (sentry.trail.length > 7) sentry.trail.shift();
    sentry.trail.forEach((t) => { t.alpha *= 0.84; });

    let remainingStep = sentry.speed * safeDt;
    let guard = 0;
    while (remainingStep > 0.00001 && guard < 8) {
      guard++;
      const targetIdx = sentry.forward ? sentry.waypointIndex + 1 : sentry.waypointIndex - 1;
      const target = sentry.waypoints[targetIdx];
      if (!target) break;

      const dx = target.x - sentry.x;
      const dy = target.y - sentry.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.0001) {
        sentry.angle = Math.atan2(dy, dx);
      }

      if (dist <= remainingStep) {
        sentry.x = target.x;
        sentry.y = target.y;
        sentry.waypointIndex = targetIdx;
        remainingStep -= dist;

        if (sentry.waypointIndex >= sentry.waypoints.length - 1) {
          sentry.forward = false;
        } else if (sentry.waypointIndex <= 0) {
          sentry.forward = true;
        }
      } else {
        sentry.x += (dx / dist) * remainingStep;
        sentry.y += (dy / dist) * remainingStep;
        remainingStep = 0;
      }
    }
    stepSentryAnimations(sentry, safeDt);
  });
}

// ----------------------------------------------------------------------------
// 8. COLLISION DETECTION
// ----------------------------------------------------------------------------
function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function checkSentryCollision(sentry, px = state.player.renderX, py = state.player.renderY) {
  if (!sentry) return false;
  const prevX = typeof sentry.prevX === "number" ? sentry.prevX : sentry.x;
  const prevY = typeof sentry.prevY === "number" ? sentry.prevY : sentry.y;
  const dist = pointToSegmentDistance(px, py, prevX, prevY, sentry.x, sentry.y);
  return dist < SENTRY_HIT_RADIUS;
}

function checkCollisions(dt) {
  if (state.checkpointShieldTimer > 0) {
    state.checkpointShieldTimer = Math.max(0, state.checkpointShieldTimer - dt);
  }
  if (state.checkpointShieldTimer <= 0) {
    for (const sentry of state.sentries) {
      if (checkSentryCollision(sentry, state.player.renderX, state.player.renderY)) {
        AudioEngine.lose("sentry");
        spawnBurst(state.player.renderX + 0.5, state.player.renderY + 0.5, "#ff3b5c", 30, 4.5);
        triggerGameOver("Intercepted by a patrolling Cobalt Mine Sentry!");
        return;
      }
    }
  }

  if (state.hazardGraceActive) {
    state.damageFlash = Math.max(state.damageFlash, 0.38);
    state.hazardGraceTimer -= dt;
    if (Math.random() < 0.4) {
      spawnBurst(state.player.x + 0.5, state.player.y + 0.5, "#ff5c7a", 1, 1.6);
    }
    if (state.hazardGraceTimer <= 0) {
      AudioEngine.lose("hazard");
      spawnBurst(state.player.x + 0.5, state.player.y + 0.5, "#ff3b5c", 28, 4.2);
      triggerGameOver(
        "Hazard Corridor destabilized under your feet! Re-align periscopes promptly after tremors."
      );
    }
  }
}

// ----------------------------------------------------------------------------
// 9. MAGNETIC ORE TREMORS & LASER DISRUPTIONS
// ----------------------------------------------------------------------------
function updateMagneticTremors(dt) {
  const cfg = state.level.tremorConfig;
  if (!cfg.enabled) return;

  if (state.tremorFlashTimer > 0) {
    state.tremorFlashTimer = Math.max(0, state.tremorFlashTimer - dt);
  }
  if (state.shakeIntensity > 0) {
    state.shakeIntensity = Math.max(0, state.shakeIntensity - dt * 16);
  }

  // Update expanding electromagnetic shockwave rings
  for (let i = state.tremorWaves.length - 1; i >= 0; i--) {
    const wave = state.tremorWaves[i];
    wave.radius += dt * 7.5;
    wave.alpha -= dt * 0.9;
    if (wave.alpha <= 0) state.tremorWaves.splice(i, 1);
  }

  state.tremorTimer -= dt;

  if (!state.tremorWarning && state.tremorTimer <= cfg.warningDuration) {
    state.tremorWarning = true;
    AudioEngine.tremorWarn();
    showToast("MAGNETIC ORE TREMOR IMMINENT!", "warn", 2.0);
  }

  // Rising magnetized purple-cobalt spores during warning
  if (state.tremorWarning && Math.random() < 0.35) {
    state.fxParticles.push({
      x: 1 + Math.random() * (state.cols - 2),
      y: 1 + Math.random() * (state.rows - 2),
      vx: (Math.random() - 0.5) * 0.6,
      vy: -1.4 - Math.random() * 1.2,
      color: "#c084fc",
      size: 2 + Math.random() * 2,
      life: 0.55,
      maxLife: 0.55
    });
  }

  if (state.tremorTimer <= 0) {
    triggerMagneticTremor();
    state.tremorTimer = cfg.interval;
    state.tremorWarning = false;
  }
}

function triggerMagneticTremor() {
  const cfg = state.level.tremorConfig;
  if (!cfg.enabled) return;

  state.tremorCount += 1;
  state.undoStack = [];
  state.tremorFlashTimer = 2.0;
  state.shakeIntensity = state.progress.shakeOn && !isReducedMotionActive() ? 8.5 : 0;

  const sorted = [...state.periscopes].sort((a, b) => Number(b.linked) - Number(a.linked));
  const candidates = sorted.slice(0, Math.min(cfg.shiftCount, sorted.length));
  state.lastShiftedIds = [];

  candidates.forEach((node, idx) => {
    const shiftDir = (state.tremorCount + idx) % 2 === 0 ? 1 : 3;
    node.dir = (node.dir + shiftDir) % 4;
    node.pulse = 1.3;
    node.rotTrail = shiftDir === 1 ? 1.0 : -1.0;
    state.lastShiftedIds.push(node.id);
    state.tremorWaves.push({ x: node.x + 0.5, y: node.y + 0.5, radius: 0.3, alpha: 0.95 });
    spawnBurst(node.x + 0.5, node.y + 0.5, "#c04dff", 20, 3.6);
    state.floatingTexts.push({
      x: node.x + 0.5,
      y: node.y + 0.12,
      text: `${node.id} SHIFTED`,
      color: "#e4a8ff",
      life: 1.0,
      maxLife: 1.0
    });
  });

  AudioEngine.tremorStrike();
  triggerVisualCue("tremorStrike", { label: "Magnetic Tremor" });
  calculatePeriscopeBeams();
  updateHUD();
  showToast(
    `MAGNETIC TREMOR! ${state.lastShiftedIds.join(" & ")} shifted — re-align prisms!`,
    "danger",
    2.8
  );
}

function updateLaserDisruptions(dt) {
  const cfg = state.level.disruptionConfig;
  if (!cfg.enabled) return;

  if (state.laserDisrupted) {
    state.disruptionWarning = false;
    state.disruptionRemaining -= dt;
    if (state.disruptionRemaining <= 0) {
      state.laserDisrupted = false;
      state.disruptionTimer = cfg.interval;
      calculatePeriscopeBeams();
      updateHUD();
      showToast("Laser optics stabilized. Beams restored!", "info", 1.8);
    }
    return;
  }

  state.disruptionTimer -= dt;
  const warnDur = cfg.warningDuration || Math.min(2.2, cfg.interval * 0.25);
  if (!state.disruptionWarning && state.disruptionTimer <= warnDur && state.disruptionTimer > 0) {
    state.disruptionWarning = true;
    AudioEngine.hazardWarn(0.8);
    showToast("CORE SURGE IMMINENT — STEP OFF VOLATILE BRIDGES!", "warn", 2.0);
  }

  if (state.disruptionTimer <= 0) {
    state.disruptionWarning = false;
    state.laserDisrupted = true;
    state.disruptionRemaining = cfg.duration;
    AudioEngine.disruption();
    triggerVisualCue("disruption", { label: "Core Surge" });
    calculatePeriscopeBeams();
    updateHUD();
    showToast(
      `CORE SURGE: Temporary laser disruption (${cfg.duration.toFixed(1)}s)!`,
      "warn",
      Math.max(1.8, cfg.duration - 0.1)
    );
  }
}

// ----------------------------------------------------------------------------
// 10. LEVEL COMPLETION & GAME OVER
// ----------------------------------------------------------------------------
function triggerVictorySequence(isFinal = false) {
  triggerVisualCue("victory", { label: isFinal ? "Campaign Victory" : "Sector Cleared" });
  if (!isReducedMotionActive()) {
    const ex = (state.exitPos?.x ?? 1) + 0.5;
    const ey = (state.exitPos?.y ?? 1) + 0.5;
    spawnBurst(ex, ey, "#10e8a4", isFinal ? 32 : 20, 3.8);
    spawnBurst(ex, ey, "#00d8ff", isFinal ? 24 : 14, 3.2);
    if (isFinal) {
      spawnBurst(state.cols * 0.5, state.rows * 0.5, "#e2e8f0", 26, 4.2);
    }
  }
  state.floatingTexts.push({
    x: (state.exitPos?.x ?? 1) + 0.5,
    y: (state.exitPos?.y ?? 1) + 0.1,
    text: isFinal ? "CORE MASTERED!" : "SECTOR CLEARED!",
    color: "#10e8a4",
    life: 1.3,
    maxLife: 1.3
  });
}

function completeLevel() {
  if (state.ended) return;
  state.ended = true;
  const isFinal = state.currentLevelIndex === LEVELS.length - 1;
  AudioEngine.win(isFinal);
  triggerVictorySequence(isFinal);

  const lvlId = state.level.id;
  const prev = state.progress.completed[lvlId];
  const bestLeft = prev ? Math.max(prev.bestMovesLeft, state.remainingMoves) : state.remainingMoves;
  const bestRefunds = prev ? Math.max(prev.bestRefunds, state.refundsEarned) : state.refundsEarned;
  const hasPrevTime = prev && typeof prev.bestTime === "number" && prev.bestTime > 0;
  const bestTime = hasPrevTime ? Math.min(prev.bestTime, state.elapsedTime) : state.elapsedTime;
  const isNewBestTime = !hasPrevTime || state.elapsedTime < prev.bestTime;

  const stars = calculateEfficiencyStars({
    remainingMoves: state.remainingMoves,
    maxMoves: state.maxMoves,
    refundsEarned: state.refundsEarned,
    elapsedTime: state.elapsedTime
  });
  const bestStars = prev && prev.bestStars ? Math.max(prev.bestStars, stars) : stars;

  state.progress.completed[lvlId] = {
    bestMovesLeft: bestLeft,
    bestRefunds: bestRefunds,
    bestTime,
    bestStars
  };

  if (lvlId >= state.progress.unlockedLevel && lvlId < LEVELS.length) {
    state.progress.unlockedLevel = lvlId + 1;
  }
  saveProgress();
  updateTitleProgressNote();

  const statsMarkup = `
    <div class="stat-cell"><span class="k">SECTOR</span><span class="v">${state.level.code}: ${state.level.name}</span></div>
    <div class="stat-cell"><span class="k">EFFICIENCY RATING</span><span class="v stars-display">${formatStarRating(stars)} (${stars}/3)</span></div>
    <div class="stat-cell"><span class="k">REMAINING BUDGET</span><span class="v">${state.remainingMoves} / ${state.maxMoves}</span></div>
    <div class="stat-cell"><span class="k">MISSION TIME</span><span class="v">${formatElapsedTime(state.elapsedTime)}${isNewBestTime ? " ★" : ""}</span></div>
    <div class="stat-cell"><span class="k">BEST TIME</span><span class="v">${formatElapsedTime(bestTime)}</span></div>
    <div class="stat-cell"><span class="k">EXACT-MATCH REFUNDS</span><span class="v">+${state.refundsEarned} STEPS</span></div>
  `;

  if (state.currentLevelIndex === LEVELS.length - 1) {
    openVictoryModal();
  } else if (dom.completeSubtitle && dom.completeStats && dom.modalComplete) {
    dom.completeSubtitle.textContent = `Level ${lvlId} (${state.level.name}) cleared! Level ${lvlId + 1
      } is now unlocked.`;
    dom.completeStats.innerHTML = statsMarkup;
    const card = dom.modalComplete.querySelector(".modal-card");
    if (card && !isReducedMotionActive()) {
      card.classList.remove("victory-celebrate");
      void card.offsetWidth;
      card.classList.add("victory-celebrate");
    }
    openModal(dom.modalComplete);
  }
}

function openVictoryModal() {
  if (!dom.victoryStats || !dom.modalVictory) return;
  const completedEntries = Object.values(state.progress.completed);
  const totalBestMoves = completedEntries.reduce(
    (sum, item) => sum + (item.bestMovesLeft || 0),
    0
  );
  const totalStars = completedEntries.reduce(
    (sum, item) => sum + (item.bestStars || 0),
    0
  );
  dom.victoryStats.innerHTML = `
    <div class="stat-cell"><span class="k">SECTORS CLEARED</span><span class="v">${LEVELS.length} / ${LEVELS.length}</span></div>
    <div class="stat-cell"><span class="k">TOTAL STARS</span><span class="v stars-display">${totalStars} / ${LEVELS.length * 3} ★</span></div>
    <div class="stat-cell"><span class="k">FINAL BUDGET LEFT</span><span class="v">${state.remainingMoves} / ${state.maxMoves}</span></div>
    <div class="stat-cell"><span class="k">COMBINED SURPLUS</span><span class="v">${totalBestMoves} MOVES</span></div>
  `;
  const vCard = dom.modalVictory.querySelector(".modal-card");
  if (vCard && !isReducedMotionActive()) {
    vCard.classList.remove("victory-celebrate");
    void vCard.offsetWidth;
    vCard.classList.add("victory-celebrate");
  }
  openModal(dom.modalVictory);
}

function triggerGameOverSequence() {
  state.damageFlash = 1.0;
  if (!isReducedMotionActive()) {
    if (state.progress.shakeOn) {
      state.shakeIntensity = Math.max(state.shakeIntensity, 7.0);
    }
    spawnBurst(state.player.x + 0.5, state.player.y + 0.5, "#ff3b5c", 18, 3.2);
  }
  state.floatingTexts.push({
    x: state.player.x + 0.5,
    y: state.player.y + 0.1,
    text: "SIGNAL LOST",
    color: "#ff5c7a",
    life: 1.2,
    maxLife: 1.2
  });
}

function triggerGameOver(reason) {
  if (state.ended) return;
  state.ended = true;
  triggerGameOverSequence();
  if (!dom.gameoverReason || !dom.gameoverStats || !dom.modalGameOver) return;
  dom.gameoverStats.innerHTML = `
    <div class="stat-cell"><span class="k">SECTOR</span><span class="v">${state.level.code}: ${state.level.name}</span></div>
    <div class="stat-cell"><span class="k">MOVES REMAINING</span><span class="v">${state.remainingMoves} / ${state.maxMoves}</span></div>
    <div class="stat-cell"><span class="k">REFUNDS CLAIMED</span><span class="v">+${state.refundsEarned}</span></div>
    <div class="stat-cell"><span class="k">POSITION</span><span class="v">(${state.player.x}, ${state.player.y})</span></div>
    <div class="stat-cell"><span class="k">TIME ELAPSED</span><span class="v">${formatElapsedTime(state.elapsedTime)}</span></div>
  `;
  if (dom.btnGameOverCheckpoint) {
    const hasCp = Boolean(state.checkpoint && state.level && state.checkpoint.levelId === state.level.id);
    dom.btnGameOverCheckpoint.classList.toggle("hidden", !hasCp);
  }
  const gCard = dom.modalGameOver.querySelector(".modal-card");
  if (gCard && !isReducedMotionActive()) {
    gCard.classList.remove("gameover-shake");
    void gCard.offsetWidth;
    gCard.classList.add("gameover-shake");
  }
  openModal(dom.modalGameOver);
}

function resetAllProgress() {
  state.progress.version = SAVE_SCHEMA_VERSION;
  state.progress.unlockedLevel = 1;
  state.progress.completed = {};
  state.progress.stats = { totalAttempts: 0, totalMoves: 0, totalRefunds: 0 };
  state.checkpoint = null;
  state.undoStack = [];
  saveProgress();
  renderLevelSelectCards();
  updateTitleProgressNote();
  if (state.screen === "game" && state.level && state.level.id > 1) {
    loadLevel(0);
  }
  announceStatus("All sector progression cleared; settings preserved.");
}

function shouldConfirmRestart() {
  if (!state.level || state.ended) return false;
  return state.movesTaken > 0 || state.prismRotations > 0;
}

function openConfirmDialog({ title, message, confirmLabel = "CONFIRM", onConfirm, onCancel = null }) {
  if (!dom.modalConfirm || !dom.confirmTitle || !dom.confirmMessage || !dom.btnConfirmAccept) {
    if (typeof onConfirm === "function") onConfirm();
    return false;
  }
  dom.confirmTitle.textContent = title || "CONFIRM ACTION";
  dom.confirmMessage.textContent = message || "Are you sure you want to proceed?";
  dom.btnConfirmAccept.textContent = confirmLabel;
  state.confirmAction = onConfirm || null;
  state.confirmCancelAction = onCancel || null;
  openModal(dom.modalConfirm);
  return true;
}

function requestRestartWithConfirmation() {
  if (!shouldConfirmRestart()) {
    restartLevel();
    return false;
  }
  return openConfirmDialog({
    title: "RESTART SECTOR?",
    message: "Your current moves, prism alignments, and checkpoint for this sector run will be reset.",
    confirmLabel: "RESTART",
    onConfirm: () => restartLevel()
  });
}

// ----------------------------------------------------------------------------
// 11. GAME RESTART
// ----------------------------------------------------------------------------
function restartLevel() {
  hideAllGameplayModals();
  loadLevel(state.currentLevelIndex);
  playLevelTransition(LEVELS[state.currentLevelIndex]);
}

// ----------------------------------------------------------------------------
// HUD UPDATES (WITH ANIMATED PROGRESS BARS)
// ----------------------------------------------------------------------------
function getTremorStatusInfo() {
  if (!state.level || !state.level.tremorConfig.enabled) {
    return { phase: "inactive", label: "INACTIVE" };
  }
  if (state.laserDisrupted) {
    return { phase: "disrupted", label: `DISRUPTED (${state.disruptionRemaining.toFixed(1)}s)` };
  }
  if (state.tremorFlashTimer > 0) {
    return { phase: "shifted", label: "TREMOR SHIFT!" };
  }
  if (state.tremorWarning) {
    return { phase: "warning", label: `WARNING (${state.tremorTimer.toFixed(1)}s)` };
  }
  if (state.disruptionWarning) {
    return { phase: "surge_warning", label: `SURGE IN ${state.disruptionTimer.toFixed(1)}s` };
  }
  const extra = state.level.disruptionConfig.enabled
    ? ` | SURGE ${Math.ceil(state.disruptionTimer)}s`
    : "";
  return { phase: "stable", label: `STABLE (${Math.ceil(state.tremorTimer)}s)${extra}` };
}

function updateHUD() {
  if (!state.level || !dom.hudLevelName) return;

  dom.hudLevelName.textContent = `${state.level.code}: ${state.level.name}`;
  if (dom.hudSectorBar) {
    dom.hudSectorBar.style.width = `${Math.round((state.level.id / LEVELS.length) * 100)}%`;
  }

  dom.hudPlayerPos.textContent = `(${state.player.x}, ${state.player.y})`;
  if (dom.hudTimer) {
    dom.hudTimer.textContent = formatElapsedTime(state.elapsedTime);
  }

  dom.hudMoves.textContent = `${state.remainingMoves} / ${state.maxMoves}`;
  dom.hudMoves.classList.remove("hud-moves-low", "hud-moves-critical");
  const movePct = Math.max(0, Math.min(100, (state.remainingMoves / state.maxMoves) * 100));
  if (dom.hudMovesBar) {
    dom.hudMovesBar.style.width = `${movePct}%`;
    dom.hudMovesBar.className = "hud-progress-fill cobalt";
  }

  if (state.remainingMoves <= 3) {
    dom.hudMoves.classList.add("hud-moves-critical");
    if (dom.hudMovesBar) dom.hudMovesBar.classList.add("critical");
  } else if (state.remainingMoves <= Math.ceil(state.maxMoves * 0.35)) {
    dom.hudMoves.classList.add("hud-moves-low");
    if (dom.hudMovesBar) dom.hudMovesBar.classList.add("low");
  }

  const linkedCount = state.periscopes.filter((p) => p.linked).length;
  dom.hudNodes.textContent = `${state.periscopes.length} NODES (${linkedCount} LINKED)`;
  dom.hudNodes.title = getReceptorGuidance().reason;
  if (dom.hudNodesBar) {
    const linkPct = (linkedCount / Math.max(1, state.periscopes.length)) * 100;
    dom.hudNodesBar.style.width = `${linkPct}%`;
  }

  if (dom.hudPrismDirs) {
    const chips = dom.hudPrismDirs.querySelectorAll(".prism-chip");
    chips.forEach((chip) => {
      const p = state.periscopes.find((node) => node.id === chip.dataset.nodeId);
      if (p) {
        const shifted = state.lastShiftedIds.includes(p.id);
        const dirInfo = DIR_VECTORS[p.dir];
        chip.className = `prism-chip ${p.linked ? "linked" : ""} ${shifted ? "shifted" : ""}`.trim();
        chip.textContent = `${p.id}:${dirInfo.arrow}`;
        chip.setAttribute(
          "aria-label",
          `Rotate ${p.id}, pointing ${dirInfo.name}${p.linked ? ", linked" : ""}${shifted ? ", tremor shifted" : ""}`
        );
      }
    });
  }

  const touchBtns = dom.prismTouchButtons.querySelectorAll(".prism-touch-btn");
  touchBtns.forEach((btn) => {
    const node = state.periscopes.find((p) => p.id === btn.dataset.nodeId);
    if (node) {
      const dirInfo = DIR_VECTORS[node.dir];
      btn.textContent = `${node.id} ${dirInfo.arrow}`;
      btn.classList.toggle("linked", node.linked);
      btn.setAttribute(
        "aria-label",
        `Rotate ${node.id}, pointing ${dirInfo.name}${node.linked ? ", linked" : ""}`
      );
    }
  });

  if (dom.btnHudUndo) {
    dom.btnHudUndo.disabled = state.paused || state.ended || state.undoStack.length === 0;
  }

  const tremorInfo = getTremorStatusInfo();
  dom.hudTremor.className = "hud-value";
  if (dom.hudTremorBox) {
    dom.hudTremorBox.classList.remove("hud-tremor-warn", "hud-tremor-active");
  }

  if (tremorInfo.phase === "inactive") {
    dom.hudTremor.textContent = tremorInfo.label;
    dom.hudTremor.classList.add("status-ok");
    if (dom.hudTremorBar) dom.hudTremorBar.style.width = "0%";
  } else {
    const interval = state.level.tremorConfig.interval;
    const chargePct = Math.max(0, Math.min(100, ((interval - state.tremorTimer) / interval) * 100));
    if (dom.hudTremorBar) dom.hudTremorBar.style.width = `${chargePct}%`;
    dom.hudTremor.textContent = tremorInfo.label;

    if (tremorInfo.phase === "disrupted") {
      dom.hudTremor.classList.add("status-danger");
    } else if (tremorInfo.phase === "shifted") {
      dom.hudTremor.classList.add("status-tremor");
      if (dom.hudTremorBox) dom.hudTremorBox.classList.add("hud-tremor-active");
    } else if (tremorInfo.phase === "warning" || tremorInfo.phase === "surge_warning") {
      dom.hudTremor.classList.add("status-warn");
      if (dom.hudTremorBox) dom.hudTremorBox.classList.add("hud-tremor-warn");
    } else {
      dom.hudTremor.classList.add("status-ok");
    }
  }
}

// ----------------------------------------------------------------------------
// MAIN LOOP, MENU ANIMATION & VISUAL PARTICLES
// ----------------------------------------------------------------------------
function gameLoop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  state.time += dt;

  if (state.screen !== "game") {
    renderMenuBackdrop(dt);
  } else if (state.level) {
    updateGame(dt);
    renderGame();
  }

  requestAnimationFrame(gameLoop);
}

function renderMenuBackdrop(dt) {
  const ctx = dom.menuBgCtx;
  const canvas = dom.menuBgCanvas;
  if (!ctx || !canvas) return;
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  // Subtle cobalt-navy scanning laser rays across menu backdrop
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) {
    const angle = -0.35 + Math.sin(state.time * 0.28 + i * 2.1) * 0.25;
    const ox = w * (0.15 + i * 0.35);
    const oy = h * (i % 2 === 0 ? 0.1 : 0.9);
    const ex = ox + Math.cos(angle) * w * 0.9;
    const ey = oy + Math.sin(angle) * h * 0.9;

    const grad = ctx.createLinearGradient(ox, oy, ex, ey);
    grad.addColorStop(0, "rgba(0, 208, 255, 0.14)");
    grad.addColorStop(0.5, "rgba(29, 122, 252, 0.08)");
    grad.addColorStop(1, "rgba(0, 208, 255, 0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
  ctx.restore();

  // Drifting cobalt & silver subterranean dust particles
  if (areEnvironmentalParticlesEnabled()) {
    state.menuParticles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -0.05) p.y = 1.05;
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;

      ctx.fillStyle = `rgba(${p.hue}, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function stepPrismAnimations(dt) {
  const safeDt = Math.max(0, Number(dt) || 0);
  const reduced = isReducedMotionActive();
  if (state.receptorActivationAnim > 0) {
    state.receptorActivationAnim = reduced ? 0 : Math.max(0, state.receptorActivationAnim - safeDt * 1.4);
  }
  state.periscopes.forEach((p) => {
    const targetAngle = p.dir * (Math.PI / 2);
    let diff = targetAngle - p.visualAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.visualAngle += diff * (reduced ? 1 : Math.min(1, safeDt * 18));
    p.pulse = Math.max(0, p.pulse - safeDt * 2.4);
    p.linkFlash = Math.max(0, (p.linkFlash || 0) - safeDt * 2.2);
    p.unlinkFlash = Math.max(0, (p.unlinkFlash || 0) - safeDt * 2.2);
    p.rotAnimProgress = reduced ? 0 : Math.max(0, (p.rotAnimProgress || 0) - safeDt * 4.2);
    p.rotTrail *= Math.pow(0.03, safeDt);
    if (Math.abs(p.rotTrail) < 0.02) p.rotTrail = 0;
  });
}

function stepPlayerAnimations(dt) {
  const safeDt = Math.max(0, Number(dt) || 0);
  const reduced = isReducedMotionActive();
  const lerpRate = reduced ? 1 : Math.min(1, safeDt * 18);

  state.player.renderX += (state.player.x - state.player.renderX) * lerpRate;
  state.player.renderY += (state.player.y - state.player.renderY) * lerpRate;
  state.player.stepGlow = reduced ? 0 : Math.max(0, state.player.stepGlow - safeDt * 3);
  state.player.moveBob = reduced ? 0 : Math.max(0, (state.player.moveBob || 0) - safeDt * 5.5);
  state.player.idleTime = (state.player.moveBob || 0) > 0.01 ? 0 : (state.player.idleTime || 0) + safeDt;

  const targetVisorAngle = state.player.facing * (Math.PI / 2) - Math.PI / 2;
  let angleDiff = targetVisorAngle - (state.player.visualFacing || 0);
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
  state.player.visualFacing = (state.player.visualFacing || 0) + angleDiff * (reduced ? 1 : Math.min(1, safeDt * 22));

  if (state.damageFlash > 0) {
    state.damageFlash = Math.max(0, state.damageFlash - safeDt * 1.8);
  }
}

function seedTileTransitions() {
  state.tileTransitions.clear();
  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) {
      const ch = state.grid[y][x];
      if (ch === TILE_HAZARD || ch === TILE_MATCH) {
        const key = `${x},${y}`;
        state.tileTransitions.set(key, state.illuminatedTiles.has(key) ? 1 : 0);
      }
    }
  }
}

function stepTileTransitions(dt) {
  const safeDt = Math.max(0, Number(dt) || 0);
  const reduced = isReducedMotionActive();
  const rate = reduced ? 1 : Math.min(1, safeDt * 10);
  state.tileTransitions.forEach((cur, key) => {
    const target = state.illuminatedTiles.has(key) && !state.laserDisrupted ? 1 : 0;
    const next = cur + (target - cur) * rate;
    state.tileTransitions.set(key, Math.abs(target - next) < 0.01 ? target : next);
  });
}

function updateGame(dt) {
  stepPlayerAnimations(dt);
  stepTileTransitions(dt);

  for (let i = state.stepTrails.length - 1; i >= 0; i--) {
    state.stepTrails[i].life -= dt;
    if (state.stepTrails[i].life <= 0) state.stepTrails.splice(i, 1);
  }
  if (state.bumpToastCooldown > 0) {
    state.bumpToastCooldown = Math.max(0, state.bumpToastCooldown - dt);
  }
  if (state.blockedBump) {
    state.blockedBump.timer -= dt;
    if (state.blockedBump.timer <= 0) state.blockedBump = null;
  }

  // Smooth prism stalk rotation & motion trail decay
  stepPrismAnimations(dt);

  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) {
      state.toastTimer = 0;
      state.toastPriority = 0;
      if (dom.canvasToast) dom.canvasToast.classList.add("hidden");
    }
  }

  // Emit continuous shimmering sparks when lasers strike crystals / crystal mirrors & along beams
  emitCrystalLaserParticles();
  emitBeamPathParticles();

  updateParticles(dt);

  if (state.paused || state.ended) return;

  state.elapsedTime += dt;
  updateEnemyPatrols(dt);
  updateMagneticTremors(dt);
  updateLaserDisruptions(dt);
  checkCollisions(dt);

  if (state.level.tremorConfig.enabled) {
    updateHUD();
  } else if (dom.hudTimer) {
    dom.hudTimer.textContent = formatElapsedTime(state.elapsedTime);
  }
}

function emitBeamPathParticles(forceChance = 0.28) {
  if (state.laserDisrupted || !areEnvironmentalParticlesEnabled()) return 0;
  const maxFx = isCompactMobileDevice() ? 70 : 140;
  if (state.beamSegments.length === 0 || state.fxParticles.length >= maxFx) return 0;
  if (Math.random() >= forceChance) return 0;

  const seg = state.beamSegments[Math.floor(Math.random() * state.beamSegments.length)];
  const t = Math.random();
  const px = seg.x1 + (seg.x2 - seg.x1) * t;
  const py = seg.y1 + (seg.y2 - seg.y1) * t;
  state.fxParticles.push({
    x: px,
    y: py,
    vx: (Math.random() - 0.5) * 0.45,
    vy: (Math.random() - 0.5) * 0.45,
    color: seg.powerLevel >= 3 ? "#5effd6" : "#7af5ff",
    size: 1.2 + Math.random() * 1.4,
    life: 0.28 + Math.random() * 0.22,
    maxLife: 0.5
  });
  return 1;
}

function emitCrystalLaserParticles() {
  if (state.laserDisrupted || !areEnvironmentalParticlesEnabled()) return;
  state.beamReflections.forEach((pt) => {
    if (pt.kind === "crystal" || pt.kind === "mirror") {
      if (Math.random() < 0.65) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.7 + Math.random() * 1.9;
        state.fxParticles.push({
          x: pt.x,
          y: pt.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: Math.random() < 0.6 ? "#7af5ff" : "#e2e8f0",
          size: 1.5 + Math.random() * 2.2,
          life: 0.25 + Math.random() * 0.25,
          maxLife: 0.5
        });
      }
    }
  });
}

function spawnBurst(gx, gy, color, count, speedScale = 2.5) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.4 + Math.random() * 0.9) * speedScale;
    state.fxParticles.push({
      x: gx,
      y: gy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      size: 2 + Math.random() * 2.8,
      life: 0.35 + Math.random() * 0.45,
      maxLife: 0.8
    });
  }
}

function updateParticles(dt) {
  state.ambientParticles.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.y < -0.05) p.y = 1.05;
    if (p.x < -0.05) p.x = 1.05;
    if (p.x > 1.05) p.x = -0.05;
  });

  for (let i = state.fxParticles.length - 1; i >= 0; i--) {
    const p = state.fxParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.93;
    p.vy *= 0.93;
    p.life -= dt;
    if (p.life <= 0) state.fxParticles.splice(i, 1);
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.y -= dt * 0.75;
    ft.life -= dt;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }
}

// ----------------------------------------------------------------------------
// CANVAS RESIZING & RENDERING
// ----------------------------------------------------------------------------
function computeCanvasLayout(stageWidth, stageHeight, cols, rows, dpr = 1) {
  const safeDpr = Math.max(1, Math.min(2, Number(dpr) || 1));
  const cssW = Math.max(20, Math.floor(stageWidth));
  const cssH = Math.max(20, Math.floor(stageHeight));
  const w = Math.max(1, Math.floor(cssW * safeDpr));
  const h = Math.max(1, Math.floor(cssH * safeDpr));
  const padCss = Math.max(6, Math.min(14, Math.floor(Math.min(cssW, cssH) * 0.03)));
  const padding = padCss * safeDpr;
  const safeCols = Math.max(1, cols || 1);
  const safeRows = Math.max(1, rows || 1);
  const tileW = Math.floor((w - padding * 2) / safeCols);
  const tileH = Math.floor((h - padding * 2) / safeRows);
  const tileSize = Math.max(14, Math.min(tileW, tileH));
  const boardW = safeCols * tileSize;
  const boardH = safeRows * tileSize;
  return {
    cssW,
    cssH,
    width: w,
    height: h,
    tileSize,
    boardOriginX: Math.floor((w - boardW) / 2),
    boardOriginY: Math.floor((h - boardH) / 2)
  };
}

function resizeCanvas() {
  if (!dom.canvasStage || !dom.canvas || !state.cols || !state.rows) return;
  const rect = dom.canvasStage.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 20) return;

  const dpr = getEffectiveDpr();
  const layout = computeCanvasLayout(rect.width, rect.height, state.cols, state.rows, dpr);

  dom.canvas.width = layout.width;
  dom.canvas.height = layout.height;
  dom.canvas.style.width = `${layout.cssW}px`;
  dom.canvas.style.height = `${layout.cssH}px`;

  state.tileSize = layout.tileSize;
  state.boardOriginX = layout.boardOriginX;
  state.boardOriginY = layout.boardOriginY;
}

function renderGame() {
  const ctx = dom.ctx;
  const w = dom.canvas.width;
  const h = dom.canvas.height;
  const ts = state.tileSize;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Underground dark navy/black mine cavern lighting & structural depth
  renderBackgroundDepth(ctx, w, h, ts);

  // Floating underground spores / cobalt particles
  if (areEnvironmentalParticlesEnabled()) {
    state.ambientParticles.forEach((p) => {
      ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.radius * (ts / 40), 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Camera shake on magnetic tremor
  let shakeX = 0;
  let shakeY = 0;
  if (!isReducedMotionActive()) {
    if (state.shakeIntensity > 0) {
      shakeX = (Math.random() - 0.5) * state.shakeIntensity * 2;
      shakeY = (Math.random() - 0.5) * state.shakeIntensity * 2;
    } else if (state.tremorWarning && state.progress.shakeOn) {
      shakeX = Math.sin(state.time * 42) * 1.6;
    }
  }

  ctx.translate(state.boardOriginX + shakeX, state.boardOriginY + shakeY);

  // Silver-cobalt industrial outer frame
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(-3, -3, state.cols * ts + 6, state.rows * ts + 6);
  ctx.strokeStyle = "rgba(0, 208, 255, 0.35)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-6, -6, state.cols * ts + 12, state.rows * ts + 12);

  // Render Grid Tiles
  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) {
      renderTile(ctx, x, y, ts);
    }
  }

  // Render Sub-floor Industrial Coolant Conduits
  renderConduitDetails(ctx, ts);

  // Render Subtle Sentry Patrol Track Indicators
  renderSentryTracks(ctx, ts);

  // Render Conduit Tether from Receptor R to Exit E if level requires receptor
  if (state.receptorPos) {
    renderReceptorTether(ctx, ts);
  }

  // Render Electromagnetic Tremor Shockwaves
  renderTremorWaves(ctx, ts);

  // Render Periscope Beam Preview when hovering a node
  if (state.hoverNodeId && !state.paused && !state.ended) {
    renderBeamPreview(ctx, ts);
  }

  // Render Realistic Blue Laser Beams
  renderBeams(ctx, ts);

  // Render Animated Periscope Nodes
  state.periscopes.forEach((node) => renderPeriscopeNode(ctx, node, ts));

  // Render Moving Robot Sentries
  state.sentries.forEach((sentry) => renderSentry(ctx, sentry, ts));

  // Render Player
  renderPlayer(ctx, ts);

  // Render FX Particles & Floating Refund Popups
  renderFX(ctx, ts);

  ctx.restore();

  // Magnetic ore disturbance border & EMP scan sweep overlay
  if (state.tremorWarning || state.tremorFlashTimer > 0) {
    ctx.save();
    const alpha = state.tremorFlashTimer > 0 ? 0.32 : 0.14 + Math.sin(state.time * 12) * 0.08;
    ctx.strokeStyle = `rgba(181, 92, 255, ${alpha})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    // Sweeping electromagnetic distortion scan bar
    const sweepY = ((state.time * 260) % (h + 80)) - 40;
    const sweepGrad = ctx.createLinearGradient(0, sweepY - 25, 0, sweepY + 25);
    sweepGrad.addColorStop(0, "rgba(181, 92, 255, 0)");
    sweepGrad.addColorStop(0.5, `rgba(181, 92, 255, ${alpha * 0.5})`);
    sweepGrad.addColorStop(1, "rgba(181, 92, 255, 0)");
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(0, sweepY - 25, w, 50);
    ctx.restore();
  }

  if (state.disruptionWarning && !state.laserDisrupted) {
    ctx.save();
    const warnAlpha = isReducedMotionActive() ? 0.2 : 0.12 + Math.sin(state.time * 16) * 0.08;
    ctx.strokeStyle = `rgba(255, 176, 32, ${warnAlpha})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.restore();
  }

  if (state.laserDisrupted) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 176, 32, ${0.06 + Math.sin(state.time * 24) * 0.04})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  if (state.damageFlash > 0) {
    ctx.save();
    const dmgAlpha = Math.min(0.45, state.damageFlash * 0.42);
    const dmgGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    dmgGrad.addColorStop(0, "rgba(255, 59, 92, 0)");
    dmgGrad.addColorStop(1, `rgba(255, 59, 92, ${dmgAlpha})`);
    ctx.fillStyle = dmgGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function renderSentryTracks(ctx, ts) {
  if (state.sentries.length === 0) return;
  ctx.save();
  ctx.strokeStyle = "rgba(255, 59, 92, 0.22)";
  ctx.lineWidth = Math.max(1.2, ts * 0.045);
  ctx.setLineDash([ts * 0.14, ts * 0.14]);

  state.sentries.forEach((sentry) => {
    if (sentry.waypoints.length < 2) return;
    ctx.beginPath();
    sentry.waypoints.forEach((wp, idx) => {
      const wx = (wp.x + 0.5) * ts;
      const wy = (wp.y + 0.5) * ts;
      if (idx === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    });
    ctx.stroke();

    // Subtle waypoint turn-around nodes
    ctx.fillStyle = "rgba(255, 92, 122, 0.32)";
    sentry.waypoints.forEach((wp) => {
      ctx.beginPath();
      ctx.arc((wp.x + 0.5) * ts, (wp.y + 0.5) * ts, Math.max(2, ts * 0.065), 0, Math.PI * 2);
      ctx.fill();
    });
  });

  ctx.restore();
}

function renderBackgroundDepth(ctx, w, h, ts) {
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, ts, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
  bgGrad.addColorStop(0, "#0b2046");
  bgGrad.addColorStop(0.55, "#040d1e");
  bgGrad.addColorStop(1, "#010308");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Distant cavern strata horizontals and support ribs
  const step = Math.max(36, Math.round(ts * 1.1));
  ctx.strokeStyle = "rgba(148, 163, 184, 0.045)";
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(56, 189, 248, 0.035)";
  for (let gy = 0; gy < h; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Subtle deep-cavern corner shadow vignette
  const edgeShade = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  edgeShade.addColorStop(0, "rgba(0, 0, 0, 0)");
  edgeShade.addColorStop(1, "rgba(1, 3, 10, 0.42)");
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, w, h);
}

function renderConduitDetails(ctx, ts) {
  ctx.save();
  ctx.strokeStyle = "rgba(0, 180, 255, 0.14)";
  ctx.lineWidth = Math.max(1.2, ts * 0.045);
  state.conduitPaths.forEach((c) => {
    const px = c.x * ts;
    const py = c.y * ts;
    ctx.beginPath();
    if (c.horizontal) {
      ctx.moveTo(px + ts * 0.12, py + ts * 0.5);
      ctx.lineTo(px + ts * 0.88, py + ts * 0.5);
    } else {
      ctx.moveTo(px + ts * 0.5, py + ts * 0.12);
      ctx.lineTo(px + ts * 0.5, py + ts * 0.88);
    }
    ctx.stroke();
  });
  ctx.restore();
}

function renderTremorWaves(ctx, ts) {
  if (state.tremorWaves.length === 0) return;
  ctx.save();
  state.tremorWaves.forEach((wave) => {
    ctx.strokeStyle = `rgba(181, 92, 255, ${wave.alpha})`;
    ctx.lineWidth = Math.max(2, ts * 0.07);
    ctx.beginPath();
    ctx.arc(wave.x * ts, wave.y * ts, wave.radius * ts, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();
}

function getHazardVisualState(x, y) {
  const key = `${x},${y}`;
  const isLit = state.illuminatedTiles.has(key) && !state.laserDisrupted;
  if (isLit) {
    if (state.tremorWarning || state.disruptionWarning) {
      return "warning";
    }
    return "safe";
  }
  if (state.hazardGraceActive && state.player.x === x && state.player.y === y) {
    return "recovering";
  }
  return "active";
}

function getHazardIndicatorConfig(hazardState, hc = false) {
  if (hazardState === "safe") {
    return {
      label: hc ? "✓ SAFE" : "SAFE",
      borderColor: hc ? "#ffffff" : "#00d8ff",
      textColor: hc ? "#ffffff" : "rgba(207, 250, 254, 0.96)",
      cornerColor: "#e2e8f0"
    };
  }
  if (hazardState === "warning") {
    return {
      label: "WARN",
      borderColor: "#ffb020",
      textColor: "#ffd37a",
      cornerColor: "#ffb020"
    };
  }
  if (hazardState === "recovering") {
    return {
      label: "GRACE",
      borderColor: hc ? "#ffd166" : "#ff6b35",
      textColor: "#ffe4b5",
      cornerColor: "#ff6b35"
    };
  }
  return {
    label: hc ? "! HAZ" : "HAZ",
    borderColor: hc ? "#ffd166" : "#ff3b5c",
    textColor: hc ? "#ffd166" : "#ff8ea1",
    cornerColor: "#ff3b5c"
  };
}

function getHazardPulse(x, isRecovering = false, time = state.time) {
  if (isHighContrastActive()) return 0.9;
  if (isReducedMotionActive()) return 0.72;
  const freq = isRecovering ? 9.5 : 5.2;
  return 0.58 + Math.sin(time * freq + x * 0.65) * 0.22;
}

function getColorblindTileOverlay(tile, opts = {}) {
  const highContrast = opts.highContrast !== undefined ? Boolean(opts.highContrast) : isHighContrastActive();
  const isLit = Boolean(opts.isLit);
  const consumed = Boolean(opts.consumed);
  const open = Boolean(opts.open);

  if (!highContrast) {
    return { active: false, symbol: "", pattern: "none" };
  }

  if (tile === TILE_CRYSTAL) {
    return { active: true, symbol: "▲", pattern: "solid-barrier" };
  }
  if (tile === TILE_MIRROR_FWD) {
    return { active: true, symbol: "/", pattern: "diagonal-fwd" };
  }
  if (tile === TILE_MIRROR_BACK) {
    return { active: true, symbol: "\\", pattern: "diagonal-back" };
  }
  if (tile === TILE_MATCH) {
    if (consumed) return { active: true, symbol: "✓", pattern: "checked" };
    return isLit
      ? { active: true, symbol: "+1", pattern: "solid-diamond" }
      : { active: true, symbol: "◇", pattern: "dashed-diamond" };
  }
  if (tile === TILE_EXIT) {
    return open
      ? { active: true, symbol: "★", pattern: "double-ring" }
      : { active: true, symbol: "✕", pattern: "locked-hatch" };
  }
  if (tile === TILE_RECEPTOR) {
    return open
      ? { active: true, symbol: "●", pattern: "energized" }
      : { active: true, symbol: "○", pattern: "unpowered" };
  }
  return { active: false, symbol: "", pattern: "none" };
}

function renderTile(ctx, x, y, ts) {
  const tile = state.grid[y][x];
  const px = x * ts;
  const py = y * ts;
  const key = `${x},${y}`;
  const isLit = state.illuminatedTiles.has(key) && !state.laserDisrupted;

  // Base dark-navy industrial steel grating
  ctx.fillStyle = (x + y) % 2 === 0 ? "#071226" : "#09162e";
  ctx.fillRect(px, py, ts, ts);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);

  if (tile === TILE_WALL) {
    // Silver-navy beveled metallic bulkhead wall
    const grad = ctx.createLinearGradient(px, py, px + ts, py + ts);
    grad.addColorStop(0, "#1e3252");
    grad.addColorStop(0.5, "#112039");
    grad.addColorStop(1, "#091324");
    ctx.fillStyle = grad;
    ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);

    // Silver bevel highlight top/left
    ctx.strokeStyle = "rgba(203, 213, 225, 0.28)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px + 2, py + ts - 2);
    ctx.lineTo(px + 2, py + 2);
    ctx.lineTo(px + ts - 2, py + 2);
    ctx.stroke();

    ctx.strokeStyle = "#2b4675";
    ctx.lineWidth = 1.4;
    ctx.strokeRect(px + 4, py + 4, ts - 8, ts - 8);

    // Metallic rivets
    ctx.fillStyle = "#94a3b8";
    const r = Math.max(1.2, ts * 0.042);
    const pad = ts * 0.17;
    [
      [px + pad, py + pad],
      [px + ts - pad, py + pad],
      [px + pad, py + ts - pad],
      [px + ts - pad, py + ts - pad]
    ].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    });
    return;
  }

  if (tile === TILE_CRYSTAL) {
    // Animated Glowing Cobalt-Blue Crystal Cluster
    ctx.fillStyle = "#060f20";
    ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);

    const cx = px + ts * 0.5;
    const cy = py + ts * 0.55;
    const pulse = 0.78 + Math.sin(state.time * 3.4 + x * 0.9 + y * 1.1) * 0.22;

    const glow = ctx.createRadialGradient(cx, cy, ts * 0.04, cx, cy, ts * 0.65);
    glow.addColorStop(0, `rgba(0, 216, 255, ${0.52 * pulse})`);
    glow.addColorStop(0.55, `rgba(29, 122, 252, ${0.24 * pulse})`);
    glow.addColorStop(1, "rgba(0, 120, 255, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(px - ts * 0.16, py - ts * 0.16, ts * 1.32, ts * 1.32);

    // Base dark rock pedestal
    ctx.fillStyle = "#16243d";
    ctx.beginPath();
    ctx.ellipse(cx, cy + ts * 0.22, ts * 0.34, ts * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Multi-faceted cobalt shards
    drawCrystalShard(ctx, cx - ts * 0.17, cy + ts * 0.18, ts * 0.22, ts * 0.44, -0.28, "#0f5bd8", "#67e8f9");
    drawCrystalShard(ctx, cx + ts * 0.17, cy + ts * 0.18, ts * 0.21, ts * 0.4, 0.3, "#144eb8", "#38bdf8");
    drawCrystalShard(ctx, cx, cy + ts * 0.22, ts * 0.27, ts * 0.58, 0, "#1d8cf8", "#cffafe");

    // Animated rising crystal glimmer dot
    const orbOffset = ((state.time * 0.45 + (x + y) * 0.2) % 1);
    ctx.fillStyle = `rgba(224, 248, 255, ${(1 - orbOffset) * 0.85})`;
    ctx.beginPath();
    ctx.arc(cx + Math.sin(state.time * 4 + x) * ts * 0.08, cy - orbOffset * ts * 0.42, Math.max(1.2, ts * 0.04), 0, Math.PI * 2);
    ctx.fill();

    if (isHighContrastActive()) {
      const cb = getColorblindTileOverlay(tile, { highContrast: true });
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.max(8, Math.floor(ts * 0.19))}px ${getMonoFont()}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(cb.symbol, px + 5, py + 4);
    }
    return;
  }

  if (tile === TILE_HAZARD) {
    const hc = isHighContrastActive();
    const hazardState = getHazardVisualState(x, y);
    const indicator = getHazardIndicatorConfig(hazardState, hc);
    if (hazardState === "safe" || hazardState === "warning") {
      // Glowing Stabilized Safe Cobalt Force-Bridge
      const scanShift = ((state.time * 1.4) % 1) * ts;
      const bridgeGrad = ctx.createLinearGradient(px, py, px + ts, py + ts);
      bridgeGrad.addColorStop(0, hc ? "rgba(0, 245, 255, 0.42)" : "rgba(0, 175, 255, 0.32)");
      bridgeGrad.addColorStop(1, hc ? "rgba(29, 122, 252, 0.32)" : "rgba(29, 122, 252, 0.2)");
      ctx.fillStyle = bridgeGrad;
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);

      // Animated energy scan wave inside safe corridor
      ctx.save();
      ctx.beginPath();
      ctx.rect(px + 3, py + 3, ts - 6, ts - 6);
      ctx.clip();
      ctx.fillStyle = "rgba(125, 240, 255, 0.18)";
      ctx.fillRect(px + scanShift - ts * 0.25, py + 3, ts * 0.25, ts - 6);
      ctx.restore();

      if (hazardState === "warning") {
        const warnPulse = isReducedMotionActive() ? 0.75 : 0.45 + Math.sin(state.time * 14) * 0.35;
        ctx.strokeStyle = `rgba(255, 176, 32, ${warnPulse})`;
        ctx.lineWidth = hc ? 2.8 : 2.2;
      } else {
        ctx.strokeStyle = indicator.borderColor;
        ctx.lineWidth = hc ? 2.4 : 1.8;
      }
      ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);

      // Silver / warning lock corners
      ctx.fillStyle = indicator.cornerColor;
      ctx.fillRect(px + 2, py + 2, 4, 4);
      ctx.fillRect(px + ts - 6, py + ts - 6, 4, 4);

      ctx.fillStyle = indicator.textColor;
      ctx.font = `800 ${Math.max(7, Math.floor(ts * 0.145))}px ${getMonoFont()}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(indicator.label, px + ts * 0.09, py + ts * 0.09);

      const blend = state.tileTransitions.get(key);
      if (typeof blend === "number" && blend > 0.02 && blend < 0.98) {
        ctx.fillStyle = `rgba(224, 248, 255, ${(1 - blend) * 0.28})`;
        ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      }
    } else {
      // Dangerous Unstabilized or Recovering-Grace Hazard Corridor
      const isRecovering = hazardState === "recovering";
      const pulse = getHazardPulse(x, isRecovering, state.time);
      const stripeShift = isReducedMotionActive() ? 0 : ((state.time * (isRecovering ? 0.85 : 0.35)) % 1) * (ts * 0.34);
      ctx.fillStyle = isRecovering
        ? `rgba(255, 107, 53, ${0.3 * pulse})`
        : hc
          ? "rgba(255, 159, 28, 0.28)"
          : `rgba(255, 42, 78, ${0.22 * pulse})`;
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);

      ctx.save();
      ctx.beginPath();
      ctx.rect(px + 3, py + 3, ts - 6, ts - 6);
      ctx.clip();
      ctx.strokeStyle = isRecovering
        ? "rgba(255, 176, 32, 0.72)"
        : hc
          ? "#ffb703"
          : `rgba(255, 70, 95, ${0.58 * pulse})`;
      ctx.lineWidth = Math.max(2, ts * 0.08);
      for (let i = -ts + stripeShift; i < ts * 2; i += ts * 0.34) {
        ctx.beginPath();
        ctx.moveTo(px + i, py + ts);
        ctx.lineTo(px + i + ts, py);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      if (isRecovering) ctx.setLineDash([ts * 0.12, ts * 0.08]);
      ctx.strokeStyle = indicator.borderColor;
      ctx.lineWidth = hc || isRecovering ? 2.2 : 1.5;
      ctx.strokeRect(px + 2.5, py + 2.5, ts - 5, ts - 5);
      ctx.restore();

      if (isRecovering) {
        const ratio = getHazardGraceRatio();
        ctx.fillStyle = "rgba(4, 10, 22, 0.85)";
        ctx.fillRect(px + 4, py + ts - 8, ts - 8, 4);
        ctx.fillStyle = "#ffb020";
        ctx.fillRect(px + 4, py + ts - 8, (ts - 8) * ratio, 4);
      }

      if (hc || isRecovering) {
        ctx.fillStyle = "#030916";
        ctx.fillRect(px + ts * 0.12, py + ts * 0.6, ts * 0.76, ts * 0.26);
        ctx.fillStyle = indicator.textColor;
        ctx.font = `900 ${Math.max(7, Math.floor(ts * 0.15))}px ${getMonoFont()}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(indicator.label, px + ts * 0.5, py + ts * 0.73);
      }
    }
    return;
  }

  if (tile === TILE_MATCH) {
    const consumed = state.consumedMatchTiles.has(key);
    const cx = px + ts * 0.5;
    const cy = py + ts * 0.5;
    const r = ts * 0.27;

    if (consumed) {
      ctx.fillStyle = "rgba(16, 232, 164, 0.12)";
      ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);
      ctx.strokeStyle = "rgba(16, 232, 164, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#4af5bf";
      ctx.font = `800 ${Math.max(10, Math.floor(ts * 0.28))}px ${getMonoFont()}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✓", cx, cy);
    } else if (isLit) {
      const pulse = 0.85 + Math.sin(state.time * 6) * 0.15;
      ctx.fillStyle = "rgba(0, 208, 255, 0.22)";
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);

      // Expanding pulse ring
      const ringPhase = (state.time * 1.1) % 1;
      ctx.strokeStyle = `rgba(0, 216, 255, ${(1 - ringPhase) * 0.55})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (0.9 + ringPhase * 0.7), 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(state.time * 1.6);
      ctx.fillStyle = `rgba(0, 235, 255, ${0.88 * pulse})`;
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (isHighContrastActive()) {
        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${Math.max(8, Math.floor(ts * 0.22))}px ${getMonoFont()}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+1", cx, cy);
      }
    } else {
      ctx.save();
      if (isHighContrastActive()) {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = 1.5;
      }
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  if (tile === TILE_MIRROR_FWD || tile === TILE_MIRROR_BACK) {
    // Machined Silver-Cobalt 45-degree Crystal Reflector Mount
    ctx.fillStyle = "#0b1a36";
    ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);

    const pad = ts * 0.2;
    ctx.save();
    ctx.strokeStyle = "#9ae6ff";
    ctx.shadowColor = "#00d0ff";
    ctx.shadowBlur = 12;
    ctx.lineWidth = Math.max(4, ts * 0.13);
    ctx.lineCap = "round";
    ctx.beginPath();
    if (tile === TILE_MIRROR_FWD) {
      ctx.moveTo(px + pad, py + ts - pad);
      ctx.lineTo(px + ts - pad, py + pad);
    } else {
      ctx.moveTo(px + pad, py + pad);
      ctx.lineTo(px + ts - pad, py + ts - pad);
    }
    ctx.stroke();

    // Crisp silver crystal ridge highlight
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(1.4, ts * 0.04);
    ctx.stroke();

    if (isHighContrastActive()) {
      const cb = getColorblindTileOverlay(tile, { highContrast: true });
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2.5, py + 2.5, ts - 5, ts - 5);
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.max(8, Math.floor(ts * 0.2))}px ${getMonoFont()}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(cb.symbol, px + 5, py + 4);
    }
    ctx.restore();
    return;
  }

  if (tile === TILE_RECEPTOR) {
    const cx = px + ts * 0.5;
    const cy = py + ts * 0.5;
    const on = state.receptorPowered && !state.laserDisrupted;
    const reduced = isReducedMotionActive();

    ctx.fillStyle = "#0c1d3d";
    ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);

    ctx.save();
    const glowR = ts * (on ? 0.58 : 0.44);
    const halo = ctx.createRadialGradient(cx, cy, ts * 0.06, cx, cy, glowR);
    if (on) {
      halo.addColorStop(0, "rgba(16, 232, 164, 0.55)");
      halo.addColorStop(0.6, "rgba(0, 208, 255, 0.22)");
      halo.addColorStop(1, "rgba(16, 232, 164, 0)");
    } else {
      halo.addColorStop(0, "rgba(255, 176, 32, 0.28)");
      halo.addColorStop(1, "rgba(255, 176, 32, 0)");
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Outer orbital target ring
    ctx.save();
    ctx.translate(cx, cy);
    if (!reduced) {
      ctx.rotate(state.time * (on ? 1.8 : -0.7));
    }
    ctx.strokeStyle = on ? "rgba(94, 255, 214, 0.72)" : "rgba(255, 176, 32, 0.48)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([ts * 0.12, ts * 0.1]);
    ctx.beginPath();
    ctx.arc(0, 0, ts * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = on ? "#10e8a4" : "#ffb020";
    ctx.fillStyle = on ? "rgba(16, 232, 164, 0.3)" : "rgba(255, 176, 32, 0.16)";
    ctx.shadowColor = on ? "#10e8a4" : "#ffb020";
    ctx.shadowBlur = on ? 16 : 6;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, ts * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = on ? "#ccffef" : "#ffd37a";
    ctx.font = `900 ${Math.max(10, Math.floor(ts * 0.3))}px ${getMonoFont()}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("R", cx, cy);

    if (on && state.receptorActivationAnim > 0) {
      const prog = 1 - state.receptorActivationAnim;
      ctx.strokeStyle = `rgba(16, 232, 164, ${state.receptorActivationAnim * 0.85})`;
      ctx.lineWidth = Math.max(2, ts * 0.06);
      ctx.beginPath();
      ctx.arc(cx, cy, ts * (0.34 + prog * 0.48), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (tile === TILE_START) {
    const cx = px + ts * 0.5;
    const cy = py + ts * 0.5;
    const pad = ts * 0.14;

    ctx.save();
    ctx.fillStyle = "rgba(29, 122, 252, 0.12)";
    ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);

    // Machined corner deployment brackets
    ctx.strokeStyle = "rgba(103, 232, 249, 0.65)";
    ctx.lineWidth = Math.max(1.4, ts * 0.045);
    const arm = ts * 0.18;
    const corners = [
      [px + pad, py + pad, 1, 1],
      [px + ts - pad, py + pad, -1, 1],
      [px + pad, py + ts - pad, 1, -1],
      [px + ts - pad, py + ts - pad, -1, -1]
    ];
    corners.forEach(([bx, by, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(bx + sx * arm, by);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx, by + sy * arm);
      ctx.stroke();
    });

    // Subtle deployment ring
    ctx.strokeStyle = "rgba(148, 163, 184, 0.42)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([ts * 0.08, ts * 0.08]);
    ctx.beginPath();
    ctx.arc(cx, cy, ts * 0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(186, 230, 253, 0.78)";
    ctx.font = `800 ${Math.max(7, Math.floor(ts * 0.15))}px ${getMonoFont()}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("START", cx, cy);
    ctx.restore();
    return;
  }

  if (tile === TILE_EXIT) {
    const cx = px + ts * 0.5;
    const cy = py + ts * 0.5;
    const open = !state.level.requiresReceptor || state.receptorPowered;

    ctx.save();
    if (open) {
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, ts * 0.48);
      glow.addColorStop(0, "rgba(16, 232, 164, 0.72)");
      glow.addColorStop(0.6, "rgba(0, 208, 255, 0.32)");
      glow.addColorStop(1, "rgba(0, 208, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(px, py, ts, ts);

      ctx.strokeStyle = "#10e8a4";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.37, state.time * 2.2, state.time * 2.2 + Math.PI * 1.55);
      ctx.stroke();

      ctx.strokeStyle = "#9ae6ff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.27, -state.time * 2.8, -state.time * 2.8 + Math.PI * 1.3);
      ctx.stroke();

      ctx.fillStyle = "#e6fff7";
      ctx.font = `900 ${Math.max(8, Math.floor(ts * 0.21))}px ${getMonoFont()}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isHighContrastActive() ? "★ EXIT" : "EXIT", cx, cy);
    } else {
      ctx.fillStyle = "rgba(255, 176, 32, 0.15)";
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      ctx.strokeStyle = "#ffb020";
      ctx.lineWidth = isHighContrastActive() ? 2.6 : 2;
      ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);

      if (isHighContrastActive()) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(px + 6, py + 6, ts - 12, ts - 12);
      }

      ctx.fillStyle = "#ffd37a";
      ctx.font = `800 ${Math.max(8, Math.floor(ts * 0.2))}px ${getMonoFont()}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isHighContrastActive() ? "✕ LOCK" : "LOCK", cx, cy);
    }
    ctx.restore();
  }
}

function drawCrystalShard(ctx, baseX, baseY, width, height, tilt, darkCol, lightCol) {
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.rotate(tilt);

  ctx.fillStyle = darkCol;
  ctx.beginPath();
  ctx.moveTo(0, -height);
  ctx.lineTo(width * 0.5, -height * 0.25);
  ctx.lineTo(width * 0.35, 0);
  ctx.lineTo(-width * 0.35, 0);
  ctx.lineTo(-width * 0.5, -height * 0.25);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = lightCol;
  ctx.beginPath();
  ctx.moveTo(0, -height);
  ctx.lineTo(0, 0);
  ctx.lineTo(-width * 0.35, 0);
  ctx.lineTo(-width * 0.5, -height * 0.25);
  ctx.closePath();
  ctx.fill();

  // Bright silver specular facet edge
  ctx.strokeStyle = "rgba(248, 250, 252, 0.65)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -height);
  ctx.lineTo(0, -height * 0.15);
  ctx.stroke();

  ctx.restore();
}

function renderReceptorTether(ctx, ts) {
  const r = state.receptorPos;
  const e = state.exitPos;
  const on = state.receptorPowered && !state.laserDisrupted;

  ctx.save();
  ctx.setLineDash([ts * 0.14, ts * 0.14]);
  ctx.lineDashOffset = -state.time * 28;
  ctx.strokeStyle = on ? "rgba(16, 232, 164, 0.7)" : "rgba(255, 176, 32, 0.38)";
  ctx.lineWidth = Math.max(1.5, ts * 0.05);
  ctx.beginPath();
  ctx.moveTo((r.x + 0.5) * ts, (r.y + 0.5) * ts);
  ctx.lineTo((e.x + 0.5) * ts, (e.y + 0.5) * ts);
  ctx.stroke();
  ctx.restore();
}

function renderBeamPreview(ctx, ts) {
  const preview = computePreviewBeamSegments(state.hoverNodeId, 1);
  if (!preview || preview.segments.length === 0) return;

  ctx.save();
  ctx.setLineDash([ts * 0.14, ts * 0.12]);
  ctx.lineDashOffset = -state.time * 36;
  ctx.strokeStyle = "rgba(186, 230, 253, 0.52)";
  ctx.lineWidth = Math.max(1.8, ts * 0.065);
  ctx.lineCap = "round";

  preview.segments.forEach((seg) => {
    ctx.beginPath();
    ctx.moveTo(seg.x1 * ts, seg.y1 * ts);
    ctx.lineTo(seg.x2 * ts, seg.y2 * ts);
    ctx.stroke();
  });

  // Preview target reticle on terminal impact points
  ctx.setLineDash([]);
  preview.reflections.forEach((pt) => {
    ctx.strokeStyle = pt.kind === "receptor" || pt.kind === "node"
      ? "rgba(16, 232, 164, 0.75)"
      : "rgba(186, 230, 253, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(pt.x * ts, pt.y * ts, ts * 0.14, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Subtle next-direction badge near hovered node
  const node = state.periscopes.find((p) => p.id === state.hoverNodeId);
  if (node) {
    const bx = (node.x + 0.5) * ts;
    const by = (node.y + 0.12) * ts;
    ctx.fillStyle = "rgba(4, 15, 36, 0.88)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
    ctx.lineWidth = 1;
    const bw = ts * 0.62;
    const bh = ts * 0.24;
    ctx.fillRect(bx - bw / 2, by - bh / 2, bw, bh);
    ctx.strokeRect(bx - bw / 2, by - bh / 2, bw, bh);
    ctx.fillStyle = "#bae6fd";
    ctx.font = `800 ${Math.max(7, Math.floor(ts * 0.14))}px ${getMonoFont()}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`NEXT ${DIR_VECTORS[preview.nextDir].arrow}`, bx, by);
  }

  ctx.restore();
}

function renderBeams(ctx, ts) {
  if (state.beamSegments.length === 0) return;

  const disrupted = state.laserDisrupted;
  const flicker = 0.88 + Math.sin(state.time * 22) * 0.12;

  ctx.save();
  ctx.lineCap = "round";
  if (!disrupted) {
    ctx.globalCompositeOperation = "lighter";
  }

  state.beamSegments.forEach((seg) => {
    const x1 = seg.x1 * ts;
    const y1 = seg.y1 * ts;
    const x2 = seg.x2 * ts;
    const y2 = seg.y2 * ts;

    if (disrupted) {
      ctx.setLineDash([ts * 0.18, ts * 0.18]);
      ctx.lineDashOffset = -state.time * 75;
      ctx.strokeStyle = "rgba(255, 176, 32, 0.72)";
      ctx.lineWidth = Math.max(2, ts * 0.08);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      return;
    }

    const powerLevel = seg.powerLevel || 1;
    const isPowered = Boolean(seg.powered);

    // 1. Wide Cobalt / Powered Emerald-Cyan Atmospheric Bloom
    ctx.shadowColor = powerLevel >= 3 ? "#10e8a4" : "#00c8ff";
    ctx.shadowBlur = isPowered ? 20 : 14;
    ctx.strokeStyle = powerLevel >= 3
      ? `rgba(16, 232, 164, ${0.46 * flicker})`
      : isPowered
        ? `rgba(0, 195, 255, ${0.46 * flicker})`
        : `rgba(29, 122, 252, ${0.34 * flicker})`;
    ctx.lineWidth = Math.max(7, ts * (isPowered ? 0.32 : 0.25));
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // 2. Electric Cobalt-Cyan Plasma Sheath
    ctx.shadowBlur = isPowered ? 10 : 6;
    ctx.strokeStyle = powerLevel >= 3
      ? "rgba(94, 255, 214, 0.85)"
      : isPowered
        ? "rgba(0, 228, 255, 0.82)"
        : "rgba(56, 189, 248, 0.64)";
    ctx.lineWidth = Math.max(3.2, ts * (isPowered ? 0.14 : 0.105));
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // 3. Razor-Sharp Silver-White Laser Core
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#f0fbff";
    ctx.lineWidth = Math.max(1.5, ts * (isPowered ? 0.056 : 0.044));
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // 4. Traveling High-Energy Photons along beam vector
    const segLen = Math.hypot(x2 - x1, y2 - y1);
    if (segLen > 1) {
      const spacing = ts * (isPowered ? 1.0 : 1.35);
      const speedMul = isPowered ? 5.8 : 3.8;
      const offset = (state.time * ts * speedMul) % spacing;
      const ux = (x2 - x1) / segLen;
      const uy = (y2 - y1) / segLen;
      ctx.fillStyle = powerLevel >= 3 ? "#ccffef" : "#ffffff";
      for (let d = offset; d < segLen; d += spacing) {
        ctx.beginPath();
        ctx.arc(x1 + ux * d, y1 + uy * d, Math.max(2, ts * (isPowered ? 0.064 : 0.05)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // Crystal & Reflector Impact Refraction Flares
  if (!disrupted) {
    state.beamReflections.forEach((pt) => {
      const rx = pt.x * ts;
      const ry = pt.y * ts;
      const radius = pt.kind === "mirror" || pt.kind === "crystal" ? ts * 0.22 : ts * 0.14;
      const grad = ctx.createRadialGradient(rx, ry, 1, rx, ry, radius * 2);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      grad.addColorStop(0.45, pt.kind === "impact" ? "rgba(255, 176, 32, 0.68)" : "rgba(0, 216, 255, 0.65)");
      grad.addColorStop(1, "rgba(0, 216, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(rx, ry, radius * 2, 0, Math.PI * 2);
      ctx.fill();

      // Directional obstacle blocker shield arc at wall/crystal termination
      if ((pt.kind === "impact" || pt.kind === "crystal") && (pt.dx || pt.dy)) {
        const backAngle = Math.atan2(-pt.dy, -pt.dx);
        ctx.strokeStyle = pt.kind === "crystal" ? "rgba(186, 230, 253, 0.9)" : "rgba(255, 176, 32, 0.88)";
        ctx.lineWidth = Math.max(1.6, ts * 0.05);
        ctx.beginPath();
        ctx.arc(rx, ry, ts * 0.16, backAngle - 0.85, backAngle + 0.85);
        ctx.stroke();
      }
    });

    // Beam intersection interference nodes
    state.beamIntersections.forEach((pt) => {
      const ix = pt.x * ts;
      const iy = pt.y * ts;
      const pulse = 0.8 + Math.sin(state.time * 8) * 0.2;
      const r = ts * 0.19 * pulse;
      const grad = ctx.createRadialGradient(ix, iy, 1, ix, iy, r * 1.6);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      grad.addColorStop(0.5, "rgba(103, 232, 249, 0.72)");
      grad.addColorStop(1, "rgba(0, 208, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ix, iy, r * 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.4, ts * 0.045);
      ctx.beginPath();
      ctx.arc(ix, iy, r * 0.75, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  ctx.restore();
}

function renderPeriscopeNode(ctx, node, ts) {
  const cx = (node.x + 0.5) * ts;
  const cy = (node.y + 0.5) * ts;
  const hovered = state.hoverNodeId === node.id;
  const shifted = state.lastShiftedIds.includes(node.id);
  const r = ts * 0.38;

  ctx.save();

  // Ambient radial optical halo for emitter & linked prism nodes
  if (node.linked || node.emitter) {
    const glowPulse = isReducedMotionActive() ? 1 : 0.86 + Math.sin(state.time * 4.2 + node.x) * 0.14;
    const haloGrad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.9 * glowPulse);
    haloGrad.addColorStop(0, node.emitter ? "rgba(103, 247, 255, 0.34)" : "rgba(0, 216, 255, 0.24)");
    haloGrad.addColorStop(1, "rgba(0, 216, 255, 0)");
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rotational motion blur trail & calibration ring when rotating
  if (Math.abs(node.rotTrail) > 0.02 || (node.rotAnimProgress || 0) > 0.02) {
    const trailAlpha = Math.min(0.85, Math.max(Math.abs(node.rotTrail), node.rotAnimProgress || 0) * 0.85);
    ctx.strokeStyle = `rgba(0, 216, 255, ${trailAlpha})`;
    ctx.lineWidth = Math.max(2.5, ts * 0.08);
    ctx.beginPath();
    const baseAng = node.visualAngle - Math.PI / 2;
    const sweep = -node.rotTrail * 0.95;
    ctx.arc(cx, cy, r * 1.18, Math.min(baseAng, baseAng + sweep), Math.max(baseAng, baseAng + sweep));
    ctx.stroke();

    if ((node.rotAnimProgress || 0) > 0.02) {
      ctx.strokeStyle = `rgba(224, 248, 255, ${node.rotAnimProgress * 0.55})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (1.26 + (1 - node.rotAnimProgress) * 0.14), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Relay link / unlink transition wave
  if ((node.linkFlash || 0) > 0.02 || (node.unlinkFlash || 0) > 0.02) {
    const isLink = (node.linkFlash || 0) >= (node.unlinkFlash || 0);
    const val = isLink ? node.linkFlash : node.unlinkFlash;
    ctx.strokeStyle = isLink ? `rgba(16, 232, 164, ${val * 0.9})` : `rgba(255, 176, 32, ${val * 0.9})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r * (1.1 + (1 - val) * 0.65), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hover, shift, blocked, or pulse aura
  if (hovered || node.pulse > 0 || shifted || (node.linked && node.blockedImmediately)) {
    ctx.strokeStyle = shifted
      ? "rgba(181, 92, 255, 0.95)"
      : node.linked && node.blockedImmediately
        ? "rgba(255, 176, 32, 0.88)"
        : "rgba(0, 216, 255, 0.88)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r + ts * (0.08 + node.pulse * 0.08), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Animated rotating silver cooling/focus collar ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.time * (node.linked ? 1.2 : 0.3));
  ctx.strokeStyle = node.linked ? "rgba(148, 163, 184, 0.65)" : "rgba(100, 116, 139, 0.35)";
  ctx.lineWidth = 1.6;
  ctx.setLineDash([r * 0.35, r * 0.25]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Machined Dark-Navy & Silver-Bezel Base Housing
  const baseGrad = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 2, cx, cy, r);
  baseGrad.addColorStop(0, "#1c335c");
  baseGrad.addColorStop(1, "#09152b");
  ctx.fillStyle = baseGrad;
  ctx.strokeStyle = node.linked ? "#00d8ff" : "#94a3b8";
  ctx.lineWidth = 2.3;
  ctx.shadowColor = node.linked ? "#00d8ff" : "transparent";
  ctx.shadowBlur = node.linked ? 14 : 0;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating Silver-Cobalt Prism Stalk Barrel
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(node.visualAngle);

  ctx.fillStyle = node.linked ? "#38bdf8" : "#94a3b8";
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.96);
  ctx.lineTo(r * 0.33, -r * 0.22);
  ctx.lineTo(r * 0.24, r * 0.28);
  ctx.lineTo(-r * 0.24, r * 0.28);
  ctx.lineTo(-r * 0.33, -r * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Optical Focusing Lens Tip with specular glint
  ctx.fillStyle = node.linked ? "#e6fbff" : "#cbd5e1";
  ctx.beginPath();
  ctx.arc(0, -r * 0.78, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  if (node.linked) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.arc(-r * 0.04, -r * 0.82, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Central Machined ID Cap (P1..P4)
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#040e22";
  ctx.strokeStyle = node.linked ? "rgba(0, 216, 255, 0.85)" : "rgba(148, 163, 184, 0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = node.emitter ? "#67f7ff" : node.linked ? "#ffffff" : "#cbd5e1";
  ctx.font = `900 ${Math.max(8, Math.floor(ts * 0.23))}px ${getMonoFont()}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(node.id, cx, cy + 0.5);

  // Non-color-only direction & status glyph in High-Contrast mode
  if (isHighContrastActive()) {
    const dirArrow = DIR_VECTORS[node.dir].arrow;
    ctx.fillStyle = "#030916";
    ctx.fillRect(cx - ts * 0.16, cy + r * 0.55, ts * 0.32, ts * 0.22);
    ctx.fillStyle = node.linked ? "#00f5ff" : "#ffd166";
    ctx.font = `900 ${Math.max(8, Math.floor(ts * 0.18))}px ${getMonoFont()}`;
    ctx.fillText(dirArrow, cx, cy + r * 0.66);
  }

  ctx.restore();
}

function getSentryVisionStyle(alertState) {
  if (alertState === "alert") {
    return {
      coneInner: "rgba(255, 176, 32, 0.42)",
      coneOuter: "rgba(255, 176, 32, 0)",
      ringColor: "#ffb020",
      badge: "!"
    };
  }
  if (alertState === "recovery") {
    return {
      coneInner: "rgba(181, 92, 255, 0.34)",
      coneOuter: "rgba(181, 92, 255, 0)",
      ringColor: "#b55cff",
      badge: "?"
    };
  }
  return {
    coneInner: "rgba(255, 59, 92, 0.32)",
    coneOuter: "rgba(255, 59, 92, 0)",
    ringColor: "#ff5c7a",
    badge: ""
  };
}

function renderSentry(ctx, sentry, ts) {
  const bob = isReducedMotionActive() ? 0 : Math.sin(sentry.scanPulse * 1.1) * ts * 0.03;
  const cx = (sentry.x + 0.5) * ts;
  const cy = (sentry.y + 0.5) * ts + bob;
  const r = ts * 0.32;
  const visionStyle = getSentryVisionStyle(sentry.alertState);

  ctx.save();

  // Subtle motion hover trail behind moving robot sentry
  sentry.trail.forEach((pt, idx) => {
    const frac = (idx + 1) / Math.max(1, sentry.trail.length);
    ctx.fillStyle = `rgba(255, 59, 92, ${pt.alpha * 0.22})`;
    ctx.beginPath();
    ctx.arc((pt.x + 0.5) * ts, (pt.y + 0.5) * ts, r * 0.5 * frac, 0, Math.PI * 2);
    ctx.fill();
  });

  // Crimson danger pulse aura
  const aura = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2);
  aura.addColorStop(0, "rgba(255, 59, 92, 0.45)");
  aura.addColorStop(1, "rgba(255, 59, 92, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2, 0, Math.PI * 2);
  ctx.fill();

  // Volumetric Directional Scanner Wedge (colored & styled by alertState)
  const renderAngle = typeof sentry.visualAngle === "number" ? sentry.visualAngle : sentry.angle;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(renderAngle);
  const coneRadius = sentry.alertState === "alert" ? r * 3.1 : r * 2.5;
  const scanGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, coneRadius);
  scanGrad.addColorStop(0, visionStyle.coneInner);
  scanGrad.addColorStop(1, visionStyle.coneOuter);
  ctx.fillStyle = scanGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, coneRadius, -0.52, 0.52);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = visionStyle.ringColor;
  ctx.globalAlpha = sentry.alertState === "patrol" ? 0.32 : 0.65;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, coneRadius * 0.88, -0.5, 0.5);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Articulated silver-gunmetal robot stabilizer fins
  ctx.fillStyle = "#64748b";
  ctx.fillRect(-r * 0.85, -r * 0.82, r * 0.6, r * 0.26);
  ctx.fillRect(-r * 0.85, r * 0.56, r * 0.6, r * 0.26);
  ctx.restore();

  // Rotating outer drone rotor ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.time * 4.8);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.8;
  ctx.setLineDash([r * 0.52, r * 0.35]);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Armored chassis
  const hullGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  hullGrad.addColorStop(0, "#475569");
  hullGrad.addColorStop(1, "#1e1b2e");
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = visionStyle.ringColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing crimson optic sensor eye oriented toward direction of motion
  const eyePulse = 0.82 + Math.sin(sentry.scanPulse) * 0.18;
  const ex = cx + Math.cos(renderAngle) * r * 0.25;
  const ey = cy + Math.sin(renderAngle) * r * 0.25;
  ctx.fillStyle = `rgba(255, 65, 95, ${eyePulse})`;
  ctx.beginPath();
  ctx.arc(ex, ey, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe4e9";
  ctx.beginPath();
  ctx.arc(ex, ey, r * 0.1, 0, Math.PI * 2);
  ctx.fill();

  const glyph = visionStyle.badge || ((sentry.detectFlash || 0) > 0.05 ? "!" : "");
  if (glyph) {
    ctx.fillStyle = visionStyle.ringColor;
    ctx.strokeStyle = "#020816";
    ctx.lineWidth = 2.5;
    ctx.font = `900 ${Math.max(10, Math.floor(ts * 0.28))}px ${getMonoFont()}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.strokeText(glyph, cx, cy - r * 1.15);
    ctx.fillText(glyph, cx, cy - r * 1.15);
  }

  ctx.restore();
}

function getHazardGraceRatio() {
  if (!state.hazardGraceActive || state.hazardGraceTimer <= 0) return 0;
  return Math.max(0, Math.min(1, state.hazardGraceTimer / HAZARD_GRACE_DURATION));
}

function renderPlayer(ctx, ts) {
  // Subtle fading step trails on recently exited tiles
  if (!isReducedMotionActive() && state.stepTrails.length > 0) {
    state.stepTrails.forEach((tr) => {
      const ratio = Math.max(0, tr.life / tr.maxLife);
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${ratio * 0.42})`;
      ctx.lineWidth = Math.max(1.4, ts * 0.045);
      ctx.beginPath();
      ctx.arc((tr.x + 0.5) * ts, (tr.y + 0.5) * ts, ts * (0.14 + (1 - ratio) * 0.14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  // Blocked obstacle tile highlight pulse
  if (state.blockedBump && state.blockedBump.timer > 0) {
    const b = state.blockedBump;
    const alpha = Math.max(0, b.timer / b.duration);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 176, 32, ${alpha * 0.9})`;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(b.x * ts + 2, b.y * ts + 2, ts - 4, ts - 4);
    ctx.restore();
  }

  const strideLift = !isReducedMotionActive() && (state.player.moveBob || 0) > 0
    ? Math.sin(state.player.moveBob * Math.PI) * ts * 0.06
    : 0;
  const cx = (state.player.renderX + 0.5) * ts;
  const cy = (state.player.renderY + 0.5) * ts - strideLift;
  const r = ts * 0.33;

  ctx.save();

  const idleActive = !isReducedMotionActive() && (state.player.idleTime || 0) > 0.5;
  const idleWave = idleActive ? Math.sin((state.player.idleTime || 0) * 2.5) : 0;
  const auraRadius = r * (2.1 + idleWave * 0.14);

  const aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, auraRadius);
  aura.addColorStop(0, "rgba(0, 212, 255, 0.48)");
  aura.addColorStop(1, "rgba(0, 140, 255, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, auraRadius, 0, Math.PI * 2);
  ctx.fill();

  if (state.player.stepGlow > 0) {
    ctx.strokeStyle = `rgba(103, 232, 249, ${state.player.stepGlow * 0.75})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * (1.25 + (1 - state.player.stepGlow) * 0.65), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Silver-cobalt exo-suit armored helmet
  const suitGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 2, cx, cy, r);
  suitGrad.addColorStop(0, "#94a3b8");
  suitGrad.addColorStop(0.55, "#154b8f");
  suitGrad.addColorStop(1, "#071d3f");
  ctx.fillStyle = suitGrad;
  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = 2.4;
  ctx.shadowColor = "#00d0ff";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Facing Cobalt Visor
  const angle = typeof state.player.visualFacing === "number"
    ? state.player.visualFacing
    : state.player.facing * (Math.PI / 2) - Math.PI / 2;
  const vx = cx + Math.cos(angle) * r * 0.42;
  const vy = cy + Math.sin(angle) * r * 0.42;
  ctx.fillStyle = "#e0fbff";
  ctx.beginPath();
  ctx.arc(vx, vy, r * 0.27, 0, Math.PI * 2);
  ctx.fill();

  // Hazard grace countdown ring when standing on unstabilized hazard
  if (state.hazardGraceActive && state.hazardGraceTimer > 0) {
    const ratio = getHazardGraceRatio();
    const ringRadius = r * 1.48;
    const ringColor = state.hazardGraceTimer <= 1.0 ? "#ff3b5c" : "#ffb020";

    ctx.strokeStyle = "rgba(255, 59, 92, 0.28)";
    ctx.lineWidth = Math.max(2.5, ts * 0.075);
    ctx.beginPath();
    ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = ringColor;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(
      cx,
      cy,
      ringRadius,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * ratio
    );
    ctx.stroke();

    ctx.fillStyle = "#ffe4e9";
    ctx.strokeStyle = "#020816";
    ctx.lineWidth = 3;
    ctx.font = `900 ${Math.max(8, Math.floor(ts * 0.22))}px ${getMonoFont()}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    const label = `${state.hazardGraceTimer.toFixed(1)}s`;
    ctx.strokeText(label, cx, cy - ringRadius - 2);
    ctx.fillText(label, cx, cy - ringRadius - 2);
  }

  ctx.restore();
}

function renderFX(ctx, ts) {
  state.fxParticles.forEach((p) => {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x * ts, p.y * ts, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  state.floatingTexts.forEach((ft) => {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ft.color;
    ctx.strokeStyle = "#020816";
    ctx.lineWidth = 3;
    ctx.font = `900 ${Math.max(11, Math.floor(ts * 0.28))}px ${getMonoFont()}`;
    ctx.textAlign = "center";
    ctx.strokeText(ft.text, ft.x * ts, ft.y * ts);
    ctx.fillText(ft.text, ft.x * ts, ft.y * ts);
    ctx.restore();
  });
}

function getMonoFont() {
  return '"Cascadia Code", "Consolas", ui-monospace, monospace';
}

// ----------------------------------------------------------------------------
// BOOTSTRAP & NODE.JS TEST EXPORTS
// ----------------------------------------------------------------------------
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initGame);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    STORAGE_KEY,
    SAVE_SCHEMA_VERSION,
    createDefaultProgress,
    sanitizeCompletedRecords,
    validateSaveData,
    migrateSaveData,
    exportSettingsJson,
    importSettingsJson,
    exportProgressJson,
    importProgressJson,
    handleSaveImportInput,
    HAZARD_GRACE_DURATION,
    DIR_VECTORS,
    TILE_WALL,
    TILE_CRYSTAL,
    TILE_FLOOR,
    TILE_HAZARD,
    TILE_MATCH,
    TILE_MIRROR_FWD,
    TILE_MIRROR_BACK,
    TILE_START,
    TILE_EXIT,
    TILE_RECEPTOR,
    TILE_PERISCOPE,
    LEVELS,
    state,
    dom,
    AudioEngine,
    loadProgress,
    saveProgress,
    clampVolume,
    setMasterVolume,
    isReducedMotionActive,
    getAnimationIntensity,
    getAnimationScale,
    setAnimationIntensity,
    areEnvironmentalParticlesEnabled,
    isHighContrastActive,
    applyAccessibilityPreferences,
    getColorblindTileOverlay,
    applyAccessibilityPreferences,
    formatElapsedTime,
    formatStarRating,
    calculateEfficiencyStars,
    computeAggregateStats,
    buildLevelCardModel,
    getPrimaryStartLabel,
    showToast,
    formatProgressSummary,
    loadLevel,
    movePlayer,
    validatePuzzleState,
    getReceptorGuidance,
    getLockedExitMessage,
    isTileWalkable,
    manageMoveBudget,
    saveCheckpoint,
    recoverFromCheckpoint,
    pushUndoSnapshot,
    validateUndoSnapshot,
    undoLastAction,
    normalizeDirection,
    setPrismDirection,
    rotatePrism,
    stepPrismAnimations,
    stepPlayerAnimations,
    stepTileTransitions,
    calculatePeriscopeBeams,
    findBeamIntersections,
    traceBeamFromNode,
    traceRayFromGrid,
    computePreviewBeamSegments,
    updateEnemyPatrols,
    stepSentryAnimations,
    hasTileLineOfSight,
    isPlayerInSentryVision,
    updateSentryAlertState,
    getSentryVisionStyle,
    pointToSegmentDistance,
    checkSentryCollision,
    checkCollisions,
    getHazardVisualState,
    getHazardIndicatorConfig,
    getHazardPulse,
    getHazardGraceRatio,
    getTremorStatusInfo,
    updateMagneticTremors,
    triggerMagneticTremor,
    updateLaserDisruptions,
    completeLevel,
    triggerVictorySequence,
    triggerGameOverSequence,
    triggerGameOver,
    shouldConfirmRestart,
    resetAllProgress,
    openConfirmDialog,
    requestRestartWithConfirmation,
    restartLevel,
    clearLevelTransition,
    setLoadingState,
    playLevelTransition,
    togglePause,
    toggleTouchRotateDir,
    syncTouchControlsVisibility,
    autoPauseForBackground,
    handleVisibilityChange,
    handleWindowBlur,
    toggleSound,
    isAnyModalOpen,
    openModal,
    closeModal,
    getPauseSummaryData,
    getKeyboardShortcutList,
    toggleShortcutsModal,
    trapModalTabFocus,
    handleKeyDown,
    navigateBackFromMenuScreen,
    showScreen,
    announceStatus,
    triggerVisualCue,
    syncSoundUI,
    syncSettingsUI,
    handleViewportResize,
    isCompactMobileDevice,
    getEffectiveDpr,
    computeCanvasLayout,
    renderBackgroundDepth,
    renderTile,
    renderPeriscopeNode,
    emitBeamPathParticles,
    updateHUD
  };
}
