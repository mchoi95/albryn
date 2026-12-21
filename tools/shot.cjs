// usage: node tools/shot.cjs <entry.js> <out.png> [width] [height] [scale]
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs'); const path = require('path');
(async () => {
  const [entry, out, w = 900, h = 900, sc = 1] = process.argv.slice(2);
  const tmp = '/tmp/claude-0/s/919678816937/scratchpad/shot' + (process.env.TAG ? '_' + process.env.TAG : '');
  fs.mkdirSync(tmp, { recursive: true });
  execSync(`node_modules/.bin/esbuild ${entry} --bundle --format=iife --outfile=${tmp}/b.js`, { stdio: 'inherit' });
  const css = fs.readFileSync('assets/fonts/embedded.css', 'utf8');
  fs.writeFileSync(`${tmp}/i.html`, `<!doctype html><html><head><style>${css} body{margin:0;background:#0c0a08}</style></head><body><script src="b.js"></script></body></html>`);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +sc });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  await page.goto('file://' + tmp + '/i.html');
  await page.waitForFunction(() => window.__done === true, null, { timeout: 60000 }).catch(() => errs.push('timeout'));
  await page.screenshot({ path: out });
  if (errs.length) console.log(errs.join('\n'));
  await browser.close();
})();
