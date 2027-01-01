// Проверка поведения противников: node tools/test-ai.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
for (const f of ['config', 'world/noise', 'player/physics', 'combat/combat', 'ai/types', 'ai/brain'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const B = WOA.brain;
WOA.noise.height = () => 0;
function sim(e, p, sec, extra = {}) {
  const log = { hits: 0, shots: 0, states: new Set() };
  const ctx = Object.assign({ dt: 1 / 60, alive: true, rand: () => 0.5, hit: () => { log.hits++; return 'hit'; }, shoot: () => log.shots++, evaded() {} }, extra);
  for (let i = 0; i < sec * 60; i++) { B.update(e, p, ctx); log.states.add(e.state); }
  return log;
}
let e = B.create('bandit', 50, 0);
let seq = 0;
let log = sim(e, { x: 100, z: 100, yaw: 0 }, 8, { rand: () => [0.9, 0.2, 0.7][seq++ % 3] });
assert(log.states.size === 1 && Math.hypot(e.x - 50, e.z) > 0.5, 'патрулирует');
e = B.create('bandit', 50, 0);
log = sim(e, { x: 50, z: 10, yaw: 0 }, 6);
assert(log.states.has('alert') && log.states.has('chase') && log.states.has('attack') && log.hits > 0, 'замечает, догоняет, бьёт');
log = sim(e, { x: 100, z: 10, yaw: 0 }, 20);
assert(log.states.has('return') && e.state === 'patrol' && Math.hypot(e.x - 50, e.z) < 12, 'возвращается домой');
e = B.create('darkElf', 50, 0);
log = sim(e, { x: 50, z: 4, yaw: 0 }, 6);
assert(log.shots > 0 && Math.hypot(e.x - 50, e.z - 4) > 6, 'стрелок держит дистанцию');
e = B.create('bandit', 50, 0); e.state = 'chase';
sim(e, { x: 50, z: 3, yaw: 0 }, .1, { action: {}, rand: () => 0 });
assert(e.guardTime > 0, 'ставит блок');
assert(B.absorb(e, 20, { x: 50, z: 3 }, 'light') === 4 && B.absorb(e, 20, { x: 50, z: 3 }, 'heavy') === 20 && e.state === 'stagger', 'блок и пробитие');
e = B.create('bandit', 50, 0); e.state = 'chase';
log = sim(e, { x: 50, z: 2, yaw: 0 }, 3, { hit: () => 'dodge' });
assert(log.states.has('stagger'), 'после промаха теряет равновесие');
e = B.create('orc', 50, 0); e.state = 'chase';
let swings = 0;
sim(e, { x: 50, z: 2, yaw: 0 }, 3, { rand: () => 0.1, hit: () => { swings++; return 'dodge'; } });
assert(swings >= 2, 'орк бьёт вдогонку после уклонения');
e = B.create('bandit', 50, 0); e.state = 'chase';
sim(e, { x: 50, z: 2, yaw: 0 }, 1, { alive: false });
assert(e.state !== 'attack', 'мёртвого героя не бьют');
e = B.create('bandit', 30, 0); e.state = 'chase';
sim(e, { x: 0, z: 0, yaw: 0 }, 10);
assert(Math.hypot(e.x, e.z) >= 24, 'в деревню не заходит');
for (const [k, x, z] of WOA.enemySpawns) assert(WOA.enemyTypes[k] && Math.hypot(x, z) > 30, 'точки появления');
console.log('ИИ: всё пройдено');
