// Party-row close-ups of the living faces: neutral, blink, glance, wince, fierce.
module.exports = async ({ page, shot, out }) => {
  await page.waitForFunction(() => window.__bs && window.__bs.state === 'idle', null, { timeout: 30000 });
  const r = await page.evaluate(() => { const b = window.__bs; return { x: b.partyX, y: b.partyY - 6, w: b.slotW * 5, h: b.partyH + 12 }; });
  const clip = { x: r.x, y: r.y, width: r.w, height: r.h };
  const states = {
    neutral: 'for (const h of b.heroViews) { h.nextBlink = 99; h.glanceT = 99; h.gazeTo = h.sp.gaze.slice(); }',
    blink: 'for (const h of b.heroViews) { h.blinkT = 0.08; }',
    glance: 'b.heroViews.forEach((h, i) => { h.gazeTo = [i % 2 ? -1 : 1, -0.4]; h.ex.gaze = h.gazeTo.slice(); h.nextBlink = 99; h.blinkT = -1; })',
    wince: 'for (const h of b.heroViews) { h.wince = 1.3; h.blinkT = -1; }',
    fierce: 'for (const h of b.heroViews) { h.wince = 0; h.fierce = 2; }',
  };
  for (const [k, code] of Object.entries(states)) {
    await page.evaluate((code) => { const b = window.__bs; new Function('b', code)(b); }, code);
    await page.waitForTimeout(k === 'blink' ? 10 : 120);
    await page.screenshot({ path: `${out}/face_${k}.png`, clip });
  }
};
