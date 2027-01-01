// Сборка для публикации и APK: node tools/build.js -> dist/www
// Если установлен пакет three, он кладётся внутрь и игра работает без интернета
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'dist', 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(root, 'src'), path.join(out, 'src'), { recursive: true });
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (!/^<!doctype/i.test(html)) html = '<!doctype html>\n' + html;
const three = path.join(root, 'node_modules', 'three', 'build', 'three.min.js');
if (fs.existsSync(three)) {
  fs.copyFileSync(three, path.join(out, 'three.min.js'));
  html = html.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/build\/three\.min\.js/, 'three.min.js');
  console.log('Three.js внутри сборки, интернет не нужен');
} else if (process.argv.includes('--offline')) {
  console.error('Нет node_modules/three. Сначала выполните npm install');
  process.exit(1);
} else console.log('Three.js берётся из интернета');
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('Готово: dist/www');
