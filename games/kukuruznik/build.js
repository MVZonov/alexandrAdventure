const fs = require('fs');
const path = require('path');
const root = __dirname;
const img = (file, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, 'assets', 'img', file)).toString('base64');
const assets = {
  __IMG_SANYA__: img('sanya.png', 'image/png')
};
let html = fs.readFileSync(path.join(root, 'src', 'index.template.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src', 'style.css'), 'utf8');
const parts = ['data.js', 'audio.js', 'game.js', 'ui.js'].map(f => fs.readFileSync(path.join(root, 'src', f), 'utf8')).join('\n');
const js = "(function(){\n'use strict';\n" + parts + "\n})();";
html = html.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
for (const k of Object.keys(assets)) html = html.split(k).join(assets[k]);
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('built index.html', fs.statSync(path.join(root, 'index.html')).size, 'bytes');
