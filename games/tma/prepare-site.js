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
fs.rmSync(out, { recursive: true, force: true });
for (const [src, dst] of copies) {
  const from = path.join(repoRoot, src);
  if (!fs.existsSync(from)) throw new Error('missing ' + src);
  const to = path.join(out, dst);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  console.log('copied', src, '->', dst);
}
console.log('site ready:', out);
