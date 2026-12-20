const { chromium } = require('playwright');
const { execSync } = require('child_process');
const OUT = __dirname + '/out';
(async () => {
  execSync(`${__dirname}/../../node_modules/.bin/esbuild ${__dirname}/harness.js --bundle --format=iife --outfile=${OUT}/harness.bundle.js`);
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('file://' + OUT + '/index.html');
  const names = process.argv.slice(2);
  for (const n of names) {
    const secs = +(process.env.SECS || 30);
    const r = await p.evaluate(([n, s]) => window.renderParts(n, s), [n, secs]);
    console.log('==', n); for (const x of r) console.log(`  ${x.i.toString().padStart(2)} ${x.inst.padEnd(10)} ${x.layer.padEnd(8)} ${x.db}  (${x.active}% active) ${x.ms}ms`);
  }
  await b.close();
})();
