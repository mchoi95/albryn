// Builds dist/index.html: one self-contained file (JS, CSS, fonts inline).
const { execSync } = require('child_process');
const fs = require('fs');
const dev = process.argv.includes('--dev');
const D = process.env.OUTDIR || 'dist'; fs.mkdirSync(D, { recursive: true });
execSync(`node_modules/.bin/esbuild src/main.js --bundle --format=iife ${dev ? '' : '--minify'} --target=es2020 --outfile=${D}/app.js --loader:.css=text`, { stdio: 'inherit' });
const js = fs.readFileSync(`${D}/app.js`, 'utf8');
const fonts = fs.readFileSync('assets/fonts/embedded.css', 'utf8');
const css = fs.existsSync('src/ui/style.css') ? fs.readFileSync('src/ui/style.css', 'utf8') : '';
const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#0c0a08">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>Albryn — The Five Wellsprings</title>
<style>${fonts}
html,body{margin:0;height:100%;background:#0c0a08;overflow:hidden;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:none}
#meta,#battle{position:fixed;inset:0}
#battle:empty{display:none}
${css}</style>
</head><body><div id="meta"></div><div id="battle"></div>
<script>${js.replace(/<\/script/g, '<\\/script')}</script>
</body></html>`;
fs.writeFileSync(`${D}/index.html`, html);
fs.unlinkSync(`${D}/app.js`);
console.log(`${D}/index.html`, (html.length / 1024).toFixed(0) + ' KB');
