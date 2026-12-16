const fs = require('fs');
const path = require('path');
const root = __dirname;
const img = (file, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, 'assets', file)).toString('base64');
const assets = {
  __IMG_SANYA__: img('sanya-head.png', 'image/png'),
  __IMG_RUS__: img('rus-head-cut.png', 'image/png'),
  __IMG_VITYA__: img('vitya-head-user.png', 'image/png'),
  __IMG_BEERMUG__: img('beermug-front.png', 'image/png'),
  __IMG_QUEENCUT__: img('queen-cut.png', 'image/png'),
  __IMG_VLAD__: img('vladimir-cut.png', 'image/png'),
  __AUDIO_VITEK__: 'data:audio/mpeg;base64,' + fs.readFileSync(path.join(root, 'assets', 'vitek-song.mp3')).toString('base64')
};
let html = fs.readFileSync(path.join(root, 'src', 'index.template.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src', 'style.css'), 'utf8');
const parts = ['core.js', 'update.js', 'draw.js', 'ui.js'].map(f => fs.readFileSync(path.join(root, 'src', f), 'utf8')).join('\n');
const js = "(function(){\n'use strict';\n" + parts + "\n})();";
html = html.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
for (const k of Object.keys(assets)) html = html.split(k).join(assets[k]);
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('built index.html', fs.statSync(path.join(root, 'index.html')).size, 'bytes');
