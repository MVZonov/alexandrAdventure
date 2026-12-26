const fs = require('fs');
const path = require('path');
const repoRoot = path.resolve(__dirname, '..', '..');
const out = path.resolve(process.argv[2] || path.join(repoRoot, '_site'));
const copies = [
  ['games/tma/index.html', 'index.html'],
  ['games/alexandrAdventure/index.html', 'games/friday/index.html'],
  ['games/alexandrBrawl/index.html', 'games/brawl/index.html'],
  ['games/serdce-chukhoni/index.html', 'games/chukhonya/index.html'],
  ['games/kartochnaya-draka/index.html', 'games/polvtorogo/index.html'],
  ['games/kukuruznik/index.html', 'games/kukuruznik/index.html']
];
const bridge = fs.readFileSync(path.join(__dirname, 'src', 'game-bridge.html'), 'utf8');
const ver = process.env.SITE_VER || Date.now().toString(36);
fs.rmSync(out, { recursive: true, force: true });
for (const [src, dst] of copies) {
  const from = path.join(repoRoot, src);
  if (!fs.existsSync(from)) throw new Error('missing ' + src);
  const to = path.join(out, dst);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  let html = fs.readFileSync(from, 'utf8');
  if (dst === 'index.html') {
    // Версия сайта нужна хабу для ?v=... в ссылках на игры (сброс кэша WebView).
    html = html.split('__SITE_VER__').join(ver);
  } else if (!html.includes('telegram-web-app.js')) {
    // Telegram-мостик (BackButton + fullscreen) — только в опубликованных копиях игр;
    // исходники в репозитории остаются офлайн-файлами без внешних ссылок.
    html = html.replace(/<\/body>/i, function () { return bridge + '\n</body>'; });
  }
  fs.writeFileSync(to, html);
  console.log('copied', src, '->', dst);
}
console.log('site ready:', out, 'ver:', ver);
