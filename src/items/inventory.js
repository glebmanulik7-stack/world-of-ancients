// Предметы, редкость, экипировка, улучшение и добыча без Three.js
(function () {
  const RARITY = [['Обычный', '#b8b8b8', 1], ['Необычный', '#6fbf5a', 1.12], ['Редкий', '#4a90e2', 1.26],
    ['Эпический', '#a65bd8', 1.45], ['Легендарный', '#e8962e', 1.7], ['Древний', '#e2474b', 2]];
  const MAX_UP = 5, LIMIT = 40, FORGE_MAX = 4;
  const item = (name, slot, o) => Object.assign({ name, slot }, o);
  // weapon: номер в WOA.combat.WEAPONS
  const BASES = {
    sword: item('Меч', 'weapon', { weapon: 0 }),
    axe: item('Топор', 'weapon', { weapon: 1 }),
    dagger: item('Кинжал', 'weapon', { weapon: 2 }),
    hammer: item('Молот', 'weapon', { weapon: 3, twoHanded: true }),
    bow: item('Лук', 'weapon', { weapon: 4, twoHanded: true }),
    staff: item('Посох', 'weapon', { weapon: 5, twoHanded: true }),
    shield: item('Щит', 'shield', { def: 2, take: 0.1 }),
    light: item('Лёгкая броня', 'armor', { def: 2, agi: 1, move: 0, dodge: 1 }),
    medium: item('Средняя броня', 'armor', { def: 5, agi: 0, move: 0, dodge: 1 }),
    heavy: item('Тяжёлая броня', 'armor', { def: 9, agi: 0, move: -0.08, dodge: 1.2 })
  };
  const art = (name, rarity, icon, text, effect) => ({ name, rarity, icon, text, effect, slot: 'artifact' });
  const ARTIFACTS = {
    ward: art('Каменный оберег', 0, '■', 'Защита +4', { def: 4 }),
    fang: art('Клык орка', 1, '▲', 'Урон +15%', { dmg: 0.15 }),
    wolf: art('Сердце волка', 2, '●', 'Скорость бега +12%', { move: 0.12 }),
    eye: art('Око древних', 3, '◉', 'Навыки перезаряжаются на 30% быстрее', { cd: -0.3 }),
    blood: art('Кровавый камень', 3, '◆', 'Возвращает 8% урона здоровьем', { steal: 0.08 }),
    feather: art('Перо бури', 4, '➶', 'Неуязвимость при уклонении дольше, уклон дешевле на 25%', { iframes: 0.1, dodge: -0.25 }),
    crown: art('Корона владыки', 5, '♛', 'Здоровье +20%, урон +15%', { hp: 0.2, dmg: 0.15 })
  };
  // chance: шанс предмета; roll: сдвиг редкости; art: артефакт и его шанс
  const LOOT = {
    bandit: { chance: 0.4, roll: 0, shards: 4 }, skeleton: { chance: 0.35, roll: 0, shards: 4 },
    orc: { chance: 0.55, roll: 1, shards: 8, art: ['fang', 0.4] }, wolf: { chance: 0.1, roll: 0, shards: 3, art: ['wolf', 0.3] },
    darkElf: { chance: 0.5, roll: 1, shards: 6, art: ['feather', 0.2] }, mage: { chance: 0.6, roll: 1, shards: 10, art: ['eye', 1] },
    heavy: { chance: 1, roll: 2, shards: 20, art: ['blood', 1] }, boss: { chance: 1, roll: 4, shards: 60, art: ['crown', 1] }
  };

  function add(inv, base, rarity, up = 0) {
    const it = { uid: inv.next++, base, rarity: ARTIFACTS[base] ? ARTIFACTS[base].rarity : rarity, up };
    inv.items.push(it);
    return it;
  }
  const info = base => BASES[base] || ARTIFACTS[base];
  const find = (inv, uid) => inv.items.find(i => i.uid === uid);
  const worn = (inv, uid) => Object.values(inv.equip).includes(uid);
  const power = it => RARITY[it.rarity][2] * (1 + 0.1 * it.up);
  const cost = it => 10 * (it.up + 1) * (it.rarity + 1);
  const value = it => 3 * (it.rarity + 1) + it.up * 5;

  function fresh() {
    const inv = { next: 1, shards: 0, items: [], equip: { weapon: 0, shield: 0, armor: 0, art1: 0, art2: 0 }, found: false, opened: [] };
    for (const base of ['sword', 'axe', 'dagger', 'hammer', 'bow', 'staff', 'shield', 'light']) add(inv, base, 0);
    equip(inv, 1);
    equip(inv, 7);
    equip(inv, 8);
    return inv;
  }
  function equip(inv, uid) {
    const it = find(inv, uid);
    if (!it) return false;
    const b = info(it.base), e = inv.equip;
    if (b.slot === 'artifact') {
      if (worn(inv, uid)) return true;
      if (!e.art1) e.art1 = uid; else { e.art2 = e.art2 ? e.art1 : e.art2; if (!e.art2) e.art2 = uid; else e.art1 = uid; }
      return true;
    }
    e[b.slot] = uid;
    // Щит несовместим с двуручным оружием
    const w = find(inv, e.weapon);
    if (b.slot === 'weapon' && b.twoHanded) e.shield = 0;
    if (b.slot === 'shield' && w && info(w.base).twoHanded) e.weapon = best(inv, 'sword') || best(inv, 'axe') || best(inv, 'dagger');
    return true;
  }
  function unequip(inv, uid) {
    for (const slot in inv.equip) if (slot !== 'weapon' && inv.equip[slot] === uid) inv.equip[slot] = 0;
  }
  function best(inv, base) {
    const list = inv.items.filter(i => i.base === base).sort((a, b) => power(b) - power(a));
    return list.length ? list[0].uid : 0;
  }
  // Следующий тип оружия из имеющихся
  function cycle(inv) {
    const types = Object.keys(BASES).filter(k => BASES[k].slot === 'weapon' && best(inv, k));
    const now = find(inv, inv.equip.weapon);
    equip(inv, best(inv, types[(types.indexOf(now && now.base) + 1) % types.length]));
  }
  function upgrade(inv, uid) {
    const it = find(inv, uid);
    if (!it || ARTIFACTS[it.base] || it.up >= MAX_UP || inv.shards < cost(it)) return false;
    inv.shards -= cost(it);
    it.up++;
    return true;
  }
  function dismantle(inv, uid) {
    const it = find(inv, uid);
    if (!it || worn(inv, uid) || ARTIFACTS[it.base]) return false;
    if (BASES[it.base].slot === 'weapon' && inv.items.filter(i => i.base === it.base).length < 2) return false; // последнее не разбираем
    inv.shards += value(it);
    inv.items.splice(inv.items.indexOf(it), 1);
    return true;
  }
  function giveArtifact(inv, key) {
    if (inv.items.some(i => i.base === key)) { inv.shards += 15 * (ARTIFACTS[key].rarity + 1); return null; }
    return add(inv, key, 0);
  }
  // Возвращает названия найденного
  function loot(inv, enemy, rand = Math.random) {
    const t = LOOT[enemy], got = [];
    if (!t) return got;
    inv.shards += t.shards;
    if (rand() < t.chance) {
      const keys = Object.keys(BASES);
      const base = keys[Math.floor(rand() * keys.length)];
      const rarity = Math.min(5, t.roll + Math.floor(Math.pow(rand(), 2.5) * 4));
      if (inv.items.length < LIMIT) { add(inv, base, rarity); got.push(RARITY[rarity][0] + ': ' + BASES[base].name); }
      else inv.shards += 3 * (rarity + 1);
    }
    if (t.art && rand() < t.art[1] && giveArtifact(inv, t.art[0])) got.push('Артефакт: ' + ARTIFACTS[t.art[0]].name);
    return got;
  }
  function buy(inv, base, rarity, price) {
    if (inv.shards < price || inv.items.length >= LIMIT) return false;
    inv.shards -= price;
    add(inv, base, rarity);
    return true;
  }
  // Кузнец поднимает редкость вещи на одну ступень
  const reforgeCost = it => 30 * (it.rarity + 1) * (it.rarity + 1);
  function reforge(inv, uid, rule = { max: FORGE_MAX, mult: 1 }) {
    const it = find(inv, uid);
    if (!it || !BASES[it.base] || it.rarity >= rule.max) return false;
    const price = Math.round(reforgeCost(it) * rule.mult);
    if (inv.shards < price) return false;
    inv.shards -= price;
    it.rarity++;
    return true;
  }
  // Сундук открывается один раз
  function openChest(inv, id, rand = Math.random) {
    if (inv.opened.includes(id)) return null;
    inv.opened.push(id);
    const deep = id === 'dungeon', shards = deep ? 120 : 30 + Math.floor(rand() * 30);
    inv.shards += shards;
    const keys = Object.keys(BASES), base = keys[Math.floor(rand() * keys.length)];
    const rarity = deep ? 3 : 1 + Math.floor(rand() * 2);
    const got = ['Осколки: ' + shards];
    if (inv.items.length < LIMIT) { add(inv, base, rarity); got.push(RARITY[rarity][0] + ': ' + BASES[base].name); }
    return got;
  }
  // Добавляет эффекты экипировки к характеристикам
  function apply(inv, stats) {
    const s = Object.assign({}, stats, { power: 1, take: 0.2, steal: 0, cd: 1, iframes: 0 });
    for (const [slot, uid] of Object.entries(inv.equip)) {
      const it = find(inv, uid);
      if (!it) continue;
      const b = info(it.base);
      if (slot === 'weapon') s.power = power(it);
      else if (slot === 'shield') { s.def += Math.round(b.def * power(it)); s.take = Math.max(0.02, b.take / power(it)); s.blockCost *= 0.75; }
      else if (slot === 'armor') { s.def += Math.round(b.def * power(it)); s.agi += b.agi; s.move += b.move; s.dodgeCost *= b.dodge; }
      else {
        const e = b.effect;
        s.def += e.def || 0;
        s.dmg += e.dmg || 0;
        s.move += e.move || 0;
        s.cd += e.cd || 0;
        s.steal += e.steal || 0;
        s.iframes += e.iframes || 0;
        s.dodgeCost *= 1 + (e.dodge || 0);
        s.hp = Math.round(s.hp * (1 + (e.hp || 0)));
      }
    }
    s.def = Math.min(35, s.def); // не больше 70% поглощения
    return s;
  }
  // Восстановление сохранения с проверкой
  function load(data) {
    if (!data || !Array.isArray(data.items)) return fresh();
    const inv = { next: 1, shards: Number.isInteger(data.shards) && data.shards > 0 ? data.shards : 0, items: [],
      equip: { weapon: 0, shield: 0, armor: 0, art1: 0, art2: 0 }, found: !!data.found,
      opened: Array.isArray(data.opened) ? data.opened.filter(x => typeof x === 'string') : [] };
    for (const it of data.items.slice(0, LIMIT + 10)) {
      if (!it || !info(it.base) || !Number.isInteger(it.uid) || find(inv, it.uid)) continue;
      const fit = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
      inv.items.push({ uid: it.uid, base: it.base, rarity: ARTIFACTS[it.base] ? ARTIFACTS[it.base].rarity : fit(it.rarity, 5), up: fit(it.up, MAX_UP) });
      inv.next = Math.max(inv.next, it.uid + 1);
    }
    for (const slot in inv.equip) {
      const it = find(inv, (data.equip || {})[slot]);
      if (it && info(it.base).slot === slot.replace(/\d/, '').replace(/^art$/, 'artifact') && !worn(inv, it.uid)) inv.equip[slot] = it.uid;
    }
    if (!inv.equip.weapon) {
      if (!best(inv, 'sword')) add(inv, 'sword', 0);
      inv.equip.weapon = best(inv, 'sword');
    }
    return inv;
  }
  WOA.items = { RARITY, BASES, ARTIFACTS, MAX_UP, fresh, load, add, info, find, worn, power, cost, value, equip, unequip, buy, reforge, reforgeCost, FORGE_MAX, openChest, best, cycle, upgrade, dismantle, giveArtifact, loot, apply };
})();
