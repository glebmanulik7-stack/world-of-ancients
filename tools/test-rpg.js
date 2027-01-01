// Проверка развития героя: node tools/test-rpg.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
global.WOA = {};
for (const f of ['combat/combat', 'rpg/progress'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const R = WOA.rpg, C = WOA.combat, base = { hp: 100, str: 10, def: 10, agi: 12, int: 10, sta: 12 };
const s = R.fresh();
assert(!R.spend(s, 'str') && !R.learn(s, 'power'), 'на 1 уровне очков нет');
assert(R.gain(s, 100) === 1 && s.level === 2 && R.attrPoints(s) === 3 && R.talentPoints(s) === 1, 'уровень и очки');
const before = R.stats(s, base);
R.spend(s, 'str'); R.spend(s, 'spd'); R.spend(s, 'sta');
const after = R.stats(s, base);
assert(after.str === 11 && after.move > before.move && after.hp === before.hp + 4, 'характеристики меняют параметры');
R.gain(s, 2000);
assert(!R.learn(s, 'whirl'), 'навык закрыт без первого яруса');
assert(R.learn(s, 'power') && R.learn(s, 'power') && R.learn(s, 'whirl') && s.skill === 'whirl', 'открытие навыка');
assert(R.learn(s, 'power') && R.specialization(s) === 'Воин', 'специализация');
const copy = R.load(JSON.parse(JSON.stringify(s)));
assert.deepStrictEqual(copy, s, 'сохранение восстанавливается');
assert(R.attrPoints(R.load({ level: 2, attrs: { str: 99 } })) === 0 && R.load({ level: 1, talents: { crit: 1 } }).talents.crit === undefined, 'испорченное сохранение');
// Навыки в бою
const pos = { x: 0, z: 0, yaw: 0 };
const f = C.create(R.stats(s, base));
const around = [{ x: 0, z: 2, r: .5, hp: 500 }, { x: 0, z: -2, r: .5, hp: 500 }];
assert(C.skill(f, 'whirl'), 'вихрь');
for (let i = 0; i < 60; i++) C.update(f, pos, around, 1 / 60);
assert(around.every(t => t.hp < 500), 'вихрь бьёт всех вокруг');
assert(!C.skill(f, 'whirl'), 'перезарядка');
f.hp = 10; assert(C.skill(f, 'heal') && f.hp > 40, 'лечение');
s.attrs = {}; R.reset(s); assert(R.talentPoints(s) === s.level - 1 && !s.skill, 'сброс');
console.log('развитие: всё пройдено');
