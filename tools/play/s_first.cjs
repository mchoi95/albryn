module.exports = async ({ page, touch, shot }) => {
  await page.waitForTimeout(2500);
  await shot('b0');
  const L = await page.evaluate(() => { const b = window.__bs.board; return { x: b.x, y: b.y, c: b.cell }; });
  const cc = (c, r) => [L.x + (c + 0.5) * L.c, L.y + (r + 0.5) * L.c];
  await touch.path([cc(0, 4), cc(1, 4), cc(2, 4), cc(3, 3), cc(4, 3), cc(5, 4)], 140);
  await page.waitForTimeout(500);
  await shot('b1');
  await page.waitForTimeout(1200);
  await shot('b2');
  await page.waitForTimeout(3000);
  await shot('b3');
};
