// Проверка предметов и дальнего боя: node tools/test-items.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
global.WOA = {};
for (const f of ['combat/combat', 'items/inventory', 'rpg/progress'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const I = WOA.items, C = WOA.combat;
const base = () => WOA.rpg.stats(WOA.rpg.fresh(), { hp: 100, str: 10, def: 10, agi: 12, int: 14, sta: 12 });
const inv = I.fresh();
let s = I.apply(inv, base());
assert(s.def === 14 && s.take === 0.1, 'броня и щит дают защиту');
I.equip(inv, I.best(inv, 'bow'));
assert(inv.equip.shield === 0 && I.apply(inv, base()).take === 0.2, 'лук снимает щит');
I.equip(inv, 7);
assert(I.BASES[I.find(inv, inv.equip.weapon).base].weapon === 0, 'щит возвращает меч');
assert(!I.upgrade(inv, 1), 'нет осколков');
inv.shards = 100;
assert(I.upgrade(inv, 1) && I.apply(inv, base()).power > 1 && inv.shards === 90, 'улучшение');
assert(!I.dismantle(inv, 1) && !I.dismantle(inv, 2), 'надетое и последнее оружие не разобрать');
assert(I.loot(inv, 'boss', () => 0.1).includes('Артефакт: Корона владыки'), 'добыча с босса');
assert(!I.loot(inv, 'boss', () => 0.1).some(n => n.startsWith('Артефакт')), 'артефакт не дублируется');
const crown = inv.items.find(i => i.base === 'crown');
I.equip(inv, crown.uid);
assert(I.apply(inv, base()).hp === 120 && I.apply(inv, base()).dmg > 1.1, 'артефакт действует');
I.giveArtifact(inv, 'ward'); I.giveArtifact(inv, 'fang');
for (const k of ['ward', 'fang']) I.equip(inv, inv.items.find(i => i.base === k).uid);
assert(inv.equip.art1 && inv.equip.art2 && inv.equip.art1 !== inv.equip.art2, 'два слота артефактов');
assert.deepStrictEqual(I.load(JSON.parse(JSON.stringify(inv))), inv, 'сохранение восстанавливается');
assert(I.load({ items: [{ uid: 1, base: 'нет' }], equip: { weapon: 1 } }).equip.weapon > 0, 'испорченное сохранение');
// Лук и посох
for (const key of ['bow', 'staff']) {
  const bag = I.fresh();
  I.equip(bag, I.best(bag, key));
  const f = C.create(I.apply(bag, base())), pos = { x: 0, z: 0, yaw: 0 }, foe = { x: 0, z: 10, r: 0.6, hp: 500 }, shots = [];
  f.weapon = I.BASES[key].weapon;
  C.attack(f, 'light');
  let hits = 0;
  for (let i = 0; i < 120; i++) {
    for (const e of C.update(f, pos, [foe], 1 / 60)) if (e.shot) shots.push(e.shot); else hits++;
    hits += C.moveShots(f, shots.filter(x => !x.done), [foe], 1 / 60).length;
  }
  assert(shots.length === 1 && hits === 1 && foe.hp < 500, key + ': один выстрел — одно попадание');
}
console.log('предметы: всё пройдено');
