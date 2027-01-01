// Тренировочные цели. Голем бьёт по таймеру; полноценный AI появится на этапе 7
WOA.createTargets = function (scene) {
  const { height } = WOA.noise;
  const lambert = color => new THREE.MeshLambertMaterial({ color });
  const list = [];
  function make(name, x, z, hp, golem) {
    const root = new THREE.Group();
    const skin = lambert(golem ? 0x6d6f73 : 0xb89a5a), wood = lambert(0x4d3524);
    function add(parent, geo, mat, px, py, pz) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz);
      m.castShadow = true;
      parent.add(m);
      return m;
    }
    let arm = null;
    if (golem) {
      add(root, new THREE.BoxGeometry(1.5, 1.6, 0.9), skin, 0, 1.7, 0);
      add(root, new THREE.BoxGeometry(0.7, 0.6, 0.7), skin, 0, 2.85, 0);
      add(root, new THREE.BoxGeometry(0.5, 1, 0.6), skin, -0.45, 0.5, 0);
      add(root, new THREE.BoxGeometry(0.5, 1, 0.6), skin, 0.45, 0.5, 0);
      arm = new THREE.Group();
      arm.position.set(-1, 2.3, 0);
      add(arm, new THREE.BoxGeometry(0.4, 1.4, 0.4), skin, 0, -0.6, 0);
      add(arm, new THREE.BoxGeometry(0.45, 0.45, 1.6), wood, 0, -1.3, 0.6);
      root.add(arm);
    } else {
      add(root, new THREE.CylinderGeometry(0.15, 0.2, 2.2, 6), wood, 0, 1.1, 0);
      add(root, new THREE.CylinderGeometry(0.45, 0.4, 1.1, 8), skin, 0, 1.5, 0);
      add(root, new THREE.SphereGeometry(0.33, 8, 6), skin, 0, 2.35, 0);
      add(root, new THREE.BoxGeometry(1.5, 0.14, 0.14), wood, 0, 1.75, 0);
    }
    root.position.set(x, height(x, z), z);
    scene.add(root);
    const t = { name, x, z, r: golem ? 0.9 : 0.55, hp, maxHp: hp, golem, yaw: 0, timer: 1.5, swing: -1, stun: 0, flash: 0, down: 0, root, arm, skin };
    WOA.colliders.push({ x, z, r: t.r, top: height(x, z) + 3, foe: true });
    list.push(t);
  }
  make('Манекен', -6, 6, 80);
  make('Манекен', 6, 6, 80);
  make('Учебный голем', 0, -8, 220, true);

  const WINDUP = 0.9, ACTIVE = 0.18, SWING = 1.35, REACH = 3.4, ARC = 1;
  return {
    list,
    hurt(t) { t.flash = 0.15; },
    stun(t) { t.stun = 1.6; t.swing = -1; t.timer = 1; },
    // hit(t, урон) — удар достал героя; evaded() — герой успел выйти из зоны удара
    update(dt, hero, alive, hit, evaded) {
      for (const t of list) {
        t.flash = Math.max(0, t.flash - dt);
        if (t.hp <= 0) {
          t.down += dt;
          t.root.rotation.x = Math.max(-1.4, -t.down * 5);
          t.swing = -1;
          if (t.down > 4) { t.hp = t.maxHp; t.down = 0; t.root.rotation.x = 0; }
          continue;
        }
        let warn = 0;
        if (t.golem) {
          t.stun = Math.max(0, t.stun - dt);
          const near = alive && Math.hypot(hero.x - t.x, hero.z - t.z) < 4.2;
          let armX = 0;
          if (t.stun > 0) armX = 0.5;
          else if (t.swing < 0) {
            if (near) { t.timer -= dt; if (t.timer <= 0) { t.swing = 0; t.resolved = false; } }
            if (near) t.yaw = Math.atan2(hero.x - t.x, hero.z - t.z);
          } else {
            const before = t.swing;
            t.swing += dt;
            if (t.swing < WINDUP - 0.3) t.yaw = Math.atan2(hero.x - t.x, hero.z - t.z);
            if (t.swing < WINDUP) { armX = -2.8 * Math.min(1, t.swing / 0.5); warn = t.swing / WINDUP; }
            else armX = -0.3;
            // Удар летит по зафиксированному направлению и проверяется всё активное окно
            if (!t.resolved && t.swing >= WINDUP && t.swing <= WINDUP + ACTIVE && WOA.combat.inZone(t, hero, REACH, ARC)) {
              t.resolved = true;
              hit(t, 22);
            }
            if (!t.resolved && before <= WINDUP + ACTIVE && t.swing > WINDUP + ACTIVE) {
              const from = hero.dodgeFrom;
              if (from && from.age < 0.8 && WOA.combat.inZone(t, from, REACH, ARC)) evaded();
            }
            if (t.swing >= SWING) { t.swing = -1; t.timer = 1.6; }
          }
          t.arm.rotation.x += (armX - t.arm.rotation.x) * (1 - Math.exp(-18 * dt));
          t.root.rotation.y = t.yaw;
        }
        t.skin.emissive.setRGB(t.flash > 0 ? 0.6 : warn * 0.45, t.flash > 0 ? 0.6 : 0, t.flash > 0 ? 0.6 : 0);
      }
    }
  };
};
