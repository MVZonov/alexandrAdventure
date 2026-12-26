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

/* ---------- Telegram Mini App build (telegram.html) ---------- */
const tgHead = [
  '<script src="https://telegram.org/js/telegram-web-app.js"></script>',
  '<style>',
  'html, body { height: var(--tg-viewport-stable-height, 100%); }',
  '#rotate { height: var(--tg-viewport-stable-height, 100%); }',
  '</style>'
].join('\n');

const tgInit = [
  '<script>',
  '(function () {',
  '  var tg = window.Telegram && window.Telegram.WebApp;',
  '  if (!tg) return;',
  '  function safe(fn) { try { fn(); } catch (e) {} }',
  '  safe(function () { tg.ready(); });',
  '  safe(function () { tg.expand(); });',
  '  safe(function () { if (typeof tg.disableVerticalSwipes === "function") tg.disableVerticalSwipes(); });',
  '  safe(function () { if (typeof tg.setHeaderColor === "function") tg.setHeaderColor("#0b1a2c"); });',
  '  safe(function () { if (typeof tg.setBackgroundColor === "function") tg.setBackgroundColor("#0b1a2c"); });',
  '  safe(function () {',
  '    if (typeof tg.onEvent === "function") {',
  '      tg.onEvent("viewportChanged", function () { window.dispatchEvent(new Event("resize")); });',
  '    }',
  '  });',
  '  document.addEventListener("click", function onClick(e) {',
  '    var t = e.target;',
  '    if (!t || !t.closest || !t.closest("#btnPlay")) return;',
  '    document.removeEventListener("click", onClick, true);',
  '    safe(function () {',
  '      if (typeof tg.requestFullscreen === "function" && (!tg.isVersionAtLeast || tg.isVersionAtLeast("8.0"))) tg.requestFullscreen();',
  '    });',
  '  }, true);',
  '})();',
  '</script>'
].join('\n');

let tgHtml = html
  .replace('</head>', () => tgHead + '\n</head>')
  .replace('</body>', () => tgInit + '\n</body>');
fs.writeFileSync(path.join(root, 'telegram.html'), tgHtml);
console.log('built telegram.html', fs.statSync(path.join(root, 'telegram.html')).size, 'bytes');
