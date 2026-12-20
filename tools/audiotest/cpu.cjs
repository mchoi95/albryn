const { chromium } = require('playwright');
const { execSync } = require('child_process');
const OUT = __dirname + '/out';
(async () => {
  execSync(`${__dirname}/../../node_modules/.bin/esbuild ${__dirname}/harness.js --bundle --format=iife --outfile=${OUT}/harness.bundle.js`);
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + OUT + '/index.html');
  for (const n of process.argv.slice(2)) {
    const r = await p.evaluate(async ([n]) => { const x = await window.renderTrack(n, 22, 1); return { ms: x.renderMs }; }, [n]);
    console.log(n.padEnd(18), 'render', Math.round(r.ms), 'ms for 22s =', (100 * r.ms / 22000).toFixed(1) + '% of realtime (desktop core)');
  }
  await b.close();
})();
