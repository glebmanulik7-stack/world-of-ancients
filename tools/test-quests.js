// Полное прохождение сюжета с каждым из трёх финалов: node tools/test-quests.js
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
global.window = global;
global.WOA = {};
for (const f of ['quests/quests', 'items/inventory']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8'));
const Q = WOA.quests, I = WOA.items;
for (const ending of Object.keys(Q.ENDINGS)) {
  const s = Q.fresh(), opened = [];
  assert(!Q.accept(s, 'envoy') && Q.mark(s, 'elder', opened) === 'new', 'порядок заданий');
  for (const x of Q.QUESTS.filter(q => q.main && q.id !== 'heart')) {
    assert(Q.accept(s, x.id), 'взять ' + x.id);
    if (x.goal.type === 'kill') {
      assert(!Q.complete(s, x.id, x.to, opened), 'рано сдавать');
      for (let i = 0; i < x.goal.count; i++) Q.killed(s, x.goal.key);
    }
    if (x.goal.type === 'chest') opened.push(x.goal.key);
    assert(Q.mark(s, x.to, opened) === 'ready' && Q.complete(s, x.id, x.to, opened), 'сдать ' + x.id);
  }
  assert('heart' in s.active, 'финал открыт');
  const reward = Q.complete(s, 'heart', ending, opened);
  assert(reward && I.ARTIFACTS[reward.artifact] && s.choices.heart === ending, 'финал ' + ending);
  assert(!Q.complete(s, 'heart', 'elder', opened), 'выбор один раз');
  assert.deepStrictEqual(Q.load(JSON.parse(JSON.stringify(s))), s, 'сохранение');
  assert((Q.forge(s).max === 5) === (ending === 'torgrim'), 'последствия для кузницы');
  assert((Q.price(s, 'mila', 100) < 100) === (ending === 'elder'), 'последствия для цен');
}
// Выбор с серебром и все побочные задания
for (const [choice, price] of [['return', 75], ['keep', 130]]) {
  const s = Q.fresh();
  Q.accept(s, 'goods');
  assert(!Q.complete(s, 'goods', 'mila', ['forest']), 'нужен выбор');
  assert(Q.complete(s, 'goods', 'mila', ['forest'], choice) && Q.price(s, 'mila', 100) === price, 'выбор меняет цены');
}
for (const x of Q.QUESTS) {
  if (x.reward.item) assert(I.BASES[x.reward.item[0]], x.id);
  if (x.reward.artifact) assert(I.ARTIFACTS[x.reward.artifact], x.id);
}
console.log('задания: всё пройдено');
