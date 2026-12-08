const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../script.js");

const VALID_TILES = new Set([
  game.TILE_WALL,
  game.TILE_CRYSTAL,
  game.TILE_FLOOR,
  game.TILE_HAZARD,
  game.TILE_MATCH,
  game.TILE_MIRROR_FWD,
  game.TILE_MIRROR_BACK,
  game.TILE_START,
  game.TILE_EXIT,
  game.TILE_RECEPTOR,
  game.TILE_PERISCOPE
]);

test("LEVELS contains the 3 expected sectors with valid metadata", () => {
  assert.equal(game.LEVELS.length, 3);
  const seenIds = new Set();

  game.LEVELS.forEach((lvl, idx) => {
    assert.equal(lvl.id, idx + 1);
    assert.ok(!seenIds.has(lvl.id));
    seenIds.add(lvl.id);

    assert.equal(typeof lvl.code, "string");
    assert.equal(typeof lvl.name, "string");
    assert.equal(typeof lvl.difficulty, "string");
    assert.ok(lvl.moveBudget > 0, `Level ${lvl.id} moveBudget must be positive`);
    assert.ok(Array.isArray(lvl.map) && lvl.map.length >= 5);
    assert.ok(Array.isArray(lvl.periscopes) && lvl.periscopes.length >= 1);
    assert.ok(Array.isArray(lvl.sentries));
    assert.equal(typeof lvl.tremorConfig.enabled, "boolean");
    assert.equal(typeof lvl.disruptionConfig.enabled, "boolean");
  });
});

test("Each level map has valid rectangular geometry, tiles, periscopes, and sentries", () => {
  game.LEVELS.forEach((lvl, idx) => {
    const rows = lvl.map.length;
    const cols = lvl.map[0].length;
    let startCount = 0;
    let exitCount = 0;
    let receptorCount = 0;
    let mapPeriscopeCount = 0;

    for (let y = 0; y < rows; y++) {
      assert.equal(lvl.map[y].length, cols, `Level ${lvl.id} row ${y} width mismatch`);
      for (let x = 0; x < cols; x++) {
        const ch = lvl.map[y][x];
        assert.ok(VALID_TILES.has(ch), `Invalid tile '${ch}' at (${x},${y}) in Level ${lvl.id}`);
        if (ch === game.TILE_START) startCount++;
        if (ch === game.TILE_EXIT) exitCount++;
        if (ch === game.TILE_RECEPTOR) receptorCount++;
        if (ch === game.TILE_PERISCOPE) mapPeriscopeCount++;
      }
    }

    assert.equal(startCount, 1, `Level ${lvl.id} must have exactly 1 Start tile`);
    assert.equal(exitCount, 1, `Level ${lvl.id} must have exactly 1 Exit tile`);
    if (lvl.requiresReceptor) {
      assert.equal(receptorCount, 1, `Level ${lvl.id} requires 1 Receptor tile`);
    }

    // Periscope checks
    assert.equal(lvl.periscopes.length, mapPeriscopeCount, `Level ${lvl.id} periscope count mismatch`);
    const pIds = new Set();
    let emitterCount = 0;
    lvl.periscopes.forEach((p) => {
      assert.ok(!pIds.has(p.id), `Duplicate periscope ID ${p.id} in Level ${lvl.id}`);
      pIds.add(p.id);
      assert.ok(p.x >= 0 && p.x < cols && p.y >= 0 && p.y < rows);
      assert.equal(lvl.map[p.y][p.x], game.TILE_PERISCOPE, `Periscope ${p.id} not on 'P' tile`);
      assert.ok([0, 1, 2, 3].includes(p.dir), `Invalid periscope dir ${p.dir}`);
      if (p.emitter) emitterCount++;
    });
    assert.ok(emitterCount >= 1, `Level ${lvl.id} must have at least 1 emitter periscope`);

    // Sentry checks using loadLevel for walkability
    game.loadLevel(idx);
    const sIds = new Set();
    lvl.sentries.forEach((s) => {
      assert.ok(!sIds.has(s.id), `Duplicate sentry ID ${s.id} in Level ${lvl.id}`);
      sIds.add(s.id);
      assert.ok(s.speed > 0, `Sentry ${s.id} speed must be positive`);
      assert.ok(Array.isArray(s.waypoints) && s.waypoints.length >= 2);
      s.waypoints.forEach(([wx, wy]) => {
        assert.ok(game.isTileWalkable(wx, wy), `Sentry ${s.id} waypoint (${wx},${wy}) in Level ${lvl.id} is not walkable`);
      });
    });
  });
});

test("Each level is solvable within its moveBudget by aligning prisms", () => {
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0]
  ];

  game.LEVELS.forEach((lvl, idx) => {
    game.loadLevel(idx);
    const n = game.state.periscopes.length;
    const totalConfigs = Math.pow(4, n);
    let solvable = false;

    for (let cfg = 0; cfg < totalConfigs; cfg++) {
      let rem = cfg;
      for (let i = 0; i < n; i++) {
        game.state.periscopes[i].dir = rem % 4;
        rem = Math.floor(rem / 4);
      }
      game.calculatePeriscopeBeams();
      if (lvl.requiresReceptor && !game.state.receptorPowered) continue;

      // Shortest-path search ignoring sentry timing, tracking net step cost with illuminated M refunds
      // Since M tiles refund once, track visited (x, y, usedMask) using shortest distance
      const matchTiles = [];
      const matchIndex = new Map();
      for (let y = 0; y < game.state.rows; y++) {
        for (let x = 0; x < game.state.cols; x++) {
          if (game.state.grid[y][x] === game.TILE_MATCH && game.state.illuminatedTiles.has(`${x},${y}`)) {
            matchIndex.set(`${x},${y}`, matchTiles.length);
            matchTiles.push(`${x},${y}`);
          }
        }
      }

      const startKey = `${game.state.startPos.x},${game.state.startPos.y},0`;
      const bestCost = new Map([[startKey, 0]]);
      const queue = [{ x: game.state.startPos.x, y: game.state.startPos.y, mask: 0, cost: 0 }];

      while (queue.length > 0) {
        // Simple min-cost pop (small state space)
        queue.sort((a, b) => a.cost - b.cost);
        const cur = queue.shift();
        if (cur.cost > lvl.moveBudget) continue;
        if (cur.x === game.state.exitPos.x && cur.y === game.state.exitPos.y) {
          solvable = true;
          break;
        }

        for (const [dx, dy] of dirs) {
          const nx = cur.x + dx;
          const ny = cur.y + dy;
          if (!game.isTileWalkable(nx, ny)) continue;
          const tile = game.state.grid[ny][nx];
          const lit = game.state.illuminatedTiles.has(`${nx},${ny}`);
          if (tile === game.TILE_HAZARD && !lit) continue;

          let nextCost = cur.cost + 1;
          let nextMask = cur.mask;
          if (tile === game.TILE_MATCH && lit) {
            const mIdx = matchIndex.get(`${nx},${ny}`);
            if (mIdx !== undefined && mIdx < 20 && (cur.mask & (1 << mIdx)) === 0) {
              nextMask |= 1 << mIdx;
              nextCost -= 1;
            }
          }

          if (nextCost <= lvl.moveBudget) {
            const stateKey = `${nx},${ny},${nextMask}`;
            if (!bestCost.has(stateKey) || nextCost < bestCost.get(stateKey)) {
              bestCost.set(stateKey, nextCost);
              queue.push({ x: nx, y: ny, mask: nextMask, cost: nextCost });
            }
          }
        }
      }
      if (solvable) break;
    }

    assert.ok(solvable, `Level ${lvl.id} (${lvl.name}) must have a valid prism configuration solvable within ${lvl.moveBudget} moves`);
  });
});
