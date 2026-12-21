// Story/map screenshot runner: builds the UI harness, opens a screen, taps through, screenshots.
// usage: TAG=story node tools/gallery/story_run.cjs out_prefix 'qs' 'tap,tap,shot,...'
//   steps: a number = tap the centre of that selector index... simpler: 't' tap tableau, 's' screenshot,
//   'w500' wait 500ms, 'c<selector>' click selector, 'y<px>' scroll the map to px
const { chromium, devices } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
(async () => {
  const [prefix, qs, steps = 's'] = process.argv.slice(2);
  const tmp = '/tmp/claude-0/s/919678816937/scratchpad/ui' + (process.env.TAG ? '_' + process.env.TAG : '');
  fs.mkdirSync(tmp, { recursive: true });
  if (!process.env.NOBUILD) {
    execSync(`node_modules/.bin/esbuild tools/gallery/ui.js --bundle --format=iife --outfile=${tmp}/b.js`, { stdio: 'inherit' });
    const fonts = fs.readFileSync('assets/fonts/embedded.css', 'utf8');
    const css = fs.readFileSync('src/ui/style.css', 'utf8');
    fs.writeFileSync(`${tmp}/i.html`, `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${fonts}
html,body{margin:0;height:100%;background:#0c0a08;overflow:hidden;touch-action:none;user-select:none}#meta,#battle{position:fixed;inset:0}#battle:empty{display:none}${css}</style></head><body><div id="meta"></div><div id="battle"></div><script src="b.js"></script></body></html>`);
  }
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices[process.env.DEV || 'iPhone 13'], deviceScaleFactor: +(process.env.DSF || 2) });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  await page.goto('file://' + tmp + '/i.html?' + qs);
  await page.waitForFunction(() => window.__done === true, null, { timeout: 60000 }).catch(() => errs.push('timeout'));
  let n = 0;
  for (const st of steps.split(',')) {
    if (st === 's') { await page.screenshot({ path: `${prefix}${n++}.png` }); }
    else if (st === 't') { await page.tap('.page:last-child .speech').catch((e) => errs.push('tap ' + e.message)); await page.waitForTimeout(120); }
    else if (st === 'T') { await page.tap('.page:last-child .speech').catch(() => {}); await page.waitForTimeout(60); await page.tap('.page:last-child .speech').catch(() => {}); await page.waitForTimeout(500); }
    else if (st[0] === 'w') await page.waitForTimeout(+st.slice(1));
    else if (st[0] === 'c') { await page.tap(st.slice(1)).catch((e) => errs.push('click ' + e.message)); await page.waitForTimeout(300); }
    else if (st[0] === 'e') { await page.evaluate(st.slice(1)).catch((e) => errs.push('eval ' + e.message)); }
  }
  const log = await page.evaluate(() => window.__log && window.__log.slice(-12));
  console.log('log:', JSON.stringify(log));
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no errors');
  await browser.close();
})();
