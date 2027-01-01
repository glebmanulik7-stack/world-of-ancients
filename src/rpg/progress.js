// Опыт, уровни, характеристики и таланты без Three.js
(function () {
  const MAX = 30, ATTR_PER_LEVEL = 3, BASE_SPEED = 10;
  const ATTRS = [['str', 'Сила', 'урон'], ['agi', 'Ловкость', 'скорость ударов и перекат'], ['sta', 'Выносливость', 'запас сил и здоровья'],
    ['int', 'Интеллект', 'сила и перезарядка навыков'], ['spd', 'Скорость', 'бег'], ['def', 'Защита', 'меньше урона']];
  const talent = (id, branch, tier, max, name, text, skill) => ({ id, branch, tier, max, name, text, skill });
  const BRANCHES = { war: 'Воин', guard: 'Страж', hunt: 'Следопыт' };
  const TALENTS = [
    talent('power', 'war', 1, 3, 'Тяжёлая рука', '+8% урона за ранг'),
    talent('whirl', 'war', 2, 1, 'Вихрь', 'Навык: удар по всем вокруг', 'whirl'),
    talent('berserk', 'war', 3, 1, 'Берсерк', '+30% урона при здоровье ниже 40%'),
    talent('tough', 'guard', 1, 3, 'Закалка', '+8% здоровья за ранг'),
    talent('heal', 'guard', 2, 1, 'Второе дыхание', 'Навык: восстановить здоровье', 'heal'),
    talent('shield', 'guard', 3, 1, 'Железный щит', 'Блок дешевле, окно парирования шире'),
    talent('nimble', 'hunt', 1, 3, 'Проворство', 'Уклонение дешевле на 10% за ранг'),
    talent('lunge', 'hunt', 2, 1, 'Смертельный выпад', 'Навык: мощный дальний удар', 'lunge'),
    talent('crit', 'hunt', 3, 1, 'Меткость', '20% шанс ударить в 1,8 раза сильнее')
  ];
  const XP = { bandit: 40, skeleton: 35, orc: 80, darkElf: 60, wolf: 30, mage: 80, heavy: 150, boss: 600 };
  // Особенности рас. prof: множитель урона по номеру оружия из combat.WEAPONS
  const RACES = {
    human: { text: 'Быстро учатся: +10% опыта', xp: 1.1, forge: 1, prof: {} },
    elf: { text: 'Меткость и магия: лук и посох +15% урона', xp: 1, forge: 1, prof: { 4: 1.15, 5: 1.15 } },
    dwarf: { text: 'Тяжёлое оружие и кузнечное дело: топор и молот +15% урона, перековка на 20% дешевле', xp: 1, forge: 0.8, prof: { 1: 1.15, 3: 1.15 } }
  };
  const need = level => Math.round(100 * Math.pow(level, 1.4));

  const fresh = () => ({ level: 1, xp: 0, attrs: {}, talents: {}, skill: null });
  // Проверяет сохранение: лишние или испорченные очки не принимаются
  function load(data) {
    const s = fresh();
    if (!data || typeof data !== 'object') return s;
    const int = (v, max) => Number.isInteger(v) && v > 0 ? Math.min(v, max) : 0;
    s.level = int(data.level, MAX) || 1;
    s.xp = int(data.xp, need(s.level) - 1);
    for (const [id] of ATTRS) {
      const n = int((data.attrs || {})[id], attrPoints(s));
      if (n) s.attrs[id] = n;
    }
    for (const t of TALENTS)
      for (let i = int((data.talents || {})[t.id], t.max); i > 0; i--) learn(s, t.id);
    if (skills(s).includes(data.skill)) s.skill = data.skill;
    return s;
  }
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const attrPoints = s => (s.level - 1) * ATTR_PER_LEVEL - sum(s.attrs);
  const talentPoints = s => s.level - 1 - sum(s.talents);
  const skills = s => TALENTS.filter(t => t.skill && s.talents[t.id]).map(t => t.skill);
  const rank = (s, id) => s.talents[id] || 0;

  // Возвращает число полученных уровней
  function gain(s, xp) {
    let ups = 0;
    s.xp += xp;
    while (s.level < MAX && s.xp >= need(s.level)) { s.xp -= need(s.level); s.level++; ups++; }
    if (s.level >= MAX) s.xp = 0;
    return ups;
  }
  function spend(s, attr) {
    if (attrPoints(s) <= 0 || !ATTRS.some(a => a[0] === attr)) return false;
    s.attrs[attr] = (s.attrs[attr] || 0) + 1;
    return true;
  }
  // Второй ярус: 2 очка в первом и 3 уровень. Третий: навык ветки и 6 уровень
  function locked(s, id) {
    const t = TALENTS.find(x => x.id === id);
    const prev = TALENTS.find(x => x.branch === t.branch && x.tier === t.tier - 1);
    if (t.tier === 2 && (s.level < 3 || rank(s, prev.id) < 2)) return 'Нужен 3 уровень и 2 ранга «' + prev.name + '»';
    if (t.tier === 3 && (s.level < 6 || !rank(s, prev.id))) return 'Нужен 6 уровень и «' + prev.name + '»';
    return '';
  }
  function learn(s, id) {
    const t = TALENTS.find(x => x.id === id);
    if (!t || talentPoints(s) <= 0 || rank(s, id) >= t.max || locked(s, id)) return false;
    s.talents[id] = rank(s, id) + 1;
    if (t.skill && !s.skill) s.skill = t.skill;
    return true;
  }
  function reset(s) { s.attrs = {}; s.talents = {}; s.skill = null; }
  function specialization(s) {
    const score = Object.keys(BRANCHES).map(b => [b, TALENTS.filter(t => t.branch === b).reduce((n, t) => n + rank(s, t.id), 0)])
      .sort((a, b) => b[1] - a[1]);
    return score[0][1] >= 3 && score[0][1] > score[1][1] ? BRANCHES[score[0][0]] : 'Без специализации';
  }
  // Итоговые боевые параметры. base: стартовые характеристики расы
  function stats(s, base) {
    const v = id => (id === 'spd' ? BASE_SPEED : base[id]) + (s.attrs[id] || 0);
    const out = {};
    for (const [id] of ATTRS) out[id] = v(id);
    out.hp = Math.round((base.hp + (s.level - 1) * 8 + (s.attrs.sta || 0) * 4) * (1 + 0.08 * rank(s, 'tough')));
    out.dmg = 1 + 0.08 * rank(s, 'power');
    out.berserk = rank(s, 'berserk') ? 1.3 : 1;
    out.dodgeCost = 1 - 0.1 * rank(s, 'nimble');
    out.blockCost = rank(s, 'shield') ? 0.6 : 1;
    out.parry = rank(s, 'shield') ? 0.06 : 0;
    out.crit = rank(s, 'crit') ? 0.2 : 0;
    out.move = 1 + (out.spd - BASE_SPEED) * 0.02;
    return out;
  }
  WOA.rpg = { RACES, ATTRS, TALENTS, BRANCHES, XP, MAX, need, fresh, load, gain, spend, learn, locked, reset, rank, skills, specialization, stats, attrPoints, talentPoints };
})();
