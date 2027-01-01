// Проверка всей игры без браузера: node tools/test-game.js
// Настоящие модули, заглушки вместо Three.js и страницы. Графику это не проверяет.
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const scripts = [...html.matchAll(/src="(src\/[^"]+)"/g)].map(m => m[1]);

// Все модули на месте и все элементы, к которым обращается код, есть на странице
for (const f of scripts) assert(fs.existsSync(path.join(root, f)), 'нет файла ' + f);
const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
for (const f of scripts)
  for (const m of read(f).matchAll(/(?:\$|getElementById)\('([\w-]+)'\)/g)) assert(ids.has(m[1]), f + ': нет элемента #' + m[1]);

const any = () => { const c = {}; return new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : (k in c ? c[k] : (c[k] = any())), set: (t, k, v) => (c[k] = v, true), construct: () => any(), apply: () => any() }); };
function play(store, frames) {
  const elements = {}, keys = [];
  const element = () => ({ style: {}, hidden: false, textContent: '', width: 220, height: 220, append() {}, setAttribute() {},
    addEventListener() {}, querySelectorAll: () => [], getContext: () => any(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 120 }),
    click() { if (this.onclick) this.onclick(); } });
  const get = id => elements[id] || (elements[id] = element());
  const ctx = { console, Math, Map, THREE: any(), innerWidth: 844, innerHeight: 390, requestAnimationFrame() {},
    matchMedia: () => ({ matches: false }), navigator: { userAgent: 'Android' }, location: { reload() { ctx.reloaded = true; } },
    document: { getElementById: get, createElement: element, addEventListener() {}, hidden: false },
    localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
  ctx.window = ctx;
  ctx.addEventListener = (name, h) => { if (name === 'keydown') keys.push(h); };
  vm.createContext(ctx);
  for (const f of scripts) {
    vm.runInContext(read(f), ctx, { filename: f });
    if (f === 'src/core/engine.js') vm.runInContext(`WOA.createEngine = () => ({ scene: new THREE.Scene(), camera: new THREE.Camera(),
      setQuality() {}, setIndoor() {}, setFps() {}, setAuto() {}, paused: false, start(u) { window.frame = u; } })`, ctx);
  }
  assert(ctx.frame, 'игра не запустилась: ' + get('msg').textContent);
  const press = code => keys.forEach(h => h({ code, repeat: false }));
  for (let i = 0; i < frames; i++) {
    if (i % 40 === 0) ['KeyJ', 'KeyK', 'KeyQ'].forEach(press);
    if (i % 90 === 20) press('KeyE');
    if (i % 70 === 5) press('KeyR');
    if (i % 50 === 0) press('KeyF');
    ctx.frame(1 / 60, i / 60);
  }
  return { ctx, get };
}

// Новая игра, бой, все окна
const store = {};
const first = play(store, 900);
for (const [open, sheet, close] of [['heroBtn', 'sheet', 'sheetClose'], ['bagBtn', 'bag', 'bagClose'], ['journalBtn', 'journal', 'journalClose'], ['minimap', 'map', 'mapClose']]) {
  first.get(sheet).hidden = true;
  first.get(open).click();
  assert(first.get(sheet).hidden === false, 'открывается ' + sheet);
  first.get(close).click();
  assert(first.get(sheet).hidden === true, 'закрывается ' + sheet);
}
for (const key of ['woa.pos', 'woa.progress', 'woa.items']) assert(key in store, 'сохраняется ' + key);

// Перезапуск: герой там же, где был
store['woa.hero'] = JSON.stringify({ race: 'dwarf', build: 2 });
store['woa.pos'] = JSON.stringify({ x: 600, z: -20, yaw: 1, camera: 2, hp: 0.5, sta: 0.5 });
const second = play(store, 60);
const pos = JSON.parse(store['woa.pos']);
assert(pos.x === 600 && pos.z === -20 && pos.camera === 2, 'позиция восстановлена');

// Новая игра стирает прогресс после подтверждения
second.get('menuBtn').click();
second.get('reset').click();
assert('woa.progress' in store && !second.ctx.reloaded, 'одно нажатие не стирает');
second.get('reset').click();
assert(!('woa.progress' in store) && !('woa.pos' in store) && second.ctx.reloaded, 'новая игра');
console.log('игра целиком: всё пройдено');
