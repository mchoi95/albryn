const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const { execSync } = require('child_process');
const OUT = path.join(__dirname, 'out');
(async () => {
  execSync(`${__dirname}/../../node_modules/.bin/esbuild ${__dirname}/harness.js --bundle --format=iife --outfile=${OUT}/harness.bundle.js`);
  fs.writeFileSync(`${OUT}/index.html`, `<!doctype html><html><body><script src="harness.bundle.js"></script></body></html>`);
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto('file://' + OUT + '/index.html');
  const only = process.argv[2];
  const info = await page.evaluate(() => window.trackInfo());
  console.log(JSON.stringify(info));
  const report = { tracks: {}, sfx: {} };
  const save = (name, r) => fs.writeFileSync(`${OUT}/${name}.wav`, Buffer.from(r.b64, 'base64'));
  if (!only || only === 'tracks') {
    for (const t of info) {
      const secs = t.loop ? 22 : t.secs + 5;
      const r = await page.evaluate(([n, s]) => window.renderTrack(n, s), [t.n, secs]);
      save('track_' + t.n, r);
      report.tracks[t.n] = { peak: r.peak, nan: r.nan, schedMs: Math.round(r.schedMs), renderMs: Math.round(r.renderMs) };
      console.log('track', t.n, report.tracks[t.n]);
    }
    // loop seam test: render past the loop point for one 6/8 and one 4/4 track, intensity on
    for (const n of ['map', 'battle_ember']) {
      const t = info.find((x) => x.n === n);
      const r = await page.evaluate(([n, s]) => window.renderTrack(n, s, 1), [n, t.secs + 6]);
      save('loop_' + n, r);
      report.tracks['loop_' + n] = { peak: r.peak, nan: r.nan, loopAt: t.secs };
      console.log('loop', n, report.tracks['loop_' + n]);
    }
  }
  if (!only || only === 'sfx') {
    const S = [
      ['pick', {}], ['swap', { n: 3, row: 2 }], ['drop', {}],
      ...[1, 3, 6, 9, 12].map((c) => ['match', { combo: c, kind: c % 7 }]),
      ['erupt', { n: 7 }], ['erupt', { n: 12 }],
      ...[0, 1, 2, 3, 4].map((k) => ['attack', { kind: k }]),
      ['hit', { kind: 0 }], ['hit', { kind: 1, big: true, crit: true }],
      ['enemyAttack', {}], ['enemyAttack', { heavy: true }], ['hurt', {}], ['heal', {}],
      ['skill', { kind: 0 }], ['skill', { kind: 4 }], ['ward', {}], ['bind', {}], ['blight', {}],
      ['monsterDie', {}], ['bossDie', {}], ['roar', { size: 0.2 }], ['roar', { size: 1 }], ['bell', {}],
      ['timerTick', {}], ['timerEnd', {}], ['click', {}], ['page', {}], ['summon', {}], ['reveal', {}],
      ['levelup', {}], ['evolve', {}], ['coin', {}], ['error', {}],
    ];
    for (const [n, o] of S) {
      const long = ['bossDie', 'summon', 'evolve', 'bell', 'roar', 'skill', 'erupt', 'reveal'].includes(n);
      const r = await page.evaluate(([n, o, s]) => window.renderSfx(n, o, s), [n, o, long ? 6 : 2.5]);
      const key = n + (Object.keys(o).length ? '_' + Object.values(o).join('-') : '');
      save('sfx_' + key, r);
      report.sfx[key] = { peak: +r.peak.toFixed(3), nan: r.nan };
    }
    console.log(JSON.stringify(report.sfx));
  }
  if (!only || only === 'scene') {
    const r = await page.evaluate(() => window.renderScene());
    save('scene_battle', r);
    console.log('scene peak', r.peak, 'nan', r.nan);
  }
  // realtime unlock timing
  const ms = await page.evaluate(() => window.timeUnlock());
  report.unlockMs = ms;
  await page.waitForTimeout(1500);
  report.errors = errors;
  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));
  console.log('unlockMs', ms.toFixed(1), 'errors', errors);
  await browser.close();
})();
