// Проверка сохранений и расчётов карты: node tools/test-save.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
const store = {};
global.localStorage = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const load = f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
['config', 'world/noise', 'world/zones', 'quests/quests', 'save/save', 'ui/maplogic'].forEach(load);
const S = WOA.save, M = WOA.maplogic, Q = WOA.quests;

const hero = { x: 26.123, z: -90, yaw: 1.5 }, f = { hp: 50, maxHp: 100, stamina: 30, maxStamina: 90, dead: false };
assert(S.write('woa.pos', S.pack(hero, f, 2)), 'запись');
let p = S.position(S.read('woa.pos'));
assert(p.x === 26.12 && p.z === -90 && p.camera === 2 && p.hp === 0.5 && Math.abs(p.sta - 0.33) < 0.01, 'восстановление');
assert(S.position(S.pack({ x: 600, z: -20, yaw: 0 }, f, 0)).x === 600, 'в подземелье');
assert(S.position(S.pack(hero, Object.assign({}, f, { dead: true }), 0)).z === 7, 'павший в деревне');
for (const bad of [null, 5, {}, { x: 'a', z: 0 }, { x: 999, z: 0 }, { x: 600, z: 200 }, { x: 200, z: 200 }, { x: NaN, z: 0 }])
  assert(S.position(bad) === null, 'испорченное сохранение ' + JSON.stringify(bad));
assert(S.position({ x: 0, z: 0, hp: -5 }).hp === 0.05, 'здоровье не ноль');
store['woa.items'] = '{не json';
assert(S.read('woa.items') === null, 'мусор не ломает игру');
store['woa.quality'] = '"low"';
S.wipe();
assert(S.GAME.every(k => !(k in store)) && 'woa.quality' in store, 'новая игра');
assert(!S.write('woa.pos', { x: 1, z: 1 }) && !('woa.pos' in store), 'после сброса не пишет');

// Карта: то, что прямо перед камерой, на миникарте сверху
for (const yaw of [0, 0.6, 2.5, -1.2]) {
  const [u, v] = M.project(-Math.sin(yaw) * 10, -Math.cos(yaw) * 10, yaw);
  assert(Math.abs(u) < 1e-9 && Math.abs(v + 10) < 1e-9, 'вперёд это вверх');
  const d = WOA_right(yaw), [a, b] = M.project(d[0] * 10, d[1] * 10, yaw);
  assert(Math.abs(a - 10) < 1e-9 && Math.abs(b) < 1e-9, 'вправо это вправо');
}
function WOA_right(yaw) { return [Math.cos(yaw), -Math.sin(yaw)]; }

const npcs = [{ id: 'elder', name: 'Радим', x: -6, z: -3 }, { id: 'lien', name: 'Лиэн', x: -55, z: -72 }, { id: 'torgrim', name: 'Торгрим', x: 26, z: -100 }, { id: 'mila', name: 'Мила', x: 8, z: -4 }];
const chests = [['dungeon', 600, -35], ['forest', -106, 62]];
const c = { player: { x: 0, z: 0 }, opened: [], npcs, chests, enemies: [{ key: 'bandit', x: -40, z: -40, hp: 10 }, { key: 'bandit', x: -20, z: -20, hp: 0 }] };
const s = Q.fresh();
assert(M.goals(s, c)[0].label === 'Радим', 'без заданий ведём к тому, кто даёт');
Q.accept(s, 'bandits');
assert(M.goals(s, c)[0].x === -40, 'ближайший живой противник');
for (let i = 0; i < 3; i++) Q.killed(s, 'bandit');
assert(M.goals(s, c)[0].label === 'Радим', 'сдать задание');
s.active = { depths: 0 };
assert(M.goals(s, c)[0].label === 'Вход в катакомбы', 'снаружи ведём ко входу');
c.player = { x: 595, z: 0 };
assert(M.goals(s, c)[0].label === 'Сундук', 'внутри ведём к сундуку');
c.opened = ['dungeon'];
assert(M.goals(s, c)[0].label === 'Выход наружу', 'обратно через выход');
console.log('сохранения и карта: всё пройдено');
