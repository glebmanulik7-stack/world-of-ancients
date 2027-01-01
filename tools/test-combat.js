// Проверка боевой логики: node tools/test-combat.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
global.WOA = {};
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/combat/combat.js'), 'utf8'));
const C = WOA.combat, stats = { hp: 100, str: 10, def: 10, agi: 10, sta: 12 };
const pos = { x: 0, z: 0, yaw: 0 }, foe = (z = 2) => ({ x: 0, z, r: .55, hp: 500 });
const run = (f, targets, sec) => { const ev = []; for (let i = 0; i < sec * 60; i++) ev.push(...C.update(f, pos, targets, 1 / 60)); return ev; };
let f = C.create(stats), t = foe();
C.attack(f, 'light');
assert(run(f, [t], .1).length === 0, 'замах ещё не бьёт');
assert(run(f, [t], 1).length === 1 && t.hp === 488, 'один удар — одно попадание');
for (const far of [foe(6), foe(-2)]) { C.attack(f, 'light'); assert(run(f, [far], 1).length === 0, 'далеко и за спиной — мимо'); }
f = C.create(stats); t = foe();
C.attack(f, 'light');
let combo = [];
for (let i = 0; i < 120; i++) { C.attack(f, 'light'); combo.push(...C.update(f, pos, [t], 1 / 60)); if (combo.length === 3) break; }
assert(combo.length === 3 && combo[2].dmg > combo[0].dmg, 'комбо из трёх');
f = C.create(stats); f.stamina = 5;
assert(!C.attack(f, 'heavy'), 'без выносливости нет удара');
run(f, [], 2); assert(f.stamina > 40, 'выносливость восстанавливается');
const src = { x: 0, z: 2 };
f = C.create(stats); C.setBlock(f, true); run(f, [], .1);
assert(C.receive(f, pos, src, 22) === 'parry' && f.hp === 100 && f.counter > 0, 'парирование');
C.setBlock(f, false); t = foe(); C.attack(f, 'light'); run(f, [t], 1); assert(500 - t.hp > 12, 'контратака сильнее');
f = C.create(stats); C.setBlock(f, true); run(f, [], .5);
assert(C.receive(f, pos, src, 22) === 'block' && f.hp > 95, 'блок');
f.stamina = 5; assert(C.receive(f, pos, src, 22) === 'break', 'пробитие');
f = C.create(stats); C.setBlock(f, true);
assert(C.receive(f, pos, { x: 0, z: -2 }, 22) === 'hit', 'удар в спину блок не держит');
f.hp = 1; C.receive(f, pos, src, 22); assert(f.dead && f.hp === 0, 'смерть');
console.log('бой: всё пройдено');

// Уклонение: окно неуязвимости, выносливость, восстановление, направление
f = C.create(stats);
assert(C.dodge(f, 1, 0, 0) && f.dodge.kind === 'roll' && f.stamina === f.maxStamina - 22, 'перекат');
assert(C.receive(f, pos, src, 22) === 'hit', 'в первый миг неуязвимости ещё нет');
f = C.create(stats); C.dodge(f, 1, 0, 0); run(f, [], .2);
assert(C.receive(f, pos, src, 22) === 'dodge' && f.hp === 100, 'окно неуязвимости');
assert(!C.dodge(f, 1, 0, 0) && !C.attack(f, 'light'), 'нельзя прервать перекат');
run(f, [], .25); assert(C.receive(f, pos, src, 22) === 'hit', 'после окна урон проходит');
f = C.create(stats); C.dodge(f, 0, 0, 0); assert(f.dodge.kind === 'step' && f.dodge.z === -1, 'отскок назад');
run(f, [], .34); assert(!f.dodge && !C.dodge(f, 0, 0, 0), 'пауза после уклонения');
run(f, [], .35); assert(C.dodge(f, 0, 0, 0), 'пауза кончилась');
console.log('уклонение: всё пройдено');

// Удар голема против героя: стоит, перекатывается вовремя, уходит заранее
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/combat/targets.js'), 'utf8'));
const fake = () => { const c = {}; return new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k in c ? c[k] : (c[k] = fake())), set: (t, k, v) => (c[k] = v, true), construct: () => fake(), apply: () => fake() }); };
global.THREE = fake();
WOA.noise = { height: () => 0 };
function duel(dodgeAt, dirX, dirZ) {
  WOA.colliders = [];
  const targets = WOA.createTargets({ add() {} }), golem = targets.list.find(t => t.golem);
  const p = { x: 0, z: golem.z + 2.6, yaw: Math.PI, dodgeFrom: null }, me = C.create(stats), out = [];
  for (let i = 0; i < 300 && !out.length; i++) {
    if (dodgeAt !== null && golem.swing >= dodgeAt && !me.dodge && !p.dodgeFrom) {
      C.dodge(me, dirX, dirZ, p.yaw);
      p.dodgeFrom = { x: p.x, z: p.z, age: 0 };
    }
    const v = C.dash(me);
    if (v) { p.x += v.x / 60; p.z += v.z / 60; }
    if (p.dodgeFrom) p.dodgeFrom.age += 1 / 60;
    C.update(me, p, [], 1 / 60);
    targets.update(1 / 60, p, true, () => out.push(C.receive(me, p, golem, 22)), () => out.push('evade'));
  }
  return out[0];
}
assert.strictEqual(duel(null), 'hit');
assert.strictEqual(duel(0.75, 0, -1), 'dodge', 'перекат сквозь удар');
assert.strictEqual(duel(0.62, 1, 0), 'evade', 'уход в сторону');
assert.strictEqual(duel(0.89, 0, -1), 'hit', 'слишком поздно');
console.log('удар голема: всё пройдено');
