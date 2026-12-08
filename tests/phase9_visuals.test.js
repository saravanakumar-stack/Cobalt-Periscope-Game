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
