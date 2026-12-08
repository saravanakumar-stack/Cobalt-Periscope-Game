const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const game = require("../script.js");

function findOptimalSolution(levelIndex) {
  game.loadLevel(levelIndex);
  const lvl = game.LEVELS[levelIndex];
  const n = game.state.periscopes.length;
  const totalConfigs = Math.pow(4, n);
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0]
  ];

  for (let cfg = 0; cfg < totalConfigs; cfg++) {
    const targetDirs = [];
    let rem = cfg;
    for (let i = 0; i < n; i++) {
      targetDirs.push(rem % 4);
      game.state.periscopes[i].dir = rem % 4;
      rem = Math.floor(rem / 4);
    }
    game.calculatePeriscopeBeams();
    if (lvl.requiresReceptor && !game.state.receptorPowered) continue;

    const matchIndex = new Map();
    let mCount = 0;
    for (let y = 0; y < game.state.rows; y++) {
      for (let x = 0; x < game.state.cols; x++) {
        if (game.state.grid[y][x] === game.TILE_MATCH && game.state.illuminatedTiles.has(`${x},${y}`)) {
          matchIndex.set(`${x},${y}`, mCount++);
        }
      }
    }

    const startKey = `${game.state.startPos.x},${game.state.startPos.y},0`;
    const bestCost = new Map([[startKey, 0]]);
    const queue = [{ x: game.state.startPos.x, y: game.state.startPos.y, mask: 0, cost: 0, path: [] }];

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const cur = queue.shift();
      if (cur.cost > lvl.moveBudget) continue;
      if (cur.x === game.state.exitPos.x && cur.y === game.state.exitPos.y) {
        return { targetDirs, moves: cur.path };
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
            queue.push({ x: nx, y: ny, mask: nextMask, cost: nextCost, path: [...cur.path, [dx, dy]] });
          }
        }
      }
    }
  }
  return null;
}

test("index.html contains all element IDs referenced by cacheDom() in script.js", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const script = fs.readFileSync(path.join(__dirname, "..", "script.js"), "utf8");
  const matches = [...script.matchAll(/document\.getElementById\("([^"]+)"\)/g)];
  assert.ok(matches.length >= 30, "Expected cacheDom to reference at least 30 DOM IDs");

  for (const [, id] of matches) {
    assert.ok(html.includes(`id="${id}"`), `Missing DOM element id="${id}" in index.html`);
  }
});

test("End-to-end simulation clears all 3 levels sequentially using real rotatePrism and movePlayer calls", () => {
  const store = new Map();
  const origLS = global.localStorage;
  global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  try {
    game.state.progress = {
      unlockedLevel: 1,
      completed: {},
      stats: { totalAttempts: 0, totalMoves: 0, totalRefunds: 0 },
      soundOn: false,
      volume: 0.8,
      shakeOn: true,
      reducedMotion: false,
      highContrast: false,
      touchMode: "auto"
    };
    game.saveProgress();

    for (let idx = 0; idx < game.LEVELS.length; idx++) {
      const sol = findOptimalSolution(idx);
      assert.ok(sol, `Expected solution for Level ${idx + 1}`);

      game.state.screen = "game";
      game.loadLevel(idx);

      // Rotate prisms using real rotatePrism calls to reach targetDirs
      sol.targetDirs.forEach((targetDir, pIdx) => {
        const node = game.state.periscopes[pIdx];
        let guard = 0;
        while (node.dir !== targetDir && guard < 4) {
          game.rotatePrism(node.id, 1);
          guard++;
        }
        assert.equal(node.dir, targetDir);
      });

      if (game.LEVELS[idx].requiresReceptor) {
        assert.equal(game.state.receptorPowered, true);
      }

      // Walk solution path using real movePlayer calls
      game.state.elapsedTime = 18 + idx * 7;
      for (const [dx, dy] of sol.moves) {
        assert.equal(game.state.ended, false);
        game.movePlayer(dx, dy);
      }

      assert.equal(game.state.ended, true, `Level ${idx + 1} should complete upon reaching Exit`);
      assert.ok(game.state.progress.completed[idx + 1], `Level ${idx + 1} record should be saved`);
      assert.ok(game.state.progress.completed[idx + 1].bestStars >= 1);
    }

    assert.equal(game.state.progress.unlockedLevel, 3);
    assert.equal(Object.keys(game.state.progress.completed).length, 3);

    // Reload from localStorage and verify persistence
    game.state.progress = { unlockedLevel: 1, completed: {}, stats: { totalAttempts: 0, totalMoves: 0, totalRefunds: 0 } };
    game.loadProgress();
    assert.equal(game.state.progress.unlockedLevel, 3);
    assert.equal(Object.keys(game.state.progress.completed).length, 3);
    assert.ok(game.state.progress.stats.totalMoves > 0);
  } finally {
    global.localStorage = origLS;
  }
});

test("Restart behavior resets level state cleanly after losing or partial progress", () => {
  game.state.screen = "game";
  game.loadLevel(0);
  game.rotatePrism("P1", 1);
  game.movePlayer(1, 0);
  game.state.elapsedTime = 14.2;
  game.triggerGameOver("Simulated loss");
  assert.equal(game.state.ended, true);

  game.restartLevel();
  assert.equal(game.state.ended, false);
  assert.equal(game.state.paused, false);
  assert.equal(game.state.player.x, game.state.startPos.x);
  assert.equal(game.state.player.y, game.state.startPos.y);
  assert.equal(game.state.movesTaken, 0);
  assert.equal(game.state.remainingMoves, game.LEVELS[0].moveBudget);
  assert.equal(game.state.elapsedTime, 0);
  assert.equal(game.state.consumedMatchTiles.size, 0);
});
