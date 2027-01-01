// Поведение противников без Three.js
(function () {
  const ACTIVE = 0.18, LOCK = 0.25, SAFE = 24; // SAFE: в деревню враги не заходят
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const turn = (e, to, k) => { const a = Math.atan2(to.x - e.x, to.z - e.z); e.yaw += Math.atan2(Math.sin(a - e.yaw), Math.cos(a - e.yaw)) * k; };

  function create(key, x, z) {
    const t = WOA.enemyTypes[key];
    return { key, type: t, name: t.name, x, z, y: 0, yaw: 0, home: { x, z }, r: t.r, hp: t.hp, maxHp: t.hp,
      state: 'patrol', timer: 1, cooldown: 0, attack: null, goal: null, side: 1, guardTime: 0, seen: null, speed: 0, dead: 0 };
  }
  // Шаг в сторону точки; speed < 0 означает отход
  function walk(e, to, speed, dt) {
    const d = dist(e, to);
    if (d < 0.01) return;
    const step = speed > 0 ? Math.min(speed * dt, d) : speed * dt;
    const ox = e.x, oz = e.z;
    e.x += (to.x - e.x) / d * step;
    e.z += (to.z - e.z) / d * step;
    if (WOA.physics) WOA.physics.collide(e);
    if (Math.hypot(e.x, e.z) < SAFE || WOA.noise.height(e.x, e.z) < -2.5) { e.x = ox; e.z = oz; }
    e.speed = Math.hypot(e.x - ox, e.z - oz) / (dt || 1);
  }
  function startAttack(e, kind, rand) {
    const t = e.type, rage = t.boss && e.hp < e.maxHp / 2 ? 0.75 : 1; // вторая фаза босса
    // Небольшой разброс замаха не даёт уклоняться по счёту
    const windup = (kind === 'slam' ? 1.3 : t.windup) * rage * (0.9 + rand() * 0.3);
    e.attack = { kind, t: 0, windup, resolved: false };
    e.state = 'attack';
  }
  // ctx: dt, alive, action (текущий удар героя), hit(e, урон), shoot(e), evaded(e), rand
  function update(e, p, ctx) {
    const t = e.type, dt = ctx.dt, rand = ctx.rand || Math.random;
    e.speed = 0;
    if (e.hp <= 0) {
      e.state = 'dead';
      e.attack = null;
      e.dead += dt;
      if (e.dead > 40 && dist(p, e.home) > 30) Object.assign(e, create(e.key, e.home.x, e.home.z));
      return;
    }
    e.cooldown = Math.max(0, e.cooldown - dt);
    e.guardTime = Math.max(0, e.guardTime - dt);
    const d = dist(e, p), away = dist(e, e.home);
    const engaged = e.state !== 'patrol' && e.state !== 'return';

    if (engaged && (!ctx.alive || away > t.leash || Math.hypot(p.x, p.z) < SAFE)) { e.state = 'return'; e.attack = null; }

    if (e.state === 'patrol' || e.state === 'return') {
      const facing = WOA.combat.angleTo(e, p) < 1.9;
      const canSee = ctx.alive && Math.hypot(p.x, p.z) >= SAFE && d < t.sight && (facing || d < 5);
      if (e.state === 'return') {
        turn(e, e.home, 1 - Math.exp(-8 * dt));
        walk(e, e.home, t.speed, dt);
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.2 * dt);
        if (away < 1) e.state = 'patrol';
      } else if (canSee) { e.state = 'alert'; e.timer = 0.4; }
      else if (e.goal) {
        turn(e, e.goal, 1 - Math.exp(-6 * dt));
        walk(e, e.goal, t.speed * 0.35, dt);
        e.timer -= dt;
        if (dist(e, e.goal) < 0.5 || e.timer < -5) { e.goal = null; e.timer = 1 + rand() * 2; }
      } else if ((e.timer -= dt) <= 0) {
        e.goal = { x: e.home.x + (rand() - 0.5) * 12, z: e.home.z + (rand() - 0.5) * 12 };
        e.timer = 0;
      }
      return;
    }
    if (e.state === 'alert') { turn(e, p, 1); if ((e.timer -= dt) <= 0) e.state = 'chase'; return; }
    if (e.state === 'stagger') { if ((e.timer -= dt) <= 0) e.state = 'chase'; return; }

    if (e.state === 'attack') {
      const a = e.attack, before = a.t, slam = a.kind === 'slam';
      a.t += dt;
      if (a.t < a.windup - LOCK) turn(e, p, 1 - Math.exp(-10 * dt)); // потом направление фиксируется
      if (t.ranged) {
        if (before < a.windup && a.t >= a.windup) ctx.shoot(e);
      } else {
        const reach = slam ? 5.5 : t.reach + 0.5, arc = slam ? 7 : 1;
        if (!a.resolved && a.t >= a.windup && a.t <= a.windup + ACTIVE && WOA.combat.inZone(e, p, reach, arc)) {
          a.resolved = true;
          const result = ctx.hit(e, slam ? t.dmg * 1.3 : t.dmg);
          if (result === 'dodge') dodged(e, rand);
          if (result === 'parry') parried(e);
          if (!e.attack) return;
        }
        if (!a.resolved && before <= a.windup + ACTIVE && a.t > a.windup + ACTIVE) {
          const from = p.dodgeFrom;
          if (from && from.age < 0.8 && WOA.combat.inZone(e, from, reach, arc)) { ctx.evaded(e); dodged(e, rand); }
        }
      }
      if (a.t >= a.windup + ACTIVE + t.recover) {
        e.attack = null;
        e.state = 'chase';
        if (e.followUp) { e.followUp = false; e.cooldown = 0.15; } else e.cooldown = t.cooldown * (t.boss && e.hp < e.maxHp / 2 ? 0.6 : 1);
        e.side = rand() < 0.5 ? -1 : 1;
      }
      return;
    }

    // chase: выбор дистанции, защита, начало атаки
    turn(e, p, 1 - Math.exp(-9 * dt));
    if (ctx.action && ctx.action !== e.seen && d < 3.8) {
      e.seen = ctx.action; // на каждый удар героя решение принимается один раз
      if (rand() < t.guard) e.guardTime = 0.8;
    }
    if (e.guardTime > 0) return;
    if (t.ranged) {
      if (d < t.keep * 0.6) walk(e, p, -t.speed * 0.8, dt);
      else if (d > t.reach) walk(e, p, t.speed, dt);
      if (e.cooldown <= 0 && d <= t.reach) startAttack(e, 'shot', rand);
    } else if (e.cooldown <= 0) {
      if (d > t.reach * 0.9 + e.r * 0.3) walk(e, p, t.speed, dt);
      else startAttack(e, t.slam && rand() < 0.35 ? 'slam' : 'swing', rand);
    } else if (d > t.keep + 0.5) walk(e, p, t.speed * 0.8, dt);
    else if (d < t.keep - 1) walk(e, p, -t.speed * 0.45, dt);
    else walk(e, { x: e.x + (p.z - e.z) * e.side, z: e.z - (p.x - e.x) * e.side }, t.speed * 0.35, dt); // обход по кругу
  }
  // Реакция на уклонение героя: опытные враги бьют вдогонку, остальные теряют равновесие
  function dodged(e, rand) {
    if (e.type.combo && !e.wasFollowUp && rand() < 0.6) e.followUp = e.wasFollowUp = true;
    else { e.wasFollowUp = false; if (!e.type.boss) { e.state = 'stagger'; e.attack = null; e.timer = 0.9; e.cooldown = 0.6; } }
  }
  function parried(e) {
    e.attack = null;
    e.state = 'stagger';
    e.timer = e.type.boss ? 0.9 : 1.6;
    e.cooldown = 0.5;
  }
  // Урон с учётом блока: сильный удар пробивает защиту
  function absorb(e, dmg, from, kind) {
    let real = dmg;
    if (e.guardTime > 0 && WOA.combat.angleTo(e, from) < 1.2) {
      if (kind === 'heavy') { e.guardTime = 0; e.state = 'stagger'; e.timer = 1; }
      else real = Math.round(dmg * 0.2);
    }
    if (e.state === 'patrol' || e.state === 'return') { e.state = 'chase'; e.goal = null; }
    return real;
  }
  WOA.brain = { create, update, absorb, parried };
})();
