// Проверка мира: node tools/test-world.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
const load = f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
['config', 'world/noise', 'world/merge', 'world/zones', 'combat/combat', 'items/inventory', 'player/physics'].forEach(load);
const fake = () => { const c = {}; return new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k in c ? c[k] : (c[k] = fake())), set: (t, k, v) => (c[k] = v, true), construct: () => fake(), apply: () => fake() }); };
global.THREE = fake();
['world/structures', 'world/regions', 'world/npcs'].forEach(load);
WOA.makeHero = () => fake();
WOA.normalize = x => x;
WOA.createStructures({ add() {}, remove() {} });
WOA.createRegions({ add() {} });
const world = WOA.createInteractions({ add() {} }, { opened: () => [], mark: () => null });
// К каждой точке действия и точке перемещения можно подойти
const free = (x, z, r) => WOA.colliders.every(c => c.foe || Math.hypot(x - c.x, z - c.z) > c.r + r - 0.01);
for (const s of world.spots) {
  let ok = false;
  for (let a = 0; a < 6.3; a += 0.2)
    for (let d = 0.8; d < s.r; d += 0.2) ok = ok || free(s.x + Math.sin(a) * d, s.z + Math.cos(a) * d, 0.5);
  assert(ok, 'можно подойти: ' + s.label + ' ' + s.x + ',' + s.z);
}
for (const [x, z] of [[0, 7], [-55, -65], [30, -88], [-92, -12], [592, 14], [-95, -12]]) assert(free(x, z, 0.5) && WOA.noise.height(x, z) > -2, 'точка появления ' + x + ',' + z);
assert(WOA.zones.name(0, 0) === 'Деревня людей' && WOA.zones.name(600, 0) === 'Забытые катакомбы', 'названия зон');
const p = WOA.physics.create(592, 14);
for (let i = 0; i < 600; i++) WOA.physics.step(p, { x: -1, y: 0 }, 0, 1 / 60, 'human');
assert(p.x >= 588, 'стены подземелья');
const I = WOA.items, inv = I.fresh();
assert(!I.buy(inv, 'bow', 2, 150), 'без осколков не купить');
assert(I.openChest(inv, 'dungeon', () => 0.1).length === 2 && !I.openChest(inv, 'dungeon'), 'сундук один раз');
inv.shards = 200;
const n = inv.items.length;
assert(I.buy(inv, 'bow', 2, 150) && inv.items.length === n + 1 && inv.shards === 50, 'покупка');
assert(I.reforge(inv, 1) && I.find(inv, 1).rarity === 1 && inv.shards === 20 && !I.reforge(inv, 1), 'перековка');
assert.deepStrictEqual(I.load(JSON.parse(JSON.stringify(inv))).opened, ['dungeon'], 'сундуки запоминаются');
console.log('мир: всё пройдено');
