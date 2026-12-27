const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

// Puzzle editor with real input: build a puzzle with finger or mouse, change the settings, solve it, share
// it, and open the link as another player. Controls stay reachable and the map uncovered on every screen.
(async () => {
  mkdirSync('artifacts', { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined) });
  const wanted = process.argv[2], index = pathToFileURL(resolve('index.html')).href;
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
      const name = `${viewport.width}x${viewport.height}`, phone = viewport.width < 1000;
      if (wanted && wanted !== name) continue;
      const errors = [], requests = [];
      const start = async url => {
        const context = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone }), page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
        await page.route(/^https?:\/\//, route => { requests.push(route.request().url()); return route.abort(); });
        // Software rendering blocks input for a long time per frame: draw only for the screenshots.
        await page.addInitScript(() => { let lib; window.drawFrames = false; Object.defineProperty(window, 'ThreeLibrary', { configurable: true, get: () => lib, set(v) { lib = Object.create(v, { WebGLRenderer: { value: function (o) { const r = new v.WebGLRenderer(o), draw = r.render; r.render = (...a) => { if (window.drawFrames) draw.apply(r, a); }; return r; } } }); } }); });
        await page.goto(url);
        await page.waitForFunction(() => three.ready, null, { timeout: 60000 });
        return page;
      };
      const page = await start(index);
      const shot = async (file, target = page) => {
        await target.evaluate(() => new Promise(done => { window.drawFrames = true; requestAnimationFrame(() => requestAnimationFrame(done)); }));
        await target.screenshot({ path: `artifacts/${file}-${name}.png` });
        await target.evaluate(() => { window.drawFrames = false; });
      };
      const world = await page.evaluate(() => { game.speed = 0; saveGame(true); return JSON.stringify(createSave().state); });
      await page.locator('#puzzleButton').click();
      await page.locator('#newPuzzle').click();
      assert.equal(await page.evaluate(() => puzzle.phase), 'edit');

      const spot = (x, y) => page.evaluate(([x, y]) => { syncOrbitCamera(); const w = tileToWorld3d(x, y), v = new THREE.Vector3(w.x, 0.04, w.z).project(three.camera), r = three.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }, [x, y]);
      const onScreen = async where => {
        const [w, h] = await page.evaluate(() => [config.width, config.height]);
        for (const corner of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) {
          const p = await spot(...corner);
          assert.equal(await page.evaluate(q => document.elementFromPoint(q.x, q.y)?.tagName, p), 'CANVAS', `${name} ${where}: corner ${corner} is covered`);
        }
      };
      await onScreen('editor');
      const targets = await page.evaluate(() => [...document.querySelectorAll('#puzzleHead button, #puzzleBar button')].filter(b => b.offsetWidth).map(b => { const r = b.getBoundingClientRect(); return { id: b.id || b.textContent, w: r.width, h: r.height, cut: b.scrollWidth > b.clientWidth + 1, in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; }));
      assert.ok(targets.length >= 15);
      for (const t of targets) assert.ok(t.in && t.h >= 44 && t.w >= 40 && !t.cut, `${name}: control too small, cut or off screen ${JSON.stringify(t)}`);
      await shot('editor-new');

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
      const tap = async (x, y) => { const p = await spot(x, y); if (phone) await page.touchscreen.tap(p.x, p.y); else await page.mouse.click(p.x, p.y); };
      const tool = id => page.locator(`[data-editor-tool="${id}"]`).click();

      // Paint a lake, one tree by tapping, a station that turns, given track; undo removes the station again.
      await page.locator('[data-brush="w"]').click();
      await drag([[2, 7], [3, 7], [4, 7]]); await drag([[2, 8], [3, 8], [4, 8]]);
      await page.locator('[data-brush="f"]').click(); await tap(8, 3);
      assert.deepEqual(await page.evaluate(() => [puzzle.level.map[7].slice(2, 5), puzzle.level.map[8].slice(2, 5), puzzle.level.map[3][8]]), ['www', 'www', 'f']);
      await tool('station'); await tap(9, 5); await page.waitForTimeout(500); await tap(9, 5);
      assert.deepEqual(await page.evaluate(() => puzzle.level.stations[2]?.tiles), [[9, 5], [9, 4]]);
      await page.locator('#editorUndo').click(); await page.locator('#editorUndo').click();
      assert.equal(await page.evaluate(() => puzzle.level.stations.length), 2);
      await tool('rail'); await drag([[1, 1], [2, 1], [3, 1], [4, 1], [5, 1]]);
      assert.ok(await page.evaluate(() => puzzle.level.given.some(([x, y]) => x === 5 && y === 1)));
      await tool('bulldoze'); await drag([[2, 1], [3, 1], [4, 1], [5, 1]]);
      assert.equal(await page.evaluate(() => puzzle.level.given.length), 4, 'Only the platforms are left');

      // Settings: every field applies at once, a clash is explained inside the dialog.
      await page.locator('#editorSettings').click();
      await page.locator('#editorTitle').fill('Über den Berg'); await page.locator('#editorText').fill('Zwei Züge, <b>ein</b> Ausweichgleis.');
      await page.locator('#editorStations input').first().fill('Grube');
      await page.locator('#editorTrack').fill('23'); await page.locator('#editorGoal').fill('1');
      await page.locator('#editorPath').uncheck();
      assert.equal(await page.locator('#editorTrains select').first().locator('option').first().textContent(), 'Grube');
      await page.locator('#editorTrains li').nth(1).locator('select').nth(2).selectOption('coal');
      assert.match(await page.locator('#editorError').textContent(), /nicht zugleich/);
      assert.equal(await page.locator('#editorTrains li').nth(1).locator('select').nth(2).inputValue(), 'goods', 'A refused value jumps back');
      await page.locator('#editorAddTrain').click();
      assert.equal(await page.locator('#editorTrains li').count(), 3);
      await page.locator('#editorTrains li').nth(2).locator('button').click();
      assert.ok(await page.evaluate(() => { const d = document.getElementById('editorDialog'); return d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; }), 'Settings fit the width');
      await page.locator('#editorHeight').selectOption('14');
      await page.screenshot({ path: `artifacts/editor-settings-${name}.png` });
      await page.locator('#editorHeight').selectOption('13');
      await page.locator('#editorDone').click();
      assert.deepEqual(await page.evaluate(() => { const l = puzzle.level; return [l.title, l.track, l.goal, l.path, l.trains.length, l.stations.length, l.map.length]; }), ['Über den Berg', 23, 1, false, 2, 2, 13]);
      await onScreen('after settings');

      // Test play: solve it with the real controls for track, then share.
      await page.locator('#editorTest').click();
      assert.equal(await page.evaluate(() => puzzle.phase), 'build');
      await drag([[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6], [6, 7], [6, 8], [6, 9], [6, 10], [6, 11], [7, 11], [8, 11], [9, 11]]);
      await drag([[6, 4], [7, 4], [7, 5], [7, 6], [7, 7], [6, 7]]);
      assert.equal(await page.evaluate(() => puzzle.trackUsed), 21);
      await page.locator('[data-puzzle-tool="signal"]').click();
      await page.waitForTimeout(500); // Chromium swallows a tap within 0.3 s of a fast stroke
      for (const y of [5, 6]) { await tap(6, y); await tap(7, y); await tap(7, y); }
      assert.equal(await page.evaluate(() => puzzle.signalUsed), 4);
      await page.locator('#puzzleStart').click();
      await page.evaluate(() => { game.speed = 0; while (puzzle.phase === 'run') stepPuzzle(); });
      await page.waitForFunction(() => document.getElementById('puzzleResultTitle').textContent === 'Geschafft');
      assert.ok(await page.locator('#puzzleNext').isHidden());
      assert.match(await page.locator('#puzzleResultText').textContent(), /teilen/);
      await shot('editor-solved');
      await page.locator('#puzzleShare').click();
      const link = await page.locator('#shareLink').inputValue();
      assert.match(link, /^https:\/\/dg1001\.github\.io\/weichenwerk\/#r=[\w-]+$/);
      await page.locator('#shareCopy').click();
      await page.waitForFunction(() => document.getElementById('shareStatus').textContent);
      await page.screenshot({ path: `artifacts/editor-share-${name}.png` });
      await page.locator('#closeShare').click();
      await page.locator('#puzzleRebuild').click();
      assert.ok(await page.locator('#puzzleEdit').isVisible() && await page.locator('#puzzleHint').isHidden());
      await page.locator('#puzzleEdit').click();
      assert.equal(await page.evaluate(() => puzzle.phase), 'edit');
      await page.locator('#puzzleMenu').click();
      assert.equal(await page.locator('#ownPuzzleList li').count(), 1);
      assert.equal(await page.locator('#ownPuzzleList .puzzle-actions button').count(), 3);
      await page.locator('#newPuzzle').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `artifacts/editor-list-${name}.png` });
      await page.locator('#puzzleLeave').click();
      assert.ok(await page.evaluate(w => JSON.stringify(createSave().state) === w, world), 'Free world must come back unchanged');

      // Another player opens the link: the puzzle starts at once, a reload returns to the free world, the puzzle stays in the list.
      const hash = link.slice(link.indexOf('#')), guest = await start(index + hash);
      assert.deepEqual(await guest.evaluate(() => [puzzle.level?.title, puzzle.level?.mine, puzzle.phase, location.hash]), ['Über den Berg', false, 'build', '']);
      await guest.waitForFunction(() => document.getElementById('puzzleName').textContent === 'Über den Berg');
      assert.equal(await guest.locator('#puzzleText').textContent(), 'Zwei Züge, <b>ein</b> Ausweichgleis.', 'Text from links is shown as text');
      assert.ok(await guest.locator('#puzzleEdit').isHidden() && await guest.locator('#puzzleHint').isHidden());
      await shot('editor-guest', guest);
      await guest.reload(); await guest.waitForFunction(() => three.ready);
      assert.equal(await guest.evaluate(() => puzzleActive()), false);
      await guest.locator('#puzzleButton').click();
      assert.equal(await guest.locator('#ownPuzzleList li').count(), 1);
      await guest.locator('#importLink').fill('https://example.org/#r=abc'); await guest.locator('#importForm button').click();
      assert.match(await guest.locator('#importStatus').textContent(), /kein vollständiger/);
      await guest.locator('#importLink').fill(link); await guest.locator('#importForm button').click();
      assert.equal(await guest.evaluate(() => puzzle.level.title), 'Über den Berg');
      await guest.locator('#puzzleMenu').click();
      await guest.locator('#ownPuzzleList button', { hasText: 'Löschen' }).click();
      assert.equal(await guest.locator('#ownPuzzleList li').count(), 0);
      await guest.locator('#closePuzzles').click();
      // A link pasted into the address bar of the running game works too; a broken one only gives a message.
      await guest.evaluate(h => { location.hash = h; }, hash);
      await guest.waitForFunction(() => puzzle.level?.title === 'Über den Berg');
      await guest.evaluate(h => { leavePuzzle(); location.hash = h.slice(0, -9); }, hash);
      await guest.waitForFunction(() => /beschädigt/.test(document.querySelector('.toast').textContent));
      assert.equal(await guest.evaluate(() => puzzleActive()), false);
      assert.deepEqual(errors, []); assert.deepEqual(requests, [], 'Nothing is sent anywhere');
      await page.context().close(); await guest.context().close();
    }
  } finally {
    await browser.close();
  }
  console.log('Editor UI passed: ' + (wanted || 'portrait 390/320, landscape and desktop') + '; painting, stations, track, undo, settings, own solution, share link, opening it as another player, broken links, no requests.');
})().catch(error => { console.error(error); process.exitCode = 1; });
