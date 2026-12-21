// Plays a whole dungeon the way a 3–4 combo beginner does: beginner bot plans, real touch drags,
// sloppy skill use, no targeting. Waits on the first turns so the Squire's Counsel can appear.
// env: IDLE (ms to hesitate on the first two turns), SHOTS ('coach' to capture coach moments)
module.exports = async ({ page, touch, shot }) => {
  const log = [];
  let minHp = 1, turn = 0, coachShots = 0, hintShot = false;
  await page.waitForFunction(() => window.__bs && (window.__bs.state === 'idle' || window.__exit), null, { timeout: 40000 });
  for (let guard = 0; guard < 80; guard++) {
    await page.waitForFunction(() => { const s = window.__bs.state; return s === 'idle' || s === 'defeat' || window.__exit; }, null, { timeout: 60000 }).catch(() => null);
    const st = await page.evaluate(() => (window.__exit ? 'exit' : window.__bs.state));
    if (st === 'exit' || st === 'victory') break;
    if (st === 'defeat') {
      await page.waitForTimeout(1600); await shot('defeat');
      const tips = await page.evaluate(() => [...document.querySelectorAll('.bt-dlg-tip')].map((d) => d.textContent));
      log.push({ defeat: true, tips });
      const b = await page.$('button[data-a="flee"]'); if (b) { const bb = await b.boundingBox(); await touch.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); }
      break;
    }
    // hesitate like a newcomer on the first turns (lets the gold path appear)
    if (turn < 2 && process.env.IDLE) {
      await page.waitForTimeout(+process.env.IDLE);
      const g = await page.evaluate(() => !!(window.__bs.coach && window.__bs.coach.ghost));
      if (g && coachShots < 3) { await page.waitForTimeout(900); await shot(`coach_ghost${turn}`); coachShots++; }
    }
    const hasHint = await page.evaluate(() => { const h = document.querySelector('.bt-hint'); if (!h) return null; const r = h.getBoundingClientRect(); return { l: r.left, r: r.right, w: innerWidth }; });
    if (hasHint && !hintShot) { hintShot = true; await page.waitForTimeout(400); await shot(`hint${turn}`); console.log('HINT box', JSON.stringify(hasHint)); }
    const hasCoach = await page.evaluate(() => !!document.querySelector('.bt-coach'));
    if (hasCoach && coachShots < 6 && process.env.SHOTS === 'coach') { await shot(`coach_tip${turn}`); coachShots++; }
    const act = await page.evaluate(() => window.__bot.chooseActives(window.__bs.battle, 'beginner', window.__bot.rng));
    if (act.length) {
      const p = await page.evaluate((i) => window.__bs.slotCenter(i), act[0]);
      await touch.tap(p.x, p.y); await page.waitForTimeout(450);
      const has = await page.$('.bt-unleash');
      if (has) { const bb = await has.boundingBox(); await touch.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(800); }
      continue;
    }
    const plan = await page.evaluate(() => { const bs = window.__bs, b = bs.board; const p = window.__bot.planMove(bs.battle, 'beginner', window.__bot.rng); return { path: p.path, planned: p.combos, x: b.x, y: b.y, c: b.cell }; });
    const pts = plan.path.map((i) => [plan.x + ((i % 6) + 0.5) * plan.c + (Math.random() - 0.5) * 8, plan.y + (Math.floor(i / 6) + 0.5) * plan.c + (Math.random() - 0.5) * 8]);
    await touch.path(pts, 170); // a slow, deliberate finger
    await page.waitForFunction(() => window.__bs.state !== 'resolve' && window.__bs.state !== 'drag', null, { timeout: 30000 }).catch(() => null);
    const info = await page.evaluate(() => ({ combo: window.__bs.combo, hp: window.__bs.battle.hpNow / window.__bs.battle.maxHp, floor: window.__bs.battle.floor }));
    turn++;
    log.push({ turn, combos: info.combo, planned: plan.planned, floor: info.floor + 1 });
    await page.waitForFunction(() => { const s = window.__bs.state; return s === 'idle' || s === 'defeat' || s === 'victory' || window.__exit; }, null, { timeout: 60000 }).catch(() => null);
    const hp = await page.evaluate(() => window.__bs.battle.hpNow / window.__bs.battle.maxHp);
    minHp = Math.min(minHp, hp);
  }
  await page.waitForFunction(() => window.__exit, null, { timeout: 15000 }).catch(() => null);
  const res = await page.evaluate(() => ({ exit: window.__exit, fps: window.__fps.slice(-20), steadfast: window.__bs.battle.stats.steadfast }));
  const turns = log.filter((l) => l.turn);
  const summary = { win: !!(res.exit && res.exit.win), turns: turns.length, minHp: +minHp.toFixed(2), combos: turns.map((l) => l.combos).join(','), avgCombo: +(turns.reduce((a, l) => a + l.combos, 0) / Math.max(1, turns.length)).toFixed(2), steadfast: res.steadfast, defeat: log.find((l) => l.defeat) || null, fpsMin: Math.min(...res.fps) };
  console.log('RESULT ' + JSON.stringify(summary));
};
