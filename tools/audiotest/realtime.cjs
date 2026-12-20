// Realtime smoke test: real AudioContext, every API call, track switches, sfx storms.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const OUT = __dirname + '/out';
(async () => {
  execSync(`${__dirname}/../../node_modules/.bin/esbuild ${__dirname}/rt.js --bundle --format=iife --outfile=${OUT}/rt.bundle.js`);
  require('fs').writeFileSync(`${OUT}/rt.html`, '<!doctype html><body><button id=b>go</button><script src="rt.bundle.js"></script></body>');
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage();
  const errs = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); else console.log('  ' + m.text()); });
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await p.goto('file://' + OUT + '/rt.html');
  await p.click('#b'); // user gesture -> unlock
  await p.waitForFunction(() => window.DONE === true, null, { timeout: 120000 });
  console.log('errors:', errs.length ? errs : 'none');
  await b.close();
})();
