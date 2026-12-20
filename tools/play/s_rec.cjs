// One bot turn, recording frames through the resolve; writes a contact sheet.
const fs = require('fs');
module.exports = async ({ page, touch, shot, out }) => {
  await page.waitForFunction(() => window.__bs && window.__bs.state === 'idle', null, { timeout: 30000 });
  for (let k = 0; k < +(process.env.PRETURNS || 0); k++) {
    await page.waitForFunction(() => window.__bs.state === 'idle', null, { timeout: 40000 });
    const plan = await page.evaluate(() => { const bs = window.__bs; const b = bs.board; const p = window.__bot.planMove(bs.battle, 'expert', window.__bot.rng); return { path: p.path, x: b.x, y: b.y, c: b.cell }; });
    await touch.path(plan.path.map((i) => [plan.x + ((i % 6) + 0.5) * plan.c, plan.y + (Math.floor(i / 6) + 0.5) * plan.c]), 90);
  }
  await page.waitForFunction(() => window.__bs.state === 'idle', null, { timeout: 40000 });
  const plan = await page.evaluate(() => { const bs = window.__bs; const b = bs.board; let best = null; for (let k = 0; k < 6; k++) { const p = window.__bot.planMove(bs.battle, 'expert', window.__bot.rng); if (!best || p.combos > best.combos) best = p; } return { path: best.path, combos: best.combos, x: b.x, y: b.y, c: b.cell }; });
  console.log('combos planned', plan.combos, 'len', plan.path.length);
  const pts = plan.path.map((i) => [plan.x + ((i % 6) + 0.5) * plan.c, plan.y + (Math.floor(i / 6) + 0.5) * plan.c]);
  const midDrag = touch.path(pts, +(process.env.MS || 100));
  if (process.env.RAFTER) await midDrag;
  const recP = page.evaluate(([ms, n]) => window.__rec(ms, n), [+(process.env.RMS || 150), +(process.env.RN || 40)]);
  await midDrag;
  const frames = await recP;
  const dir = out + '/rec'; fs.mkdirSync(dir, { recursive: true });
  frames.forEach((f, i) => fs.writeFileSync(`${dir}/f${String(i).padStart(3, '0')}.jpg`, Buffer.from(f.split(',')[1], 'base64')));
  console.log('frames', frames.length);
};
