// Жители, сундуки и переходы. Всё, с чем работает кнопка действия
WOA.createInteractions = function (scene, api) {
  const { height } = WOA.noise;
  const I = WOA.items;
  const offer = (base, rarity, price) => ({ base, rarity, price });
  const NPCS = [
    { id: 'elder', name: 'Староста Радим', x: -6, z: -3, look: { race: 'human', gender: 'male', style: 4, beard: 3, color: 8 },
      text: ['Три народа веками спорят из-за древних артефактов.', 'Разбойники стоят лагерем на северо-западе. Эльфы живут за лагерем, гномы у северных гор.', 'В пещере на западе кто-то зажёг огни. Без хорошего оружия туда не ходите.'] },
    { id: 'mila', name: 'Торговка Мила', x: 8, z: -4, look: { race: 'human', gender: 'female', style: 1 }, text: ['Плачу и беру только осколками.'],
      stock: [offer('sword', 1, 60), offer('shield', 1, 60), offer('medium', 0, 80), offer('bow', 1, 60)] },
    { id: 'lien', name: 'Эльфийка Лиэн', x: -55, z: -72, look: { race: 'elf', gender: 'female', style: 3 }, text: ['Лес помнит то, что забыли люди.'],
      stock: [offer('bow', 2, 150), offer('staff', 2, 150), offer('light', 2, 120), offer('dagger', 2, 110)] },
    { id: 'torgrim', name: 'Кузнец Торгрим', x: 26, z: -100, look: { race: 'dwarf', gender: 'male', style: 2, beard: 4 }, text: ['Хорошую вещь можно перековать в лучшую.'], forge: true,
      stock: [offer('hammer', 2, 150), offer('axe', 2, 150), offer('heavy', 1, 160)] }
  ];
  const CHESTS = [['village', 22, 9], ['elves', -66, -92], ['dwarves', 42, -108], ['castle', 82, -72], ['forest', -106, 62], ['dungeon', 600, -35]];
  const spots = [], people = [];

  for (const n of NPCS) {
    const model = WOA.makeHero(WOA.normalize(n.look));
    model.scale.setScalar(model.userData.scale);
    model.position.set(n.x, height(n.x, n.z) - model.userData.floor * model.userData.scale, n.z);
    scene.add(model);
    const sign = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: 0xffd35a }));
    sign.position.set(n.x, height(n.x, n.z) + 3.4, n.z);
    scene.add(sign);
    people.push({ model, n, sign });
    WOA.colliders.push({ x: n.x, z: n.z, r: 0.6, top: height(n.x, n.z) + 3, foe: true });
    spots.push({ x: n.x, z: n.z, r: 2.6, label: 'Говорить', run: () => api.talk(n) });
  }
  const opened = api.opened();
  for (const [id, x, z] of CHESTS) {
    const chest = new THREE.Group();
    const wood = new THREE.MeshLambertMaterial({ color: 0x6b4423 }), gold = new THREE.MeshLambertMaterial({ color: 0xd9ad56 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.8), wood);
    base.position.y = 0.35;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 0.86), gold);
    lid.position.y = 0.84;
    chest.add(base, lid);
    chest.position.set(x, height(x, z), z);
    scene.add(chest);
    const open = () => { lid.position.set(0, 1.05, -0.45); lid.rotation.x = -1.2; };
    const spot = { x, z, r: 2.2, label: 'Открыть', run: () => { spot.off = true; open(); api.chest(id); } };
    if (opened.includes(id)) { spot.off = true; open(); }
    spots.push(spot);
  }
  const D = WOA.zones.DUNGEON;
  spots.push({ x: -99, z: -12, r: 2.6, label: 'Войти в пещеру', run: () => api.travel(D.x - 8, 14) });
  spots.push({ x: D.minX + 1, z: 14, r: 2.6, label: 'Выйти наружу', run: () => api.travel(-95, -12) });

  return {
    spots, npcs: NPCS, chests: CHESTS,
    near: p => spots.find(s => !s.off && Math.hypot(p.x - s.x, p.z - s.z) < s.r),
    update(p, range) {
      for (const { model, n, sign } of people) {
        const d = Math.hypot(p.x - n.x, p.z - n.z);
        model.visible = d < Math.min(range, 90);
        const mark = api.mark(n.id);
        sign.visible = model.visible && !!mark;
        sign.material.color.setHex(mark === 'ready' ? 0x6ff3e0 : 0xffd35a); // голубой: можно сдать
        sign.rotation.y += 0.03;
        if (d < 8) model.rotation.y = Math.atan2(p.x - n.x, p.z - n.z); // поворачиваются к герою
      }
    }
  };
};

// Окно разговора, торговли и кузницы
WOA.createTalk = function (engine, api) {
  const $ = id => document.getElementById(id);
  const I = WOA.items;
  const Q = WOA.quests;
  let npc = null, line = 0, said = '';
  function row(box, text, action, onClick, disabled) {
    const div = document.createElement('div'), span = document.createElement('span'), b = document.createElement('button');
    div.className = 'item';
    span.textContent = text;
    b.type = 'button';
    b.textContent = action;
    b.disabled = !!disabled;
    b.onclick = () => { onClick(); render(); };
    div.append(span, b);
    box.append(div);
    return div;
  }
  function render() {
    const inv = api.inventory(), box = $('talkBody'), s = api.quests();
    const text = Q.lines(s, npc.id, npc.text);
    line %= text.length;
    box.textContent = '';
    $('talkTitle').textContent = npc.name + (npc.stock ? ' · осколки: ' + inv.shards : '');
    if (said) row(box, said, 'Дальше', () => { said = ''; });
    row(box, text[line], text.length > 1 ? 'Ещё' : 'Понятно', () => { if (text.length > 1) line = (line + 1) % text.length; else show(false); });
    const finish = (x, choice) => { const reward = api.complete(x.id, npc.id, choice); if (reward) said = reward.text; };
    for (const x of Q.QUESTS) {
      if (!(x.id in s.active)) continue;
      if (Q.takes(x, npc.id) && Q.ready(s, x, inv.opened)) {
        if (x.id === 'heart') row(box, x.name + '. Выбор окончательный.', Q.ENDINGS[npc.id].label, () => finish(x));
        else if (x.choices) for (const c of x.choices) row(box, x.name + ': ' + x.done, c.label, () => finish(x, c.id));
        else row(box, x.name + ': цель выполнена', 'Сдать задание', () => finish(x));
      } else if (x.from === npc.id) row(box, x.name + ': ' + x.offer, 'В работе', () => {}, true);
    }
    for (const x of Q.offers(s, npc.id)) row(box, (x.main ? '★ ' : '') + x.name + '. ' + x.offer, 'Взять', () => api.accept(x.id));
    for (const o of npc.stock || []) {
      const d = row(box, `${I.RARITY[o.rarity][0]}: ${I.BASES[o.base].name}`, `Купить (${Q.price(s, npc.id, o.price)})`,
        () => { if (I.buy(inv, o.base, o.rarity, Q.price(s, npc.id, o.price))) api.changed(); }, inv.shards < Q.price(s, npc.id, o.price));
      d.style.borderColor = I.RARITY[o.rarity][1];
    }
    if (npc.forge)
      for (const it of inv.items.filter(i => I.BASES[i.base])) {
        const base = Q.forge(s), rule = { max: base.max, mult: base.mult * api.forgeDiscount() }, price = Math.round(I.reforgeCost(it) * rule.mult);
        const d = row(box, `Перековать: ${I.RARITY[it.rarity][0]} ${I.BASES[it.base].name}`, it.rarity >= rule.max ? 'Предел' : `${price}`,
          () => { if (I.reforge(inv, it.uid, rule)) api.changed(); }, it.rarity >= rule.max || inv.shards < price);
        d.style.borderColor = I.RARITY[it.rarity][1];
      }
  }
  function show(on) {
    $('talk').hidden = !on;
    engine.paused = on;
    if (on) render();
  }
  $('talkClose').onclick = () => show(false);
  return { open(n) { npc = n; line = 0; said = ''; show(true); } };
};
