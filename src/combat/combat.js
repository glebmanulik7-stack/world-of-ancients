// Боевая логика без Three.js: оружие, выносливость, комбо, блок, парирование, попадания
(function () {
  const atk = (windup, active, recover, mult, cost) => ({ windup, active, recover, mult, cost });
  const weapon = (name, reach, speed, power, cost) => ({
    name, reach,
    light: [atk(.18, .12, .24, 1, 12), atk(.16, .12, .24, 1.1, 12), atk(.24, .14, .34, 1.6, 16)]
      .map(a => atk(a.windup * speed, a.active * speed, a.recover * speed, a.mult * power, a.cost * cost)),
    heavy: atk(.5 * speed, .16 * speed, .42 * speed, 2.4 * power, 28 * cost)
  });
  const WEAPONS = [weapon('Меч', 2.5, 1, 1, 1), weapon('Топор', 2.6, 1.25, 1.35, 1.2), weapon('Кинжал', 1.9, .7, .65, .7),
    weapon('Молот', 2.7, 1.5, 1.8, 1.45),
    Object.assign(weapon('Лук', 18, 1.3, .85, .9), { ranged: true, shot: 30 }),
    Object.assign(weapon('Посох', 15, 1.45, 1, 1.1), { ranged: true, shot: 20, magic: true })];
  const PARRY = 0.22; // окно парирования после нажатия блока, сек

  // speed: начальная скорость рывка, from..to: окно неуязвимости в секундах
  const DODGES = {
    roll: { cost: 22, dur: 0.55, speed: 9.5, from: 0.06, to: 0.38 },
    step: { cost: 14, dur: 0.32, speed: 8.6, from: 0.03, to: 0.22 }
  };
  const COOLDOWN = 0.3;
  // Боевые навыки; перезарядка в секундах
  const SKILLS = {
    whirl: { name: 'Вихрь', cost: 35, cd: 8 },
    heal: { name: 'Второе дыхание', cost: 0, cd: 30 },
    lunge: { name: 'Смертельный выпад', cost: 30, cd: 10 }
  };
  // stats: {hp, str, def, agi, sta} и необязательные бонусы талантов
  function create(stats) {
    return { stats, hp: stats.hp, maxHp: stats.hp, stamina: stats.sta * 9, maxStamina: stats.sta * 9,
      weapon: 0, action: null, cooldowns: {}, dodge: null, cooldown: 0, queued: false, block: false, blockTime: 0, stun: 0, counter: 0, rest: 0, calm: 0, dead: false };
  }
  function start(f, kind, index) {
    const w = WEAPONS[f.weapon], a = kind === 'heavy' ? w.heavy : w.light[index];
    if (f.stamina < a.cost) return false;
    f.stamina -= a.cost;
    f.rest = 0;
    const k = 1 - (f.stats.agi - 10) * 0.02; // ловкость ускоряет удары
    f.action = { kind, index, t: 0, windup: a.windup * k, active: a.active * k, recover: a.recover * k,
      mult: a.mult, hit: new Set() };
    f.action.dur = f.action.windup + f.action.active + f.action.recover;
    return true;
  }
  function attack(f, kind) {
    if (f.dead || f.stun > 0 || f.block || f.dodge) return false;
    if (f.action) {
      if (kind === 'light' && f.action.kind === 'light' && f.action.index < 2) f.queued = true;
      return false;
    }
    return start(f, kind, 0);
  }
  const clever = f => ((f.stats.int || 10) - 10);
  function skill(f, id) {
    const k = SKILLS[id];
    if (!k || f.dead || f.stun > 0 || f.dodge || f.action || f.block || f.cooldowns[id] > 0 || f.stamina < k.cost) return false;
    f.stamina -= k.cost;
    f.cooldowns[id] = k.cd * Math.max(0.6, 1 - clever(f) * 0.02) * (f.stats.cd || 1);
    const power = 1 + clever(f) * 0.03;
    if (id === 'heal') { f.hp = Math.min(f.maxHp, f.hp + f.maxHp * Math.min(0.6, 0.35 * power)); return true; }
    f.rest = 0;
    const whirl = id === 'whirl', w = WEAPONS[f.weapon];
    f.action = { kind: id, index: 0, t: 0, windup: whirl ? 0.2 : 0.35, active: whirl ? 0.3 : 0.15, recover: 0.35,
      mult: (whirl ? 1.8 : 3.5) * w.heavy.mult / 2.4 * power, arc: whirl ? 7 : 0.6, extra: whirl ? 0.8 : 1.8, hit: new Set() };
    f.action.dur = f.action.windup + f.action.active + f.action.recover;
    return true;
  }
  function setBlock(f, on) {
    const can = on && !f.dead && f.stun <= 0 && !f.action && !f.dodge;
    if (can && !f.block) f.blockTime = 0;
    f.block = can;
  }
  // dirX, dirZ: направление ввода в мире. Без ввода — отскок назад от взгляда yaw
  function dodge(f, dirX, dirZ, yaw) {
    if (f.dead || f.stun > 0 || f.dodge || f.cooldown > 0) return false;
    if (f.action && f.action.t < f.action.windup + f.action.active) return false; // удар можно прервать только на выходе
    const len = Math.hypot(dirX, dirZ), kind = len > 0.2 ? 'roll' : 'step', d = DODGES[kind];
    const cost = d.cost * (f.stats.dodgeCost || 1);
    if (f.stamina < cost) return false;
    f.stamina -= cost;
    f.rest = 0;
    f.action = null;
    f.queued = false;
    f.block = false;
    f.dodge = { kind, t: 0, dur: d.dur, from: d.from, to: d.to + (f.stats.iframes || 0),
      speed: d.speed * (1 + (f.stats.agi - 12) * 0.02),
      x: kind === 'roll' ? dirX / len : -Math.sin(yaw), z: kind === 'roll' ? dirZ / len : -Math.cos(yaw) };
    return true;
  }
  const invulnerable = f => !!f.dodge && f.dodge.t >= f.dodge.from && f.dodge.t <= f.dodge.to;
  // Текущая скорость рывка или null
  function dash(f) {
    const d = f.dodge;
    if (!d) return null;
    const v = d.speed * (1 - 0.6 * Math.pow(Math.min(1, d.t / d.dur), 2));
    return { x: d.x * v, z: d.z * v };
  }
  // Находится ли цель в зоне удара источника
  const inZone = (source, pos, reach, arc) => Math.hypot(pos.x - source.x, pos.z - source.z) < reach && angleTo(source, pos) < arc;
  // Угол между направлением взгляда (yaw) и целью
  const angleTo = (from, to) => {
    const a = Math.atan2(to.x - from.x, to.z - from.z) - from.yaw;
    return Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  };
  // Наносит урон цели с учётом характеристик, оружия и талантов. Посох бьёт от интеллекта
  function damage(f, e, from, mult, kind, magic) {
    let dmg = (magic ? f.stats.int : f.stats.str) * 1.2 * mult * (f.stats.dmg || 1) * (f.stats.power || 1);
    if (f.stats.prof) dmg *= f.stats.prof[f.weapon] || 1; // расовое владение оружием
    if (f.hp < f.maxHp * 0.4) dmg *= f.stats.berserk || 1;
    if (f.stats.crit && Math.random() < f.stats.crit) dmg *= 1.8;
    if (f.counter > 0) { dmg *= 1.8; f.counter = 0; }
    dmg = Math.round(dmg);
    if (e.absorb) dmg = e.absorb(dmg, from, kind); // блок противника
    e.hp = Math.max(0, e.hp - dmg);
    if (f.stats.steal && !f.dead) f.hp = Math.min(f.maxHp, f.hp + dmg * f.stats.steal);
    return dmg;
  }
  // Двигает снаряды героя; поражённые и долетевшие помечаются done
  function moveShots(f, shots, targets, dt) {
    const hits = [];
    for (const s of shots) {
      const parts = Math.ceil(s.speed * dt / 0.4) || 1; // мелкие шаги, чтобы не пролетать сквозь цель
      for (let i = 0; i < parts && !s.done; i++) {
        s.x += Math.sin(s.yaw) * s.speed * dt / parts;
        s.z += Math.cos(s.yaw) * s.speed * dt / parts;
        const e = targets.find(t => t.hp > 0 && Math.hypot(t.x - s.x, t.z - s.z) < t.r + 0.25);
        if (e) { s.done = true; hits.push({ target: e, dmg: damage(f, e, s, s.mult, s.kind, s.magic) }); }
      }
      if ((s.life -= dt) <= 0) s.done = true;
    }
    return hits;
  }
  // Продвигает таймеры и возвращает список попаданий по целям
  function update(f, pos, targets, dt) {
    const events = [];
    f.stun = Math.max(0, f.stun - dt);
    f.counter = Math.max(0, f.counter - dt);
    f.rest += dt;
    f.calm += dt;
    for (const id in f.cooldowns) f.cooldowns[id] = Math.max(0, f.cooldowns[id] - dt);
    f.cooldown = Math.max(0, f.cooldown - dt);
    if (f.dodge && (f.dodge.t += dt) >= f.dodge.dur) { f.dodge = null; f.cooldown = COOLDOWN; }
    if (f.block) { f.blockTime += dt; }
    const a = f.action;
    if (a) {
      a.t += dt;
      const w = WEAPONS[f.weapon];
      const shooting = w.ranged && (a.kind === 'light' || a.kind === 'heavy');
      if (shooting) {
        if (!a.fired && a.t >= a.windup) {
          a.fired = true;
          events.push({ shot: { x: pos.x, z: pos.z, yaw: pos.yaw, speed: w.shot, life: w.reach / w.shot, mult: a.mult, kind: a.kind, magic: !!w.magic, big: a.kind === 'heavy' } });
        }
      } else if (a.t >= a.windup && a.t - dt < a.windup + a.active) {
        const reach = (w.ranged ? 2.5 : w.reach) + (a.extra || 0);
        for (const e of targets) {
          if (e.hp <= 0 || a.hit.has(e)) continue;
          if (Math.hypot(e.x - pos.x, e.z - pos.z) > reach + e.r || angleTo(pos, e) > (a.arc || 1.1)) continue;
          a.hit.add(e);
          events.push({ target: e, dmg: damage(f, e, pos, a.mult, a.kind, false) });
        }
      }
      if (a.t >= a.dur) {
        f.action = null;
        if (f.queued && a.kind === 'light') start(f, 'light', a.index + 1);
        f.queued = false;
      }
    }
    if (!f.action && !f.dodge && f.rest > 0.6) f.stamina = Math.min(f.maxStamina, f.stamina + (f.block ? 8 : 26) * dt);
    if (!f.dead && f.calm > 6) f.hp = Math.min(f.maxHp, f.hp + 4 * dt);
    return events;
  }
  // Удар по герою. Возвращает 'miss', 'dodge', 'parry', 'block', 'break' или 'hit'
  function receive(f, pos, source, dmg) {
    if (f.dead) return 'miss';
    if (invulnerable(f)) return 'dodge';
    const real = dmg * (1 - f.stats.def / 50);
    f.calm = 0;
    let result = 'hit';
    if (f.block && angleTo(pos, source) < 1.25) {
      if (f.blockTime <= PARRY + (f.stats.parry || 0)) { f.counter = 1.5; return 'parry'; }
      f.rest = 0;
      f.stamina -= dmg * 1.6 * (f.stats.blockCost || 1);
      if (f.stamina > 0) { f.hp -= real * (f.stats.take === undefined ? 0.2 : f.stats.take); result = 'block'; }
      else { f.stamina = 0; f.block = false; f.stun = 0.9; f.hp -= real; result = 'break'; }
    } else {
      f.hp -= real;
      f.stun = 0.35;
      f.action = null;
      f.queued = false;
      f.block = false;
      f.dodge = null;
    }
    if (f.hp <= 0) { f.hp = 0; f.dead = true; f.block = false; f.action = null; }
    return result;
  }
  WOA.combat = { moveShots, WEAPONS, SKILLS, skill, create, attack, setBlock, update, receive, angleTo, dodge, dash, invulnerable, inZone };
})();
