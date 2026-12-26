const fs = require('fs');
const path = require('path');
const root = __dirname;
const icons = {
  __ICON_FRIDAY__: 'friday.png',
  __ICON_BRAWL__: 'brawl.png',
  __ICON_CHUKHONYA__: 'chukhonya.png',
  __ICON_POLVTOROGO__: 'polvtorogo.png',
  __ICON_KUKURUZNIK__: 'kukuruznik.png'
};
let html = fs.readFileSync(path.join(root, 'src', 'index.template.html'), 'utf8');
for (const k of Object.keys(icons)) {
  const b64 = fs.readFileSync(path.join(root, 'icons', icons[k])).toString('base64');
  html = html.split(k).join('data:image/png;base64,' + b64);
}
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('built games/tma/index.html', fs.statSync(path.join(root, 'index.html')).size, 'bytes');
