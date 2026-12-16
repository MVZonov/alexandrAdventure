const fs = require('fs');
const path = require('path');
const root = __dirname;
const img = (file, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, 'assets', 'img', file)).toString('base64');
const assets = {
  __IMG_SANYA__: img('sanya.png', 'image/png'),
  __IMG_RUSLAN__: img('ruslan.png', 'image/png'),
  __IMG_VITYA__: img('vitya.png', 'image/png'),
  __IMG_QUEEN__: img('queen.png', 'image/png'),
  __IMG_VOVAN__: img('vovan.png', 'image/png'),
  __IMG_CHUKHONYA__: img('chukhonya.png', 'image/png'),
  __IMG_BEERMUG__: img('beermug.png', 'image/png'),
  __BG_BIRMAG__: img('bg-birmag.jpg', 'image/jpeg'),
  __BG_WORKSHOP__: img('bg-workshop.jpg', 'image/jpeg'),
  __BG_STREET__: img('bg-street.jpg', 'image/jpeg'),
  __BG_GLAMOUR__: img('bg-glamour.jpg', 'image/jpeg'),
  __BG_RAP__: img('bg-rap.jpg', 'image/jpeg'),
  __BG_MARKET__: img('bg-market.jpg', 'image/jpeg'),
  __BG_BAR__: img('bg-bar.jpg', 'image/jpeg'),
  __AUDIO_VITEK__: 'data:audio/mpeg;base64,' + fs.readFileSync(path.join(root, 'assets', 'vitek-song.mp3')).toString('base64')
};
let html = fs.readFileSync(path.join(root, 'src', 'index.template.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src', 'style.css'), 'utf8');
const parts = ['data.js', 'audio.js', 'games.js', 'ui.js'].map(f => fs.readFileSync(path.join(root, 'src', f), 'utf8')).join('\n');
const js = "(function(){\n'use strict';\n" + parts + "\n})();";
html = html.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
for (const k of Object.keys(assets)) html = html.split(k).join(assets[k]);
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('built index.html', fs.statSync(path.join(root, 'index.html')).size, 'bytes');
