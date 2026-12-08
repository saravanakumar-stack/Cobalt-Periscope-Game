const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

function setupCustomBoard(mapLines, periscopes, opts = {}) {
  game.state.screen = "game";
  game.state.paused = false;
  game.state.ended = false;
  game.state.laserDisrupted = Boolean(opts.laserDisrupted);
  game.state.level = {
    id: 99,
    code: "TEST",
    name: "OPTICS TEST",
    moveBudget: 20,
    requiresReceptor: Boolean(opts.requiresReceptor),
    tremorConfig: { enabled: false },
    disruptionConfig: { enabled: false }
  };
  game.state.rows = mapLines.length;
  game.state.cols = mapLines[0].length;
  game.state.grid = mapLines.map((r) => r.split(""));
  game.state.player = { x: 1, y: 1, renderX: 1, renderY: 1, facing: 1, stepGlow: 0 };
  game.state.periscopes = periscopes.map((p) => ({
    id: p.id,
    x: p.x,
    y: p.y,
    dir: p.dir,
    visualAngle: p.dir * (Math.PI / 2),
    rotTrail: 0,
    emitter: Boolean(p.emitter),
    linked: Boolean(p.emitter),
    pulse: 0
  }));
  game.state.lastShiftedIds = [];
  game.state.prismRotations = 0;
  game.state.fxParticles = [];
  game.state.hazardGraceActive = false;
  game.state.hazardGraceTimer = 0;
  game.calculatePeriscopeBeams();
}

test("DIR_VECTORS defines cardinal directions in clockwise order", () => {
  assert.deepEqual(
    game.DIR_VECTORS.map((d) => [d.dx, d.dy, d.name]),
    [
      [0, -1, "UP"],
      [1, 0, "RIGHT"],
      [0, 1, "DOWN"],
      [-1, 0, "LEFT"]
    ]
  );
});

test("rotatePrism rotates clockwise and counterclockwise with wraparound", () => {
  setupCustomBoard(
    [
      "#####",
      "#P..#",
      "#####"
    ],
    [{ id: "P1", x: 1, y: 1, dir: 0, emitter: true }]
  );

  game.rotatePrism("P1", 1);
  assert.equal(game.state.periscopes[0].dir, 1);
  game.rotatePrism("P1", -1);
  assert.equal(game.state.periscopes[0].dir, 0);
  game.rotatePrism("P1", -1);
  assert.equal(game.state.periscopes[0].dir, 3);
  assert.equal(game.state.prismRotations, 3);
});

test("Straight beam illuminates tiles and terminates on walls and crystals", () => {
  setupCustomBoard(
    [
      "#######",
      "#P.HMC#",
      "#######"
    ],
    [{ id: "P1", x: 1, y: 1, dir: 1, emitter: true }]
  );

  assert.ok(game.state.illuminatedTiles.has("2,1"));
  assert.ok(game.state.illuminatedTiles.has("3,1"));
  assert.ok(game.state.illuminatedTiles.has("4,1"));
  assert.ok(!game.state.illuminatedTiles.has("5,1"));
  assert.equal(game.state.beamSegments.length, 1);
  assert.equal(game.state.beamReflections[0].kind, "crystal");
});

test("45-degree crystal reflectors (/ and \\) deflect beams accurately", () => {
  // P1 shoots RIGHT -> hits '\' at (3,1) -> turns DOWN -> hits '/' at (3,3) -> turns LEFT -> hits '#' at (0,3)
  setupCustomBoard(
    [
      "######",
      "#P.\\.#",
      "#..H.#",
      "#..//#",
      "######"
    ],
    [{ id: "P1", x: 1, y: 1, dir: 1, emitter: true }]
  );

  // Wait: row 3 has '/' at x=3,4 -> (3,3) is '/' deflecting DOWN (0,1) -> (-1, 0) LEFT
  assert.ok(game.state.illuminatedTiles.has("2,1"));
  assert.ok(game.state.illuminatedTiles.has("3,2"));
  assert.ok(game.state.illuminatedTiles.has("2,3"));
  assert.ok(game.state.illuminatedTiles.has("1,3"));
  assert.equal(
    game.state.beamReflections.filter((r) => r.kind === "mirror").length,
    2
  );
});

test("Periscope relay nodes chain beams and energize Exit Receptor [R]", () => {
  setupCustomBoard(
    [
      "#######",
      "#P..P.#",
      "#.....#",
      "#...R.#",
      "#######"
    ],
    [
      { id: "P1", x: 1, y: 1, dir: 1, emitter: true },
      { id: "P2", x: 4, y: 1, dir: 0, emitter: false } // Initially pointing UP, not toward R
    ],
    { requiresReceptor: true }
  );

  assert.equal(game.state.periscopes[1].linked, true);
  assert.equal(game.state.receptorPowered, false);

  // Rotate P2 twice to point DOWN toward R at (4,3)
  game.rotatePrism("P2", 1);
  game.rotatePrism("P2", 1);
  assert.equal(game.state.receptorPowered, true);
  assert.ok(game.state.illuminatedTiles.has("4,2"));
});

test("Unlinked periscopes do not emit beams on their own", () => {
  setupCustomBoard(
    [
      "######",
      "#P..P#",
      "#..H.#",
      "######"
    ],
    [
      { id: "P1", x: 1, y: 1, dir: 2, emitter: true }, // Points DOWN, away from P2
      { id: "P2", x: 4, y: 1, dir: 3, emitter: false }
    ]
  );

  assert.equal(game.state.periscopes[1].linked, false);
  assert.ok(!game.state.illuminatedTiles.has("3,1"));
});

test("Beam loop guard prevents infinite bouncing between reflectors", () => {
  // P1 shoots RIGHT into '/', bounces DOWN into '\' etc., or hits a cyclic mirror loop
  setupCustomBoard(
    [
      "######",
      "#P\\/##",
      "#./\\.#",
      "######"
    ],
    [{ id: "P1", x: 1, y: 1, dir: 1, emitter: true }]
  );

  // Should terminate cleanly without hanging
  assert.ok(game.state.beamSegments.length >= 1);
});

test("Beam terminates cleanly at open grid boundary without wall", () => {
  setupCustomBoard(
    [
      ".P...",
      "....."
    ],
    [{ id: "P1", x: 1, y: 0, dir: 1, emitter: true }]
  );

  assert.ok(game.state.illuminatedTiles.has("2,0"));
  assert.ok(game.state.illuminatedTiles.has("4,0"));
  assert.equal(game.state.beamSegments.length, 1);
});

test("computePreviewBeamSegments predicts rotated mirror path without mutating game state", () => {
  setupCustomBoard(
    [
      "######",
      "#P.\\.#",
      "#..H.#",
      "#..R.#",
      "######"
    ],
    [{ id: "P1", x: 1, y: 1, dir: 0, emitter: true }],
    { requiresReceptor: true }
  );

  // Currently P1 points UP -> hits wall, receptor is false, (3,2) is unlit
  assert.equal(game.state.receptorPowered, false);
  assert.equal(game.state.illuminatedTiles.has("3,2"), false);

  const preview = game.computePreviewBeamSegments("P1", 1); // Next dir = RIGHT (1)
  assert.equal(preview.nextDir, 1);
  assert.equal(preview.segments.length, 2); // P1 -> '\' -> R
  assert.equal(preview.reflections.some((r) => r.kind === "mirror"), true);
  assert.equal(preview.reflections.some((r) => r.kind === "receptor"), true);

  // Live state must remain completely untouched
  assert.equal(game.state.periscopes[0].dir, 0);
  assert.equal(game.state.receptorPowered, false);
  assert.equal(game.state.illuminatedTiles.has("3,2"), false);
});
