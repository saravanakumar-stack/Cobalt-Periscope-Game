const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

function createMockCtx() {
  const calls = [];
  const noop = () => {};
  const grad = { addColorStop: noop };
  return {
    calls,
    save: noop,
    restore: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    clip: noop,
    stroke: () => calls.push("stroke"),
    fill: () => calls.push("fill"),
    fillRect: () => calls.push("fillRect"),
    strokeRect: () => calls.push("strokeRect"),
    strokeText: noop,
    fillText: noop,
    translate: noop,
    rotate: noop,
    setLineDash: noop,
    createRadialGradient: () => grad,
    createLinearGradient: () => grad
  };
}

test("Task 59: renderBackgroundDepth draws layered subterranean depth without throwing", () => {
  const ctx = createMockCtx();
  game.renderBackgroundDepth(ctx, 800, 600, 48);
  assert.ok(ctx.calls.includes("fillRect"));
  assert.ok(ctx.calls.includes("stroke"));
});

test("Task 60: Environmental particles toggle persists and respects reducedMotion", () => {
  game.state.progress.particlesOn = true;
  game.state.progress.reducedMotion = false;
  assert.equal(game.areEnvironmentalParticlesEnabled(), true);

  game.state.progress.reducedMotion = true;
  assert.equal(game.areEnvironmentalParticlesEnabled(), false);

  game.state.progress.reducedMotion = false;
  game.state.progress.particlesOn = false;
  assert.equal(game.areEnvironmentalParticlesEnabled(), false);
  game.state.progress.particlesOn = true;
});

test("Task 61: renderPeriscopeNode renders emitter, linked, and unlinked prism glow layers safely", () => {
  const ctx = createMockCtx();
  game.state.screen = "game";
  game.loadLevel(0);
  game.state.periscopes.forEach((node) => {
    game.renderPeriscopeNode(ctx, node, 48);
  });
  assert.ok(ctx.calls.includes("fill"));
  assert.ok(ctx.calls.includes("stroke"));
});

test("Task 62: emitBeamPathParticles emits bounded ionized particles along active beams", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  game.setPrismDirection("P1", 1);
  game.state.fxParticles = [];
  game.state.progress.particlesOn = true;
  game.state.progress.reducedMotion = false;

  const spawned = game.emitBeamPathParticles(1.1);
  assert.equal(spawned, 1);
  assert.equal(game.state.fxParticles.length, 1);

  // Disabled during disruption or reduced motion
  game.state.laserDisrupted = true;
  assert.equal(game.emitBeamPathParticles(1.1), 0);
  game.state.laserDisrupted = false;
});

test("Task 63: renderTile draws active and inactive receptor glow rings safely", () => {
  const ctx = createMockCtx();
  game.state.screen = "game";
  game.loadLevel(1); // Level 2 has Receptor [R] at (12,3)
  const rPos = game.state.receptorPos;
  assert.ok(rPos);

  game.renderTile(ctx, rPos.x, rPos.y, 48); // Inactive
  game.setPrismDirection("P1", 1);
  game.setPrismDirection("P2", 1);
  game.setPrismDirection("P3", 0);
  game.renderTile(ctx, rPos.x, rPos.y, 48); // Active
  assert.ok(ctx.calls.includes("fill"));
  assert.ok(ctx.calls.includes("stroke"));
});

test("Task 64: stepTileTransitions smoothly interpolates tile illumination blend and snaps under reduced motion", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  game.state.progress.reducedMotion = false;
  assert.equal(game.state.tileTransitions.get("4,2"), 0);

  game.setPrismDirection("P1", 1); // Illuminate (4,2)
  game.stepTileTransitions(0.04);
  const mid = game.state.tileTransitions.get("4,2");
  assert.ok(mid > 0 && mid < 1);

  game.state.progress.reducedMotion = true;
  game.stepTileTransitions(0.016);
  assert.equal(game.state.tileTransitions.get("4,2"), 1);
  game.state.progress.reducedMotion = false;
});

test("Task 65: getHazardPulse stays bounded and stabilizes under reducedMotion and highContrast", () => {
  game.state.progress.reducedMotion = false;
  game.state.progress.highContrast = false;
  for (let t = 0; t < 5; t += 0.25) {
    const p = game.getHazardPulse(2, true, t);
    assert.ok(p >= 0.3 && p <= 1.0);
  }
  game.state.progress.reducedMotion = true;
  assert.equal(game.getHazardPulse(2, true, 0), game.getHazardPulse(2, true, 1.3));
  game.state.progress.reducedMotion = false;
});

test("Task 66: stepSentryAnimations smoothly interpolates sentry visualAngle on turnarounds", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  game.state.progress.reducedMotion = false;
  const s = game.state.sentries[0];
  s.visualAngle = 0;
  s.angle = Math.PI / 2;

  game.stepSentryAnimations(s, 0.05);
  assert.ok(s.visualAngle > 0 && s.visualAngle < Math.PI / 2);

  game.state.progress.reducedMotion = true;
  game.stepSentryAnimations(s, 0.016);
  assert.equal(s.visualAngle, Math.PI / 2);
  game.state.progress.reducedMotion = false;
});

test("Task 67: triggerVictorySequence spawns celebratory bursts and floating banner while respecting reducedMotion", () => {
  game.state.screen = "game";
  game.loadLevel(2);
  game.state.fxParticles = [];
  game.state.floatingTexts = [];
  game.state.progress.reducedMotion = false;

  game.triggerVictorySequence(true);
  assert.ok(game.state.fxParticles.length >= 50);
  assert.equal(game.state.floatingTexts[0].text, "CORE MASTERED!");

  game.state.fxParticles = [];
  game.state.progress.reducedMotion = true;
  game.triggerVictorySequence(false);
  assert.equal(game.state.fxParticles.length, 0);
  game.state.progress.reducedMotion = false;
});

test("Task 68: triggerGameOverSequence sets damageFlash, spawns SIGNAL LOST text, and respects reducedMotion", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  game.state.fxParticles = [];
  game.state.floatingTexts = [];
  game.state.progress.reducedMotion = false;

  game.triggerGameOverSequence();
  assert.equal(game.state.damageFlash, 1);
  assert.ok(game.state.fxParticles.length > 0);
  assert.equal(game.state.floatingTexts[0].text, "SIGNAL LOST");

  game.state.fxParticles = [];
  game.state.progress.reducedMotion = true;
  game.triggerGameOverSequence();
  assert.equal(game.state.fxParticles.length, 0);
  game.state.progress.reducedMotion = false;
});
