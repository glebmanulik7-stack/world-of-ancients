// Окно героя: характеристики, таланты, выбор навыка
WOA.createHeroPanel = function (engine, api) {
  const $ = id => document.getElementById(id);
  const R = WOA.rpg;
  function el(tag, text, parent, cls) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  }
  function button(text, parent, onClick, disabled) {
    const b = el('button', text, parent);
    b.type = 'button';
    b.disabled = !!disabled;
    b.onclick = () => { onClick(); api.changed(); render(); };
    return b;
  }
  function render() {
    const s = api.progress(), st = api.stats(), box = $('sheetBody');
    box.textContent = '';
    $('sheetTitle').textContent = `Уровень ${s.level} · ${R.specialization(s)}`;
    el('div', s.level < R.MAX ? `Опыт ${s.xp} из ${R.need(s.level)}` : 'Максимальный уровень', box);
    el('div', `Урон ${Math.round(st.str * 1.2 * st.dmg)} · Здоровье ${st.hp} · Выносливость ${st.sta * 9} · Поглощение ${st.def * 2}% · Бег ${Math.round(st.move * 100)}%`, box);

    el('h3', `Характеристики (свободно: ${R.attrPoints(s)})`, box);
    const attrs = el('div', '', box, 'attrs');
    for (const [id, name, hint] of R.ATTRS) {
      const row = el('div', '', attrs, 'attr');
      const label = el('span', `${name}: ${st[id]}`, row);
      el('small', hint, label);
      button('+', row, () => R.spend(s, id), R.attrPoints(s) <= 0).setAttribute('aria-label', 'Повысить: ' + name);
    }
    el('h3', `Таланты (свободно: ${R.talentPoints(s)})`, box);
    const tree = el('div', '', box, 'tree');
    for (const [branch, title] of Object.entries(R.BRANCHES)) {
      const col = el('div', '', tree, 'branch');
      el('b', title, col);
      for (const t of R.TALENTS.filter(x => x.branch === branch)) {
        const reason = R.locked(s, t.id), r = R.rank(s, t.id);
        const b = button(`${t.name} ${r}/${t.max}`, col, () => R.learn(s, t.id), r >= t.max || !!reason || R.talentPoints(s) <= 0);
        el('small', reason || t.text, b);
        if (r) b.classList.add('learned');
      }
    }
    const known = R.skills(s);
    if (known.length) {
      el('h3', 'Навык на кнопке', box);
      const row = el('div', '', box, 'attrs');
      for (const id of known) button(WOA.combat.SKILLS[id].name, row, () => { s.skill = id; }).setAttribute('aria-pressed', s.skill === id);
    }
    button('Сбросить очки', box, () => R.reset(s));
  }
  function show(on) {
    $('sheet').hidden = !on;
    engine.paused = on;
    if (on) render();
  }
  $('heroBtn').onclick = () => show(true);
  $('sheetClose').onclick = () => show(false);
  return { show };
};
