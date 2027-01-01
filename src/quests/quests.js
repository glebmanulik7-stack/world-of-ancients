// Сюжет, задания, выбор игрока и его последствия. Без Three.js
(function () {
  const NPC = { elder: 'Староста Радим', mila: 'Торговка Мила', lien: 'Эльфийка Лиэн', torgrim: 'Кузнец Торгрим' };
  const kill = (key, count) => ({ type: 'kill', key, count });
  const chest = key => ({ type: 'chest', key, count: 1 });
  const talk = { type: 'talk', count: 0 };
  const q = o => Object.assign({ main: false, needs: [], goal: talk }, o);
  const QUESTS = [
    q({ id: 'bandits', main: true, name: 'Тень над деревней', from: 'elder', to: 'elder', goal: kill('bandit', 3),
      offer: 'Разбойники ищут осколки древнего Сердца и грабят всех подряд. Прогони троих из лагеря на северо-западе.',
      hint: 'Лагерь разбойников', done: 'Ты нашёл у них эльфийскую печать? Значит, за этим стоит не только жадность.', reward: { xp: 150, shards: 40 } }),
    q({ id: 'envoy', main: true, name: 'Весть эльфам', from: 'elder', to: 'lien', needs: ['bandits'],
      offer: 'Отнеси печать эльфийке Лиэн. Если эльфы замешаны, пусть скажут это в лицо.',
      hint: 'Эльфийское поселение', done: 'Печать украдена. Кто-то хочет, чтобы народы снова винили друг друга. Сердце Древних просыпается.', reward: { xp: 100, shards: 30 } }),
    q({ id: 'depths', main: true, name: 'Огни в катакомбах', from: 'lien', to: 'lien', needs: ['envoy'], goal: chest('dungeon'),
      offer: 'Первый осколок Сердца спрятан в катакомбах под западной пещерой. Принеси его из дальнего сундука.',
      hint: 'Сундук в глубине катакомб', done: 'Осколок тёплый. Второй мог бы указать только гномий горн.', reward: { xp: 250, shards: 50 } }),
    q({ id: 'forge', main: true, name: 'Горн гномов', from: 'torgrim', to: 'torgrim', needs: ['depths'], goal: kill('orc', 2),
      offer: 'Орки утащили уголь для древнего горна. Убей двоих к востоку от деревни, и я открою, где второй осколок.',
      hint: 'Орки восточнее деревни', done: 'Горн горит! Осколок показывает на замок. Тамошний Владыка держит остаток Сердца.', reward: { xp: 300, item: ['hammer', 2] } }),
    q({ id: 'lord', main: true, name: 'Владыка руин', from: 'torgrim', to: 'torgrim', needs: ['forge'], goal: kill('boss', 1),
      offer: 'Войди в замок и одолей Владыку руин. Он бьёт по кругу, так что не жалей перекатов.',
      hint: 'Заброшенный замок', done: 'Сердце Древних собрано. Отдать его можно только одному народу: старосте, Лиэн или мне.', reward: { xp: 600, shards: 100 } }),
    q({ id: 'heart', main: true, name: 'Судьба Сердца', from: null, to: ['elder', 'lien', 'torgrim'], needs: ['lord'],
      hint: 'Решите: староста, Лиэн или Торгрим', offer: '', done: '', reward: { xp: 500 } }),
    q({ id: 'wolves', name: 'Волчья стая', from: 'elder', to: 'elder', goal: kill('wolf', 3),
      offer: 'Волки режут скот. Убей троих в лесу.', hint: 'Волки в лесу', done: 'Теперь пастухи смогут спать.', reward: { xp: 90, shards: 80 } }),
    q({ id: 'goods', name: 'Пропавший товар', from: 'mila', to: 'mila', goal: chest('forest'),
      offer: 'Мой сундук с товаром бросили в дальнем углу леса. Открой его и расскажи, что там.', hint: 'Сундук на западе леса',
      done: 'Нашёл? Там было серебро моей семьи. Вернёшь его?', reward: { xp: 80 },
      choices: [
        { id: 'return', label: 'Вернуть серебро', reward: { shards: 20 }, text: 'Спасибо. Для тебя теперь всё на четверть дешевле.' },
        { id: 'keep', label: 'Оставить себе', reward: { shards: 120 }, text: 'Вот как. Тогда и цены для тебя будут другими.' }
      ] }),
    q({ id: 'bones', name: 'Кости не спят', from: 'torgrim', to: 'torgrim', goal: kill('skeleton', 4),
      offer: 'Мертвецы из замка и катакомб тревожат рудокопов. Упокой четверых.', hint: 'Скелеты в замке и катакомбах',
      done: 'Крепкая работа. Держи крепкую броню.', reward: { xp: 200, item: ['heavy', 2] } }),
    q({ id: 'exiles', name: 'Изгнанники', from: 'lien', to: 'lien', goal: kill('darkElf', 2),
      offer: 'Тёмные эльфы когда-то были нашими братьями. Теперь они стреляют в нас. Останови двоих.', hint: 'Тёмные эльфы в лесу',
      done: 'Мне жаль их. Возьми это перо, оно мне больше не нужно.', reward: { xp: 180, artifact: 'feather' } })
  ];
  const ENDINGS = {
    elder: { label: 'Отдать Сердце людям', artifact: 'ward', shards: 300, text: 'Люди объединяют деревни вокруг Сердца. Мила снижает цены, а гномы и эльфы пока молча наблюдают.' },
    lien: { label: 'Отдать Сердце эльфам', artifact: 'eye', shards: 100, text: 'Эльфы усыпляют Сердце в корнях великого древа. Лес расцветает, но люди говорят, что их обошли.' },
    torgrim: { label: 'Отдать Сердце гномам', artifact: 'blood', shards: 150, text: 'Гномы вковывают Сердце в горн. Их кузница способна на древние вещи, а эльфы называют это кощунством.' }
  };
  const find = id => QUESTS.find(x => x.id === id);
  const fresh = () => ({ active: {}, done: [], choices: {} });
  function load(data) {
    const s = fresh();
    if (!data || typeof data !== 'object') return s;
    if (Array.isArray(data.done)) s.done = data.done.filter(find);
    for (const [id, n] of Object.entries(data.active || {}))
      if (find(id) && !s.done.includes(id)) s.active[id] = Number.isInteger(n) && n > 0 ? Math.min(n, find(id).goal.count) : 0;
    const c = data.choices || {};
    if (ENDINGS[c.heart]) s.choices.heart = c.heart;
    if (c.goods === 'return' || c.goods === 'keep') s.choices.goods = c.goods;
    open(s);
    return s;
  }
  // Финал начинается сам после победы над Владыкой
  function open(s) { if (s.done.includes('lord') && !s.done.includes('heart')) s.active.heart = 0; }
  const available = (s, x) => !s.done.includes(x.id) && !(x.id in s.active) && x.needs.every(n => s.done.includes(n));
  const offers = (s, npc) => QUESTS.filter(x => x.from === npc && available(s, x));
  const count = (s, x, opened) => x.goal.type === 'chest' ? (opened.includes(x.goal.key) ? 1 : 0) : (s.active[x.id] || 0);
  const ready = (s, x, opened) => x.id in s.active && count(s, x, opened) >= x.goal.count;
  const takes = (x, npc) => [].concat(x.to).includes(npc);
  function accept(s, id) {
    if (!find(id) || !available(s, find(id))) return false;
    s.active[id] = 0;
    return true;
  }
  // Возвращает названия заданий, цель которых только что выполнена
  function killed(s, key) {
    const finished = [];
    for (const id in s.active) {
      const x = find(id);
      if (x.goal.type === 'kill' && x.goal.key === key && s.active[id] < x.goal.count && ++s.active[id] === x.goal.count) finished.push(x.name);
    }
    return finished;
  }
  // choice: для финала — кому отдано сердце, для выбора в задании — id варианта. Возвращает награду
  function complete(s, id, npc, opened, choice) {
    const x = find(id);
    if (!x || !ready(s, x, opened) || !takes(x, npc)) return null;
    let reward = Object.assign({}, x.reward), text = x.done;
    if (id === 'heart') {
      const e = ENDINGS[npc];
      s.choices.heart = npc;
      Object.assign(reward, { shards: e.shards, artifact: e.artifact });
      text = e.text;
    } else if (x.choices) {
      const c = x.choices.find(c => c.id === choice);
      if (!c) return null;
      s.choices[id] = c.id;
      Object.assign(reward, c.reward);
      text = c.text;
    }
    delete s.active[id];
    s.done.push(id);
    open(s);
    return Object.assign(reward, { text });
  }
  // Последствия выбора
  function price(s, npc, base) {
    let k = 1;
    if (npc === 'mila') k *= s.choices.goods === 'return' ? 0.75 : s.choices.goods === 'keep' ? 1.3 : 1;
    if (npc === 'mila' && s.choices.heart === 'elder') k *= 0.7;
    return Math.round(base * k);
  }
  const forge = s => s.choices.heart === 'torgrim' ? { max: 5, mult: 0.5 } : { max: 4, mult: 1 };
  function lines(s, npc, base) {
    const h = s.choices.heart;
    if (!h) return base;
    if (h === npc) return ['Сердце у нас, и мы этого не забудем.', ENDINGS[h].text];
    if (npc === 'mila') return base;
    return ['Ты отдал Сердце другим. Что ж, это твой выбор.'].concat(base);
  }
  // Значок над жителем: 'ready', 'new' или null
  function mark(s, npc, opened) {
    if (QUESTS.some(x => takes(x, npc) && ready(s, x, opened))) return 'ready';
    return offers(s, npc).length ? 'new' : null;
  }
  WOA.quests = { NPC, QUESTS, ENDINGS, find, fresh, load, offers, count, ready, takes, accept, killed, complete, price, forge, lines, mark };
})();
