// Проверка физики героя: node tools/test-player.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
for (const f of ['config', 'world/noise', 'player/physics'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const P = WOA.physics, idle = { x: 0, y: 0 };
function run(p, input, sec, race = 'human') { for (let i = 0; i < sec * 60; i++) P.step(p, input, 0, 1 / 60, race); return p; }
const go = (input, race) => { const p = run(P.create(0, 12), input, 1, race); return 12 - p.z; };
const walk = go({ x: 0, y: 0.4 }), jog = go({ x: 0, y: 1 }), fast = go({ x: 0, y: 1, sprint: true });
assert(walk > 1 && jog > walk && fast > jog, 'скорости');
assert(go({ x: 0, y: 1 }, 'elf') > jog && go({ x: 0, y: 1 }, 'dwarf') < jog, 'расы');
let p = P.create(0, 12), top = p.y;
P.step(p, { x: 0, y: 0, jump: true }, 0, 1 / 60, 'human');
const modes = new Set();
for (let i = 0; i < 90; i++) { P.step(p, idle, 0, 1 / 60, 'human'); modes.add(p.mode); top = Math.max(top, p.y); }
assert(top - p.y > 1 && p.grounded && modes.has('jump') && modes.has('fall'), 'прыжок и падение');
WOA.colliders.push({ x: 0, z: 8, r: 2, top: 100 });
p = run(P.create(0, 12), { x: 0, y: 1 }, 2);
assert(Math.hypot(p.x, p.z - 8) >= 2.49, 'препятствие');
console.log('физика: всё пройдено', { walk, jog, fast, jumpHeight: top - p.y });
