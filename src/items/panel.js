// Окно инвентаря
WOA.createBag = function (engine, api) {
  const $ = id => document.getElementById(id);
  const I = WOA.items;
  const SLOTS = { weapon: 'Оружие', shield: 'Щит', armor: 'Броня', art1: 'Артефакт 1', art2: 'Артефакт 2' };
  function el(tag, text, parent, cls) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  }
  function describe(it) {
    const b = I.info(it.base), k = I.power(it);
    if (b.slot === 'artifact') return b.text;
    if (b.slot === 'weapon') return `${WOA.combat.WEAPONS[b.weapon].ranged ? 'Дальний бой' : 'Ближний бой'}${b.twoHanded ? ', двуручное' : ''} · урон ×${k.toFixed(2)}`;
    if (b.slot === 'shield') return `Защита +${Math.round(b.def * k)}, блок крепче`;
    return `Защита +${Math.round(b.def * k)}${b.agi ? ', ловкость +' + b.agi : ''}${b.move ? ', бег медленнее' : ''}`;
  }
  const title = it => (I.info(it.base).icon ? I.info(it.base).icon + ' ' : '') + I.info(it.base).name + (it.up ? ' +' + it.up : '');
  function render() {
    const inv = api.inventory(), box = $('bagBody');
    box.textContent = '';
    $('bagTitle').textContent = `Инвентарь · осколки: ${inv.shards}`;
    const slots = el('div', '', box, 'attrs');
    for (const [slot, name] of Object.entries(SLOTS)) {
      const it = I.find(inv, inv.equip[slot]), cell = el('div', '', slots, 'attr');
      const label = el('span', it ? title(it) : 'Пусто', cell);
      el('small', name, label);
      if (it) cell.style.borderColor = I.RARITY[it.rarity][1];
    }
    const order = ['weapon', 'shield', 'armor', 'artifact'];
    const sorted = [...inv.items].sort((a, b) => order.indexOf(I.info(a.base).slot) - order.indexOf(I.info(b.base).slot) || b.rarity - a.rarity);
    for (const it of sorted) {
      const row = el('div', '', box, 'item'), label = el('span', title(it), row);
      row.style.borderColor = I.RARITY[it.rarity][1];
      el('small', I.RARITY[it.rarity][0] + ' · ' + describe(it), label);
      const act = (text, fn, disabled) => {
        const b = el('button', text, row);
        b.type = 'button';
        b.disabled = !!disabled;
        b.onclick = () => { fn(); api.changed(); render(); };
      };
      const worn = I.worn(inv, it.uid), slot = I.info(it.base).slot;
      if (worn && slot !== 'weapon') act('Снять', () => I.unequip(inv, it.uid));
      else act(worn ? 'Надето' : 'Надеть', () => I.equip(inv, it.uid), worn);
      if (slot !== 'artifact') {
        act(it.up >= I.MAX_UP ? 'Макс.' : `Улучшить (${I.cost(it)})`, () => I.upgrade(inv, it.uid), it.up >= I.MAX_UP || inv.shards < I.cost(it));
        const last = slot === 'weapon' && inv.items.filter(i => i.base === it.base).length < 2;
        if (!worn && !last) act(`Разобрать (+${I.value(it)})`, () => I.dismantle(inv, it.uid));
      }
    }
  }
  function show(on) {
    $('bag').hidden = !on;
    engine.paused = on;
    if (on) render();
  }
  $('bagBtn').onclick = () => show(true);
  $('bagClose').onclick = () => show(false);
};
