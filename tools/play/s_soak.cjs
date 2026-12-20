// Soak test: plays a whole dungeon with bot touches; screenshots every few turns.
module.exports = async ({ page, touch, shot }) => {
  const max = +(process.env.TURNS || 40), every = +(process.env.EVERY || 5);
  const tag = process.env.TAG || 'soak';
  for (let turn = 0; turn < max; turn++) {
    await page.waitForFunction(() => window.__exit || ['idle', 'defeat'].includes(window.__bs.state), null, { timeout: 60000 }).catch(() => null);
    const st = await page.evaluate(() => (window.__exit ? 'exit' : window.__bs.state));
    if (st === 'defeat') {
      await page.waitForTimeout(1200); await shot(`${tag}_defeat`);
      const b = await page.$('.bt-dialog .bt-unleash');
      if (b && process.env.REVIVE) { const bb = await b.boundingBox(); await touch.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); continue; }
      const r = await page.$('.bt-dialog button[data-a="flee"]'); if (r) { const bb = await r.boundingBox(); await touch.tap(bb.x + 5, bb.y + 5); }
      await page.waitForTimeout(500); break;
    }
    if (st !== 'idle') break;
    const act = await page.evaluate(() => window.__bot.chooseActives(window.__bs.battle, 'expert', window.__bot.rng));
    if (act.length) {
      const p = await page.evaluate((i) => window.__bs.slotCenter(i), act[0]);
      await touch.tap(p.x, p.y); await page.waitForTimeout(250);
      const u = await page.$('.bt-unleash');
      if (u) { const bb = await u.boundingBox(); await touch.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(900); if (turn % every === 0) await shot(`${tag}_sk${turn}`); }
      else { const c = await page.$('.bt-close'); if (c) { const bb = await c.boundingBox(); await touch.tap(bb.x + 5, bb.y + 5); } }
      continue;
    }
    // target the boss like a person would
    await page.evaluate(() => { const b = window.__bs.battle; const a = b.aliveEnemies(); const boss = a.find((e) => e.boss); b.target = boss ? boss.idx : a.reduce((x, z) => (z.hp < x.hp ? z : x)).idx; });
    const plan = await page.evaluate(() => { const bs = window.__bs; const b = bs.board; const p = window.__bot.planMove(bs.battle, 'expert', window.__bot.rng); return { path: p.path, x: b.x, y: b.y, c: b.cell }; });
    await touch.path(plan.path.map((i) => [plan.x + ((i % 6) + 0.5) * plan.c, plan.y + (Math.floor(i / 6) + 0.5) * plan.c]), +(process.env.MS || 60));
    if (turn % every === 0) { await page.waitForTimeout(+(process.env.DELAY || 2200)); await shot(`${tag}_t${turn}`); }
  }
  await page.waitForTimeout(1000);
  await shot(`${tag}_end`);
  console.log(JSON.stringify(await page.evaluate(() => ({ exit: window.__exit, state: window.__bs.state, floor: window.__bs.battle.floor, fpsMin: Math.min(...window.__fps.slice(2)), fpsAvg: window.__fps.slice(2).reduce((a, b) => a + b, 0) / Math.max(1, window.__fps.length - 2) }))));
};
