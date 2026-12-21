// Full-game phone playtest of dist/index.html: fresh save, title → prologue → map → dungeon → party → tale → battle → payoff → results.
// usage: node tools/play/full.cjs [dungeonsToPlay]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/919678816937/scratchpad/full' + (process.env.TAG ? '_' + process.env.TAG : '');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const nD = +(process.argv[2] || 1);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices[process.env.DEV || 'iPhone 13'], deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await page.goto('file://' + (process.env.FILE || '/home/user/albryn/dist/index.html'));
  const cdp = await ctx.newCDPSession(page);
  const T = {
    async down(x, y) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); },
    async move(x, y) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] }); },
    async up() { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
    async tap(x, y) { await this.down(x, y); await page.waitForTimeout(50); await this.up(); },
  };
  let n = 0;
  const shot = async (name) => { await page.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}_${name}.png` }); };
  const tapText = async (re, name) => {
    const loc = page.getByText(re).last();
    await loc.waitFor({ state: 'visible', timeout: 20000 });
    await loc.scrollIntoViewIfNeeded().catch(() => {});
    const bb = await loc.boundingBox();
    await T.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await page.waitForTimeout(900);
    if (name) await shot(name);
  };
  await page.waitForTimeout(2500); await shot('title');
  await tapText(/Begin the Chronicle|Open the Chronicle/, 'prologue1');
  await tapText(/^Skip$/, 'map');
  const playBattle = async (tag) => {
    await page.waitForFunction(() => document.querySelector('#battle canvas'), null, { timeout: 20000 });
    // inject the bot into the live game (same modules are bundled; reach them through the screen instance)
    let turns = 0;
    for (;;) {
      const st = await page.waitForFunction(() => { const r = document.querySelector('#battle canvas'); const bs = window.__albryn.__bs; if (!r) return 'gone'; if (!bs) return false; return ['idle', 'defeat', 'victory'].includes(bs.state) ? bs.state : false; }, null, { timeout: 60000 }).then((h) => h.jsonValue()).catch(() => 'timeout');
      if (st !== 'idle') { const S = await page.evaluate(() => { const b = window.__albryn.__bs; if (!b) return null; const s = b.battle.stats; return { combos: s.combos, minHp: +(s.minHp || 0).toFixed(2), floor: b.battle.floor }; }).catch(() => null); console.log('RESULT', tag, st, 'turns', turns, JSON.stringify(S)); await page.waitForTimeout(600); await shot(`${tag}_${st}`); if (st === 'defeat') { const r = page.getByText(/^Retreat$/).last(); const bb = await r.boundingBox(); await T.tap(bb.x + 10, bb.y + 10); } break; }
      const plan = await page.evaluate((pr) => window.__albryn.__plan(pr), process.env.PROFILE || 'expert');
      const pts = plan.path.map((i) => [plan.x + ((i % 6) + 0.5) * plan.c + (Math.random() - 0.5) * 8, plan.y + (Math.floor(i / 6) + 0.5) * plan.c + (Math.random() - 0.5) * 8]);
      await T.down(...pts[0]); await page.waitForTimeout(90);
      for (let i = 1; i < pts.length; i++) { for (let k = 1; k <= 6; k++) { await T.move(pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * k) / 6, pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * k) / 6); await page.waitForTimeout(12); } }
      await T.up();
      if (turns === 0 || turns % 4 === 0) { await page.waitForTimeout(1300); await shot(`${tag}_turn${turns}`); }
      turns++;
      if (turns > 60) break;
    }
    await page.waitForTimeout(3500);
    await shot(`${tag}_results`);
  };
  // a chapter's tale: tap through it as a player would (tap finishes the ink, tap again advances), then take the end button
  const tellTale = async (tag) => {
    const on = await page.waitForSelector('.scenepage', { timeout: 4000 }).then(() => true).catch(() => false);
    if (!on) return false;
    await page.waitForTimeout(1600); await shot(`${tag}_open`);
    for (let i = 0; i < 60; i++) {
      const end = page.locator('.scenepage .endbtn, .scenepage button:has-text("To Battle"), .scenepage button:has-text("Onward")').last();
      if (await end.isVisible().catch(() => false)) {
        await page.waitForTimeout(500); await shot(`${tag}_end`);
        const bb = await end.boundingBox(); await T.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(900);
        return true;
      }
      const sp = await page.locator('.scenepage .speech').boundingBox().catch(() => null);
      if (sp) await T.tap(sp.x + sp.width / 2, sp.y + sp.height / 2);
      await page.waitForTimeout(450);
    }
    return false;
  };
  for (let k = 0; k < nD; k++) {
    await tapText(/^Scout$/, `scout${k}`);
    await tapText(/^March$/, `party${k}`);
    if (k > 0) await tapText(/Counsel of the Abbey/, `counsel${k}`);
    await tapText(/^Enter /, `enter${k}`);
    await tellTale(`d${k}_tale`);
    await playBattle('d' + k);
    if (await tellTale(`d${k}_payoff`)) { await page.waitForTimeout(2500); await shot(`d${k}_results2`); }
    await tapText(/^Onward$|Return to the Realm|^Map$/, `back${k}`);
  }
  const fps = await page.evaluate(() => window.__fpsLog || null);
  console.log(errs.length ? 'ERRORS\n' + errs.slice(0, 15).join('\n') : 'no errors');
  await browser.close();
})();
