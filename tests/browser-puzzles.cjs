const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

// Puzzle mode with real input: portrait phone, landscape phone, desktop. The whole map fits between the
// controls, a finger lays track tile by tile, taps set and cycle signals, undo and erase work, a wrong
// layout jams with an explanation, the right one wins, and the free world and its save stay as they were.
(async () => {
  mkdirSync('artifacts', { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined) });
  const wanted = process.argv[2];
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
      const name = `${viewport.width}x${viewport.height}`, phone = viewport.width < 1000;
      if (wanted && wanted !== name) continue;
      const page = await browser.newPage({ viewport, isMobile: phone, hasTouch: phone }), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route(/^https?:\/\//, route => route.abort());
      await page.goto(pathToFileURL(resolve('index.html')).href);
      await page.waitForFunction(() => three.ready, null, { timeout: 60000 });
      // Software rendering blocks input for a long time per frame: draw only for the screenshots.
      await page.evaluate(() => { const draw = three.renderer.render.bind(three.renderer); window.drawFrames = false; three.renderer.render = (...args) => { if (window.drawFrames) draw(...args); }; });
      const shot = async file => {
        await page.evaluate(() => new Promise(done => { window.drawFrames = true; requestAnimationFrame(() => requestAnimationFrame(done)); }));
        await page.screenshot({ path: `artifacts/${file}-${name}.png` });
        await page.evaluate(() => { window.drawFrames = false; });
      };
      const world = await page.evaluate(() => { game.speed = 0; saveGame(true); return JSON.stringify(createSave().state); });

      const button = await page.locator('#puzzleButton').boundingBox();
      assert.ok(button.x >= 0 && button.x + button.width <= viewport.width && button.y >= 0 && button.y + button.height <= 90, 'Puzzle button is in the top bar');
      await page.locator('#puzzleButton').click();
      const count = await page.evaluate(() => PUZZLES.length);
      assert.equal(await page.locator('#puzzleList button').count(), count);
      await page.locator('#puzzleList button').nth(2).click();
      assert.equal(await page.evaluate(() => puzzle.level.id), 'ausweiche');
      assert.ok(await page.locator('.topbar').isHidden() && await page.locator('.tool-grid').isHidden());
      await page.evaluate(() => { game.speed = 0; });

      // Every map fits between the controls, and tiles stay large enough for a finger.
      const layout = () => page.evaluate(() => {
        syncOrbitCamera();
        const at = (x, y) => { const w = tileToWorld3d(x, y), v = new THREE.Vector3(w.x, 0, w.z).project(three.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; };
        const corners = [[-.5, -.5], [config.width - .5, -.5], [-.5, config.height - .5], [config.width - .5, config.height - .5]].map(p => at(...p));
        const a = at(5, 6), b = at(6, 6), c = at(5, 7);
        return { corners, tile: Math.min(Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(a.x - c.x, a.y - c.y)) };
      });
      const covered = p => page.evaluate(q => document.elementFromPoint(q.x, q.y)?.tagName, p);
      for (let i = 0; i < count; i++) {
        await page.evaluate(n => { openPuzzle(n); game.speed = 0; }, i);
        const { corners, tile } = await layout();
        for (const c of corners) {
          assert.ok(c.x >= -1 && c.x <= viewport.width + 1 && c.y >= -1 && c.y <= viewport.height + 1, `${name} puzzle ${i + 1}: map corner on screen ${JSON.stringify(c)}`);
          const inside = { x: c.x + (viewport.width / 2 - c.x) * 0.03, y: c.y + (viewport.height / 2 - c.y) * 0.03 };
          assert.equal(await covered(inside), 'CANVAS', `${name} puzzle ${i + 1}: map corner not covered`);
        }
        assert.ok(tile >= 17, `${name} puzzle ${i + 1}: tile only ${tile.toFixed(1)} px`);
      }
      const targets = await page.evaluate(() => [...document.querySelectorAll('#puzzleHead button, #puzzleBar button')].filter(b => b.offsetWidth).map(b => { const r = b.getBoundingClientRect(); return { id: b.id || b.textContent, w: r.width, h: r.height, in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; }));
      for (const t of targets) assert.ok(t.in && t.h >= 44 && t.w >= 40, `${name}: control too small or off screen ${JSON.stringify(t)}`);

      await page.evaluate(() => { openPuzzle(2); game.speed = 0; });
      const spot = (x, y) => page.evaluate(([x, y]) => { syncOrbitCamera(); const w = tileToWorld3d(x, y), v = new THREE.Vector3(w.x, 0.04, w.z).project(three.camera), r = three.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }, [x, y]);
      const cdp = await page.context().newCDPSession(page);
      const drag = async tiles => {
        const points = [];
        for (const t of tiles) points.push(await spot(...t));
        if (!phone) { await page.mouse.move(points[0].x, points[0].y); await page.mouse.down(); for (const p of points.slice(1)) await page.mouse.move(p.x, p.y, { steps: 4 }); await page.mouse.up(); return; }
        const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ ...p, id: 0 }] : [] });
        await touch('touchStart', points[0]);
        for (let i = 1; i < points.length; i++) for (let k = 1; k <= 4; k++) await touch('touchMove', { x: points[i - 1].x + (points[i].x - points[i - 1].x) * k / 4, y: points[i - 1].y + (points[i].y - points[i - 1].y) * k / 4 });
        await touch('touchEnd');
      };
      const tap = async (x, y, dx = 0, dy = 0) => { const p = await spot(x, y); if (phone) await page.touchscreen.tap(p.x + dx, p.y + dy); else await page.mouse.click(p.x + dx, p.y + dy); };
      const used = () => page.evaluate(() => [puzzle.trackUsed, puzzle.signalUsed]);

      // The finger lays track at once; undo and dragging with "Weg" take it back.
      await drag([[5, 4], [6, 4], [6, 5], [6, 6], [6, 7], [6, 8], [5, 8]]);
      assert.deepEqual(await used(), [5, 0], 'Drawing must build the loop');
      await page.locator('#puzzleUndo').click();
      assert.deepEqual(await used(), [0, 0]);
      await drag([[5, 4], [6, 4], [6, 5], [6, 6], [6, 7], [5, 7]]);
      assert.deepEqual(await used(), [4, 0]);
      await page.locator('[data-puzzle-tool="bulldoze"]').click();
      await drag([[6, 4], [6, 5], [6, 6], [6, 7]]);
      assert.deepEqual(await used(), [0, 0], 'Dragging with the eraser removes the line');
      await page.locator('#puzzleUndo').click();
      assert.deepEqual(await used(), [4, 0]);

      // Without signals the trains jam, with a reason.
      await page.locator('#puzzleStart').click();
      await page.evaluate(() => { while (puzzle.phase === 'run') stepPuzzle(); });
      await page.waitForFunction(() => !document.getElementById('puzzleResult').hidden);
      assert.equal(await page.locator('#puzzleResultTitle').textContent(), 'Blockade');
      assert.match(await page.locator('#puzzleResultText').textContent(), /Zug 1 wartet auf Zug 2/);
      for (const c of (await layout()).corners) assert.ok(c.y <= viewport.height && await covered({ x: c.x + (viewport.width / 2 - c.x) * 0.03, y: c.y + (viewport.height / 2 - c.y) * 0.03 }) === 'CANVAS', 'The result must not cover the map');
      await shot('puzzle-jam');
      await page.locator('#puzzleRebuild').click();
      assert.equal(await page.evaluate(() => puzzle.phase), 'build');
      assert.deepEqual(await used(), [4, 0], 'The layout stays after a jam');

      // One tap: southbound; two taps: northbound. A slightly missed tap still hits the track.
      await page.locator('[data-puzzle-tool="signal"]').click();
      assert.ok(await page.locator('#puzzleSignalType').isHidden(), 'Path signals come later');
      const upright = viewport.width < viewport.height;
      await tap(5, 5, upright ? -10 : 0, upright ? 0 : 7); await tap(5, 6);
      await tap(6, 5); await tap(6, 5); await tap(6, 6); await tap(6, 6);
      const signals = await page.evaluate(() => [[5, 5], [5, 6], [6, 5], [6, 6]].map(([x, y]) => getTile(x, y).signal?.direction));
      assert.deepEqual(signals, ['south', 'south', 'north', 'north']);
      await page.locator('#puzzleTitle').click();
      await page.waitForFunction(() => !document.getElementById('puzzleText').hidden);
      await page.locator('#puzzleTitle').click();
      await shot('puzzle-build');
      await page.locator('#puzzleStart').click();
      await page.locator('[data-puzzle-speed="4"]').click();
      assert.equal(await page.evaluate(() => game.speed), 4);
      await page.waitForFunction(() => puzzle.time > 4, null, { timeout: 60000 });
      await page.waitForFunction(() => document.querySelectorAll('.puzzle-train:not([hidden])').length === 2);
      await shot('puzzle-run');
      await page.evaluate(() => { game.speed = 0; while (puzzle.phase === 'run') stepPuzzle(); });
      await page.waitForFunction(() => document.getElementById('puzzleResultTitle').textContent === 'Geschafft');
      await shot('puzzle-won');
      assert.equal(await page.evaluate(() => puzzle.result.stars), 3);
      await page.locator('#puzzleNext').click();
      assert.equal(await page.evaluate(() => puzzle.level.id), 'zechen');
      await page.waitForFunction(() => !document.getElementById('puzzleSignalType').hidden);

      // Back to the free world: unchanged, also in the stored save, and stars are remembered.
      await page.evaluate(() => { game.speed = 0; });
      await page.locator('#puzzleMenu').click();
      assert.equal(await page.locator('#puzzleList .puzzle-stars').nth(2).textContent(), '\u2605\u2605\u2605');
      await page.locator('#puzzleLeave').click();
      assert.ok(await page.locator('.topbar').isVisible() && await page.locator('#puzzleBar').isHidden());
      assert.ok(await page.evaluate(w => JSON.stringify(createSave().state) === w, world), 'Free world must come back unchanged');
      assert.ok(await page.evaluate(w => JSON.stringify(JSON.parse(localStorage.getItem(saveKey)).state) === w, world), 'Stored world must be unchanged');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No sideways overflow');
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  console.log('Puzzle UI passed: portrait 390/320, landscape and desktop; maps fit between the controls, finger drawing, undo, erase, signal taps, jam with reason, three-star win, free world unchanged.');
})().catch(error => { console.error(error); process.exitCode = 1; });
