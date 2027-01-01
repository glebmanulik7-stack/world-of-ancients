// Модели оружия, щита и брони на герое и позы боя
(function () {
  function mesh(group, geo, color, x, y, z, metal = 0.4) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: 0.45 }));
    m.position.set(x, y, z);
    m.castShadow = true;
    group.add(m);
    return m;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const WOOD = 0x5b4330, GRIP = 0x4a3124, GOLD = 0xc8a04e;

  function weaponModel(index, blade) {
    const g = new THREE.Group();
    const add = (w, h, d, color, z, y = 0) => mesh(g, box(w, h, d), color, 0, y, z);
    if (index === 0) { add(0.1, 0.34, 2.7, blade, 1.75); add(0.2, 0.9, 0.16, GOLD, 0.36); add(0.14, 0.14, 0.7, GRIP, 0); }
    if (index === 1) { add(0.18, 0.18, 2.8, WOOD, 1.1); add(0.14, 1.1, 0.8, blade, 2.2, 0.45); }
    if (index === 2) { add(0.08, 0.24, 1.2, blade, 0.9); add(0.16, 0.46, 0.12, GOLD, 0.26); add(0.13, 0.13, 0.5, GRIP, 0); }
    if (index === 3) { add(0.2, 0.2, 3.2, WOOD, 1.2); add(1.1, 0.9, 0.9, blade, 2.8); }
    if (index === 4) {
      add(0.14, 1.6, 0.14, WOOD, 0.35);
      add(0.14, 0.14, 0.14, blade, 0.35, 0);
      for (const s of [-1, 1]) mesh(g, box(0.12, 0.9, 0.12), WOOD, 0, s * 1.15, 0.15).rotation.x = -s * 0.45;
      add(0.03, 2.9, 0.03, 0xe8e0c8, -0.07);
    }
    if (index === 5) { add(0.16, 0.16, 3.4, WOOD, 0.8); mesh(g, new THREE.SphereGeometry(0.34, 10, 8), blade, 0, 0, 2.6, 0.1); }
    return g;
  }
  function dispose(g) {
    if (!g) return;
    g.parent.remove(g);
    g.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
  }
  // gear: { weapon, weaponColor, shieldColor, armor: 'light'|'medium'|'heavy', armorColor }
  WOA.equip = function (hero, gear) {
    const u = hero.userData, n = u.nodes, hand = u.hand, sw = u.sw;
    (u.gear || []).forEach(dispose);
    u.gear = [];
    const attach = (node, g) => { node.add(g); u.gear.push(g); return g; };
    const w = weaponModel(gear.weapon, gear.weaponColor);
    w.position.set(...hand);
    attach(n.armR, w);
    if (gear.shieldColor) {
      const g = new THREE.Group();
      mesh(g, new THREE.CylinderGeometry(0.75, 0.75, 0.14, 16).rotateX(Math.PI / 2), 0x5b4330, 0, 0, 0);
      mesh(g, new THREE.TorusGeometry(0.75, 0.08, 6, 20), gear.shieldColor, 0, 0, 0);
      mesh(g, new THREE.SphereGeometry(0.2, 8, 6), gear.shieldColor, 0, 0, 0.1);
      g.position.set(-hand[0] + 0.1, hand[1] + 0.7, hand[2] + 0.35);
      attach(n.armL, g);
    }
    if (gear.armor) {
      const heavy = gear.armor === 'heavy', base = { light: 0x6b4a2e, medium: 0x777d85, heavy: 0xaab2bc }[gear.armor];
      const metal = gear.armor === 'light' ? 0.05 : 0.55;
      const chest = new THREE.Group();
      mesh(chest, new THREE.CylinderGeometry(1, 0.8, heavy ? 1.7 : 1.4, 14, 1, true), base, 0, -2.45, -0.1, metal)
        .scale.set(sw * (heavy ? 0.93 : 0.89), 1, sw * 0.55);
      mesh(chest, new THREE.TorusGeometry(1, 0.05, 6, 24).rotateX(Math.PI / 2), gear.armorColor, 0, heavy ? -3.3 : -3.15, -0.1)
        .scale.set(sw * 0.8, 1, sw * 0.47);
      attach(n.body, chest);
      if (gear.armor !== 'light')
        for (const [arm, side] of [[n.armL, 1], [n.armR, -1]]) {
          const g = new THREE.Group();
          mesh(g, new THREE.SphereGeometry(heavy ? 0.62 : 0.46, 10, 8), base, side * 0.1, 0.1, 0, metal).scale.y = 0.75;
          attach(arm, g);
        }
    }
  };

  // Накладывает боевую позу поверх обычной анимации
  WOA.combatPose = function (hero, f) {
    const n = hero.userData.nodes, a = f.action;
    const ranged = WOA.combat.WEAPONS[f.weapon].ranged;
    if (a && ranged && (a.kind === 'light' || a.kind === 'heavy')) { // выстрел: обе руки вперёд
      const draw = Math.min(1, a.t / a.windup);
      n.armR.rotation.set(-1.55 * draw, 0, 0.15);
      n.armL.rotation.set(-1.4 * draw, 0, -0.55 * draw);
    } else if (a) {
      const lerp = (x, y, k) => x + (y - x) * Math.min(1, Math.max(0, k));
      // [рука X, рука Z, поворот тела] на замахе и после удара
      const poses = a.kind !== 'light' ? [[-3.0, -0.2, 0], [-0.35, 0, 0]] : [
        [[-2.4, -0.7, -0.5], [-0.6, 0.5, 0.4]],
        [[-1.4, -1.3, 0.7], [-1.3, 0.4, -0.6]],
        [[0.6, -0.2, -0.3], [-1.6, 0.1, 0.2]]][a.index];
      let from = [0, 0, 0], to = poses[0], k = a.t / a.windup;
      if (a.t > a.windup) { from = poses[0]; to = poses[1]; k = (a.t - a.windup) / a.active; }
      if (a.t > a.windup + a.active) { from = poses[1]; to = [0, 0, 0]; k = (a.t - a.windup - a.active) / a.recover; }
      n.armR.rotation.x = lerp(from[0], to[0], k);
      n.armR.rotation.z = lerp(from[1], to[1], k);
      hero.rotation.y += lerp(from[2], to[2], k);
      if (a.kind === 'whirl') { // полный оборот с оружием в сторону
        hero.rotation.y += Math.PI * 2 * Math.min(1, a.t / (a.windup + a.active));
        n.armR.rotation.x = -1.4;
        n.armR.rotation.z = -1.2;
      }
    } else if (f.block) {
      n.armR.rotation.set(-1.25, 0, 0.75);
      n.armL.rotation.set(-1.25, 0, -0.75);
    }
    const d = f.dodge;
    let tilt = f.dead ? -1.45 : f.stun > 0 ? -0.12 : 0;
    if (d && d.kind === 'step') tilt = -0.3 * Math.sin(Math.PI * d.t / d.dur);
    if (d && d.kind === 'roll') {
      const k = d.t / d.dur, tuck = Math.sin(Math.PI * k);
      tilt = k * Math.PI * 2;
      n.legL.rotation.x = n.legR.rotation.x = -1.5 * tuck;
      n.armL.rotation.x = n.armR.rotation.x = -1.2 * tuck;
      // Кувырок вокруг середины тела, а не вокруг головы
      const h = hero.userData.floor * 0.5 * hero.scale.y, yaw = hero.rotation.y;
      hero.position.y += h - h * Math.cos(tilt) + h * 0.35 * tuck;
      hero.position.x -= h * Math.sin(tilt) * Math.sin(yaw);
      hero.position.z -= h * Math.sin(tilt) * Math.cos(yaw);
    }
    hero.rotation.x = tilt;
  };
})();
