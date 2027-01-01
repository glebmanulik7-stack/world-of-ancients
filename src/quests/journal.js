// Журнал заданий и строка текущей цели
WOA.createJournal = function (engine, api) {
  const $ = id => document.getElementById(id);
  const Q = WOA.quests;
  function describe(s, x) {
    const n = Q.count(s, x, api.opened());
    if (x.id === 'heart') return x.hint;
    if (Q.ready(s, x, api.opened())) return 'Вернитесь: ' + [].concat(x.to).map(k => Q.NPC[k]).join(', ');
    return x.hint + (x.goal.count > 1 ? ` (${n}/${x.goal.count})` : '');
  }
  function entry(box, title, text) {
    const div = document.createElement('div'), span = document.createElement('span'), small = document.createElement('small');
    div.className = 'item';
    span.textContent = title;
    small.textContent = text;
    span.append(small);
    div.append(span);
    box.append(div);
  }
  function render() {
    const s = api.state(), box = $('journalBody');
    box.textContent = '';
    const active = Q.QUESTS.filter(x => x.id in s.active);
    if (!active.length) entry(box, 'Активных заданий нет', 'Жители с жёлтым знаком над головой могут дать задание.');
    for (const x of active) entry(box, (x.main ? '★ ' : '') + x.name, describe(s, x));
    for (const id of s.done) entry(box, '✓ ' + Q.find(id).name, id === 'heart' ? Q.ENDINGS[s.choices.heart].text : 'Выполнено');
  }
  function show(on) {
    $('journal').hidden = !on;
    engine.paused = on;
    if (on) render();
  }
  $('journalBtn').onclick = () => show(true);
  $('journalClose').onclick = () => show(false);
  return {
    // Главная цель на экране
    track() {
      const s = api.state();
      const x = Q.QUESTS.find(x => x.id in s.active) ||
        (s.done.includes('heart') ? null : { name: 'Поговорите с жителями', stub: true });
      $('tracker').textContent = !x ? '' : x.stub ? x.name : x.name + ': ' + describe(s, x);
    }
  };
};
