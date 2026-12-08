const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

test("Task 29: normalizeDirection and multi-directional prism rotation/selection validate all orientations", () => {
  assert.equal(game.normalizeDirection(0), 0);
  assert.equal(game.normalizeDirection(-1), 3);
  assert.equal(game.normalizeDirection(5), 1);
  assert.equal(game.normalizeDirection(1.5), null);
  assert.equal(game.normalizeDirection(NaN), null);

  game.state.screen = "game";
  game.loadLevel(0);
  const p1 = game.state.periscopes[0];
  p1.dir = 0;

  // 180-degree flip via delta=2
  assert.equal(game.rotatePrism("P1", 2), true);
  assert.equal(p1.dir, 2);

  // Multi-step negative rotation via delta=-3
  assert.equal(game.rotatePrism("P1", -3), true);
  assert.equal(p1.dir, 3);

  // Direct cardinal selection
  assert.equal(game.setPrismDirection("P1", 1), true);
  assert.equal(p1.dir, 1);

  // No-op or invalid inputs return false cleanly
  assert.equal(game.setPrismDirection("P1", 1), false);
  assert.equal(game.setPrismDirection("P1", "invalid"), false);
  assert.equal(game.rotatePrism("UNKNOWN", 1), false);
  assert.equal(game.rotatePrism("P1", 4), false);
});

test("Task 30: stepPrismAnimations smoothly animates visualAngle without altering beam state", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  game.state.progress.reducedMotion = false;
  const p1 = game.state.periscopes[0];
  p1.dir = 0;
  p1.visualAngle = 0;

  game.rotatePrism("P1", 1); // target dir = 1 (PI/2)
  const segmentsBefore = game.state.beamSegments.map((s) => ({ ...s }));
  const litBefore = new Set(game.state.illuminatedTiles);

  game.stepPrismAnimations(0.05);
  assert.ok(p1.visualAngle > 0 && p1.visualAngle < Math.PI / 2);
  assert.equal(p1.dir, 1);
  assert.deepEqual(game.state.beamSegments, segmentsBefore);
  assert.deepEqual(game.state.illuminatedTiles, litBefore);

  // Under reduced motion, snaps immediately
  game.state.progress.reducedMotion = true;
  game.stepPrismAnimations(0.016);
  assert.ok(Math.abs(p1.visualAngle - Math.PI / 2) < 0.0001);
  assert.equal(p1.rotAnimProgress, 0);
  game.state.progress.reducedMotion = false;
});

test("Task 31: findBeamIntersections detects perpendicular crossing beams and ignores parallel lines", () => {
  const pts = game.findBeamIntersections([
    { x1: 1.5, y1: 3.5, x2: 7.5, y2: 3.5 },
    { x1: 4.5, y1: 1.5, x2: 4.5, y2: 6.5 },
    { x1: 1.5, y1: 2.5, x2: 7.5, y2: 2.5 }, // crosses vertical at (4.5, 2.5)
    { x1: 9.5, y1: 1.5, x2: 9.5, y2: 2.0 }  // disjoint
  ]);
  assert.equal(pts.length, 2);
  assert.deepEqual(pts[0], { x: 4.5, y: 3.5 });
  assert.deepEqual(pts[1], { x: 4.5, y: 2.5 });
});

test("Task 32: Beam segments distinguish base, relay-linked, and receptor-powered states", () => {
  game.state.screen = "game";
  game.loadLevel(1); // Level 2 has P1->P2->P3->R
  // Initially P1 points DOWN into wall -> powerLevel 1, powered false
  assert.equal(game.state.beamSegments[0].powered, false);
  assert.equal(game.state.beamSegments[0].powerLevel, 1);

  // Align P1 RIGHT -> hits '\' -> P2 -> RIGHT -> P3 -> UP -> R
  game.setPrismDirection("P1", 1);
  game.setPrismDirection("P2", 1);
  game.setPrismDirection("P3", 0);
  const p3Seg = game.state.beamSegments.find((s) => s.sourceId === "P3");
  assert.ok(p3Seg);
  assert.equal(p3Seg.powered, true);
  assert.equal(p3Seg.powerLevel, 3);
});

test("Task 33: Beam blocker reflections capture obstacle metadata and immediate wall blocks", () => {
  game.state.screen = "game";
  game.loadLevel(0); // Level 1 P1 at (1,2) facing UP (0) into '#' at (1,0) via (1,1)='.'
  assert.equal(game.state.periscopes[0].blockedImmediately, false);
  const firstRef = game.state.beamReflections[0];
  assert.equal(firstRef.kind, "impact");
  assert.equal(firstRef.blockerTile, game.TILE_WALL);
  assert.equal(firstRef.dy, -1);

  // Aim P1 LEFT into '#' at (0,2) -> immediate distance 0 block
  game.setPrismDirection("P1", 3);
  assert.equal(game.state.periscopes[0].blockedImmediately, true);
  assert.equal(game.state.beamReflections[0].distance, 0);
});

test("Task 34: Relay nodes trigger linkFlash and unlinkFlash on beam acquisition and loss", () => {
  game.state.screen = "game";
  game.loadLevel(0); // Level 1: P1(1,2) -> P2(7,2)
  const p2 = game.state.periscopes[1];
  assert.equal(p2.linked, false);
  assert.equal(p2.linkFlash, 0);

  // Rotate P1 RIGHT (dir 1) to link P2
  game.setPrismDirection("P1", 1);
  assert.equal(p2.linked, true);
  assert.equal(p2.linkFlash, 1);

  // Rotate P1 DOWN (dir 2) to unlink P2
  game.setPrismDirection("P1", 2);
  assert.equal(p2.linked, false);
  assert.equal(p2.unlinkFlash, 1);
});

test("Task 35: Receptor activation triggers receptorActivationAnim and decays via stepPrismAnimations", () => {
  game.state.screen = "game";
  game.loadLevel(1); // Level 2 requires Receptor [R]
  assert.equal(game.state.receptorActivationAnim, 0);

  // Align P1->P2->P3->R
  game.setPrismDirection("P1", 1);
  game.setPrismDirection("P2", 1);
  game.setPrismDirection("P3", 0);
  assert.equal(game.state.receptorPowered, true);
  assert.equal(game.state.receptorActivationAnim, 1);

  game.stepPrismAnimations(0.25);
  assert.ok(game.state.receptorActivationAnim < 1 && game.state.receptorActivationAnim > 0);
});

test("Task 36: getReceptorGuidance explains broken relays, final aim, disruption, and powered states", () => {
  game.state.screen = "game";
  game.loadLevel(0); // Level 1 does not require receptor
  assert.equal(game.getReceptorGuidance().status, "not_required");

  game.loadLevel(1); // Level 2 requires receptor
  // Initially P1 points DOWN -> P2 & P3 unlinked
  const g1 = game.getReceptorGuidance();
  assert.equal(g1.status, "relay_broken");
  assert.deepEqual(g1.unlinkedNodes, ["P2", "P3"]);

  // Link P1->P2->P3 without aiming P3 at R
  game.setPrismDirection("P1", 1);
  game.setPrismDirection("P2", 1);
  game.setPrismDirection("P3", 2);
  const g2 = game.getReceptorGuidance();
  assert.equal(g2.status, "final_aim");
  assert.match(g2.reason, /P3/);

  // Aim P3 UP onto R
  game.setPrismDirection("P3", 0);
  assert.equal(game.getReceptorGuidance().status, "powered");
});

test("Task 37: validatePuzzleState detects and optionally repairs inconsistent puzzle states", () => {
  game.state.screen = "game";
  game.loadLevel(1);
  assert.equal(game.validatePuzzleState().valid, true);

  // Inject anomalies
  game.state.player.x = 0;
  game.state.player.y = 0; // Wall
  game.state.periscopes[0].dir = 99;
  game.state.remainingMoves = -3;
  game.state.laserDisrupted = true;
  game.state.receptorPowered = true;

  const check = game.validatePuzzleState(false);
  assert.equal(check.valid, false);
  assert.ok(check.issues.length >= 4);

  // Repair restores valid state
  game.validatePuzzleState(true);
  assert.equal(game.validatePuzzleState(false).valid, true);
});

test("Task 38: restartLevel clears transient puzzle/FX state while preserving player progress and settings", () => {
  game.state.progress.unlockedLevel = 2;
  game.state.progress.completed = { 1: { bestMovesLeft: 12, bestRefunds: 2, bestTime: 22.5, bestStars: 3 } };
  game.state.progress.highContrast = true;

  game.state.screen = "game";
  game.loadLevel(0);
  game.rotatePrism("P1", 1);
  game.movePlayer(1, 0);
  game.state.hoverNodeId = "P1";
  game.state.receptorActivationAnim = 0.8;
  game.state.lastShiftedIds = ["P1"];

  game.restartLevel();
  assert.equal(game.state.hoverNodeId, null);
  assert.equal(game.state.receptorActivationAnim, 0);
  assert.deepEqual(game.state.lastShiftedIds, []);
  assert.equal(game.validatePuzzleState(false).valid, true);

  // Saved progress & settings remain intact
  assert.equal(game.state.progress.unlockedLevel, 2);
  assert.equal(game.state.progress.completed[1].bestStars, 3);
  assert.equal(game.state.progress.highContrast, true);
  game.state.progress.highContrast = false;
});
