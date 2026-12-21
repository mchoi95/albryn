// Phone playtest driver: bundles an entry, opens it with iPhone-like touch emulation, runs a script.
// usage: node tools/play/run.cjs <entry.js> <script.cjs> [outdir]
const { chromium, devices } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
(async () => {
  const [entry, script, out = '/tmp/claude-0/s/919678816937/scratchpad/play' + (process.env.TAG ? '_' + process.env.TAG : '')] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const tmp = '/tmp/claude-0/s/919678816937/scratchpad/playbuild' + (process.env.TAG ? '_' + process.env.TAG : '');
  fs.mkdirSync(tmp, { recursive: true });
  execSync(`node_modules/.bin/esbuild ${entry} --bundle --format=iife --outfile=${tmp}/b.js --loader:.css=text`, { stdio: 'inherit' });
  const css = fs.readFileSync('assets/fonts/embedded.css', 'utf8');
  const ui = fs.existsSync('src/ui/style.css') ? fs.readFileSync('src/ui/style.css', 'utf8') : '';
  const pre = process.env.PRE || '';
  fs.writeFileSync(`${tmp}/i.html`, `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${css} html,body{margin:0;height:100%;background:#0c0a08;overflow:hidden;touch-action:none} ${ui}</style><script>${pre}</script></head><body><script src="b.js"></script></body></html>`);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices[process.env.DEV || 'iPhone 13'], deviceScaleFactor: +(process.env.DSF || 2) });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); else if (process.env.LOG) console.log('LOG', m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + '\n' + e.stack));
  await page.goto('file://' + tmp + '/i.html');
  await page.waitForFunction(() => window.__done === true, null, { timeout: 60000 }).catch(() => errs.push('timeout'));
  const cdp = await ctx.newCDPSession(page);
  // touch helpers
  const touch = {
    async down(x, y) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); },
    async move(x, y) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] }); },
    async up() { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
    async tap(x, y) { await this.down(x, y); await page.waitForTimeout(60); await this.up(); },
    // drag along points, sampling at ~60Hz with the given speed (cells/sec handled by caller)
    async path(pts, msPerSeg = 110) {
      await this.down(pts[0][0], pts[0][1]);
      await page.waitForTimeout(80);
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        const steps = Math.max(2, Math.round(msPerSeg / 16));
        for (let k = 1; k <= steps; k++) { await this.move(x0 + ((x1 - x0) * k) / steps, y0 + ((y1 - y0) * k) / steps); await page.waitForTimeout(16); }
      }
      await page.waitForTimeout(60);
      await this.up();
    },
  };
  const shot = async (name) => { await page.screenshot({ path: `${out}/${name}.png` }); };
  try { await require(require('path').resolve(script))({ page, touch, shot, out, errs }); }
  catch (e) { errs.push('SCRIPT ' + e.stack); }
  if (errs.length) console.log('ERRORS:\n' + errs.slice(0, 20).join('\n'));
  else console.log('no errors');
  await browser.close();
})();
