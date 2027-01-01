// Расы и внешность меняют модель и параметры: node tools/test-character.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
global.WOA = {};
for (const f of ['combat/combat', 'rpg/progress', 'character/data', 'character/mesh', 'character/hair', 'character/model', 'character/options'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'), { filename: f });
const shape = s => { const n = WOA.normalize(s); return JSON.stringify(WOA.buildCharacter(n.race, n.gender, n.style, n)); };
const base = { race: 'human', gender: 'male' };
assert(new Set(['human', 'elf', 'dwarf'].map(race => shape({ race }))).size === 3, 'у рас разные модели');
assert(new Set(['human', 'elf', 'dwarf'].map(r => JSON.stringify(WOA.characters[r].stats))).size === 3, 'разные стартовые параметры');
for (const [key, value] of [['gender', 'female'], ['style', 2], ['face', 1], ['tattoo', 1], ['scar', 1], ['beard', 3], ['build', 2]])
  assert(shape(base) !== shape(Object.assign({}, base, { [key]: value })), 'меняет модель: ' + key);
const wide = build => Math.max(...Object.values(WOA.buildCharacter('human', 'male', 0, WOA.normalize({ build })).parts).flatMap(p => p.pos.filter((v, i) => i % 3 === 0)));
assert(wide(0) < wide(1) && wide(1) < wide(2), 'телосложение');
assert(WOA.normalize({ build: 99 }).build === 0 && WOA.normalize({}).build === 1, 'проверка сохранения');

// Владение оружием у рас
const C = WOA.combat, stats = race => ({ hp: 100, str: 10, int: 10, agi: 10, sta: 12, prof: WOA.rpg.RACES[race].prof });
function hit(race, weapon) {
  const f = C.create(stats(race)), foe = { x: 0, z: 1, r: 0.5, hp: 999 };
  f.weapon = weapon;
  C.attack(f, 'heavy');
  for (let i = 0; i < 200; i++) C.update(f, { x: 0, z: 0, yaw: 0 }, [foe], 1 / 60);
  return 999 - foe.hp;
}
assert(hit('dwarf', 3) > hit('human', 3) && hit('dwarf', 0) === hit('human', 0), 'гномы и молот');
assert(WOA.rpg.RACES.human.xp > 1 && WOA.rpg.RACES.dwarf.forge < 1);
console.log('расы и внешность: всё пройдено');
