// Plays turns like a person: waits for idle, unleashes ready skills, drags the bot's chosen path with real touches.
module.exports = async ({ page, touch, shot }) => {
  const turns = +(process.env.TURNS || 6);
  const shots = (process.env.SHOTS || '').split(',').filter(Boolean).map(Number);
  await page.waitForFunction(() => window.__bs && window.__bs.state === 'idle', null, { timeout: 30000 });
  await shot('t0');
  let n = 0;
  for (let turn = 0; turn < turns; turn++) {
    const ok = await page.waitForFunction(() => { const s = window.__bs.state; return s === 'idle' || s === 'defeat' || window.__exit; }, null, { timeout: 40000 }).catch(() => null);
    const st = await page.evaluate(() => (window.__exit ? 'exit' : window.__bs.state));
    if (st !== 'idle') { console.log('state', st); break; }
    // skills
    const act = await page.evaluate(() => { const b = window.__bs.battle; return window.__bot.chooseActives(b, 'average', window.__bot.rng); });
    if (act.length && process.env.SKILLS !== '0') {
      const i = act[0];
      const p = await page.evaluate((i) => window.__bs.slotCenter(i), i);
      await touch.tap(p.x, p.y);
      await page.waitForTimeout(400);
      if (process.env.SHOTSKILL) await shot('card' + turn);
      const has = await page.$('.bt-unleash');
      if (has) { const bb = await has.boundingBox(); await touch.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(700); if (process.env.SHOTSKILL) await shot('skill' + turn); }
      continue;
    }
    const plan = await page.evaluate(() => { const bs = window.__bs; const b = bs.board; const p = window.__bot.planMove(bs.battle, process?.x || 'expert', window.__bot.rng); return { path: p.path, combos: p.combos, x: b.x, y: b.y, c: b.cell }; }).catch(async () => page.evaluate(() => { const bs = window.__bs; const b = bs.board; const p = window.__bot.planMove(bs.battle, 'expert', window.__bot.rng); return { path: p.path, combos: p.combos, x: b.x, y: b.y, c: b.cell }; }));
    const pts = plan.path.map((i) => [plan.x + ((i % 6) + 0.5) * plan.c + (Math.random() - 0.5) * 6, plan.y + (Math.floor(i / 6) + 0.5) * plan.c + (Math.random() - 0.5) * 6]);
    await touch.path(pts, +(process.env.MS || 120));
    console.log('turn', turn, 'len', plan.path.length, 'combos', plan.combos);
    if (shots.length) for (const ms of shots) { await page.waitForTimeout(ms); await shot(`t${turn + 1}_${ms}`); }
  }
  await page.waitForTimeout(1500);
  await shot('end');
  const info = await page.evaluate(() => ({ fps: window.__fps.slice(-30), state: window.__bs.state, floor: window.__bs.battle.floor, exit: window.__exit, hp: window.__bs.battle.hpNow }));
  console.log(JSON.stringify(info));
};
