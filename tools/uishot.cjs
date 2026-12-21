// usage: node tools/uishot.cjs out_prefix "s=title" "s=map" ...  [W=390 H=844 env]
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
(async () => {
  const [prefix, ...shots] = process.argv.slice(2);
  const W = +(process.env.W || 390), H = +(process.env.H || 844);
  const tmp = '/tmp/claude-0/s/919678816937/scratchpad/ui' + (process.env.TAG ? '_' + process.env.TAG : '');
  fs.mkdirSync(tmp, { recursive: true });
  execSync(`node_modules/.bin/esbuild tools/gallery/ui.js --bundle --format=iife --outfile=${tmp}/b.js`, { stdio: 'inherit' });
  const fonts = fs.readFileSync('assets/fonts/embedded.css', 'utf8');
  const css = fs.readFileSync('src/ui/style.css', 'utf8');
  fs.writeFileSync(`${tmp}/i.html`, `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${fonts}
html,body{margin:0;height:100%;background:#0c0a08;overflow:hidden;touch-action:none;user-select:none}#meta,#battle{position:fixed;inset:0}#battle:empty{display:none}${css}</style></head><body><div id="meta"></div><div id="battle"></div><script src="b.js"></script></body></html>`);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: true, isMobile: true });
  for (const [i, qs] of shots.entries()) {
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
    const t0 = Date.now();
    await page.goto('file://' + tmp + '/i.html?' + qs);
    await page.waitForFunction(() => window.__done === true, null, { timeout: 60000 }).catch(() => errs.push('timeout'));
    if (process.env.SCROLL) await page.evaluate((y) => { const b = document.querySelector('.page:last-child .pbody') || document.querySelector('.pbody'); if (b) b.scrollTop = y; }, +process.env.SCROLL), await page.waitForTimeout(500);
    if (process.env.CLICK) { await page.click(process.env.CLICK).catch((e) => errs.push('click ' + e.message)); await page.waitForTimeout(+(process.env.CW || 1200)); }
    await page.screenshot({ path: `${prefix}${i}.png` });
    console.log(qs, (Date.now() - t0) + 'ms', errs.join(' | '));
    await page.close();
  }
  await browser.close();
})();
