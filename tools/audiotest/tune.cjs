const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const OUT = __dirname + '/out';
(async () => {
  execSync(`${__dirname}/../../node_modules/.bin/esbuild ${__dirname}/harness.js --bundle --format=iife --outfile=${OUT}/harness.bundle.js`);
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + OUT + '/index.html');
  const res = {};
  for (const inst of ['harp', 'lute', 'dulcimer', 'recorder', 'shawm', 'horn', 'organ', 'choir', 'gurdy']) {
    for (const m of [43, 55, 67, 79, 91]) {
      if ((inst === 'recorder') && m < 60) continue;
      res[inst + ':' + m] = await p.evaluate(([i, m]) => window.renderNote(i, m), [inst, m]);
    }
  }
  fs.writeFileSync(OUT + '/notes.json', JSON.stringify(res));
  await b.close();
})();
