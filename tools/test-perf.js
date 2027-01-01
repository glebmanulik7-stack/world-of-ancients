// Проверка оптимизации: node tools/test-perf.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
const load = f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
['config', 'core/perf', 'world/noise', 'world/merge', 'player/physics'].forEach(load);

const s = WOA.perf.createScaler();
for (let i = 0; i < 4; i++) assert(!s.sample(5, 60), 'первые замеры не в счёт');
assert(!s.sample(20, 60) && !s.sample(20, 60) && s.sample(20, 60) && Math.abs(s.scale - 0.85) < 1e-9, 'снижает чёткость');
for (let i = 0; i < 60; i++) s.sample(10, 60);
assert(Math.abs(s.scale - 0.55) < 1e-9, 'не ниже предела');
for (let i = 0; i < 200; i++) s.sample(60, 60);
assert(s.scale === 1, 'возвращает чёткость');
for (let i = 0; i < 20; i++) s.sample(30, 30);
assert(s.scale === 1, '30 кадров при лимите 30 это норма');

const q = WOA.perf.defaultQuality;
assert(q({ userAgent: 'Android', deviceMemory: 3 }) === 'low' && q({ userAgent: 'Android', deviceMemory: 8, hardwareConcurrency: 8 }) === 'medium');
assert(q({ userAgent: 'Windows', hardwareConcurrency: 2 }) === 'medium');

const tri = { position: [0, 0, 0, 1, 0, 0, 0, 1, 0], normal: [0, 0, 1, 0, 0, 1, 0, 0, 1], index: null };
const m = WOA.concatGeometry([tri, Object.assign({}, tri, { index: [2, 1, 0] })]);
assert(m.position.length === 18 && m.normal.length === 18 && m.index.join() === '0,1,2,5,4,3', 'склейка фигур');

// Сетка находит все препятствия, которые нашла бы полная проверка
let n = 0;
const rnd = () => WOA.noise.hash(++n, 3);
for (let i = 0; i < 900; i++) WOA.colliders.push({ x: rnd() * 260 - 130, z: rnd() * 260 - 130, r: 0.3 + rnd() * 3.5, top: 9 });
let checked = 0;
for (let i = 0; i < 3000; i++) {
  const x = rnd() * 270 - 135, z = rnd() * 270 - 135, near = WOA.physics.near(x, z);
  checked += near.length;
  for (const c of WOA.colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.5) assert(near.includes(c), 'пропущено препятствие');
}
WOA.colliders.push({ x: 600, z: 0, r: 1, top: 9 });
assert(WOA.physics.near(600, 0).length === 1, 'добавленное позже тоже учитывается');
console.log('оптимизация: всё пройдено; препятствий на проверку в среднем', (checked / 3000).toFixed(1), 'из 900');
