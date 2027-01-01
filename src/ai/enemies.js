// Модели противников, анимации, стрелы и заклинания, лагерь разбойников
WOA.createEnemies = function (scene) {
  const { height } = WOA.noise;
  const B = WOA.brain;
  const materials = {};
  const lambert = color => materials[color] || (materials[color] = new THREE.MeshLambertMaterial({ color }));
  function part(parent, geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function limb(parent, x, y, z, w, h, mat) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    part(g, box(w, h, w), mat, 0, -h / 2, 0);
    parent.add(g);
    return g;
  }
  function build(t) {
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    // Собственный материал туловища: на нём видно замах и получение урона
    const glow = new THREE.MeshLambertMaterial({ color: t.wolf ? t.skin : t.cloth });
    const skin = lambert(t.skin);
    const m = { root, body, glow, legs: [], arm: null, off: null };
    if (t.wolf) {
      part(body, box(0.6, 0.6, 1.5), glow, 0, 0.85, 0);
      part(body, box(0.45, 0.45, 0.55), skin, 0, 1.15, 0.9);
      part(body, box(0.2, 0.2, 0.35), skin, 0, 1.05, 1.3);
      for (const x of [-0.15, 0.15]) part(body, box(0.1, 0.22, 0.08), skin, x, 1.45, 0.8);
      part(body, box(0.15, 0.15, 0.7), skin, 0, 1.05, -1).rotation.x = 0.5;
      for (const [x, z] of [[-0.22, 0.55], [0.22, 0.55], [-0.22, -0.55], [0.22, -0.55]]) m.legs.push(limb(body, x, 0.65, z, 0.17, 0.65, skin));
    } else {
      const thin = t.thin ? 0.55 : 1;
      for (const x of [-0.22, 0.22]) m.legs.push(limb(body, x, 1, 0, 0.28 * thin, 1, t.thin ? skin : lambert('#2e2620')));
      part(body, box(0.8 * thin, 0.95, 0.45), glow, 0, 1.48, 0);
      part(body, box(0.45, 0.45, 0.45), skin, 0, 2.22, 0);
      for (const x of [-0.1, 0.1]) part(body, box(0.08, 0.06, 0.02), lambert('#140c0a'), x, 2.27, 0.235);
      if (t.ears) for (const x of [-0.3, 0.3]) part(body, box(0.2, 0.08, 0.06), skin, x, 2.3, 0);
      if (t.hair) part(body, box(0.52, 0.55, 0.2), lambert(t.hair), 0, 2.2, -0.2);
      if (t.tusks) for (const x of [-0.12, 0.12]) part(body, box(0.06, 0.16, 0.06), lambert('#eee6cc'), x, 2.08, 0.24);
      if (t.boss) for (const x of [-0.24, 0.24]) part(body, new THREE.ConeGeometry(0.09, 0.45, 5), lambert('#2a1a14'), x, 2.62, 0);
      if (t.weapon === 'staff') part(body, new THREE.ConeGeometry(0.6, 1.4, 8), glow, 0, 0.75, 0);
      m.off = limb(body, 0.53 * thin + 0.03, 1.85, 0, 0.22 * thin, 0.85, skin);
      m.arm = limb(body, -0.53 * thin - 0.03, 1.85, 0, 0.22 * thin, 0.85, skin);
      const steel = lambert('#aeb6bd'), wood = lambert('#5b4330'), hand = -0.82;
      if (t.weapon === 'sword') part(m.arm, box(0.07, 0.12, 1.1), steel, 0, hand, 0.55);
      if (t.weapon === 'axe') { part(m.arm, box(0.1, 0.1, 1.3), wood, 0, hand, 0.5); part(m.arm, box(0.08, 0.55, 0.4), steel, 0, hand + 0.2, 1); }
      if (t.weapon === 'hammer') { part(m.arm, box(0.12, 0.12, 1.3), wood, 0, hand, 0.5); part(m.arm, box(0.55, 0.45, 0.45), steel, 0, hand, 1.15); }
      if (t.weapon === 'bow') part(m.arm, box(0.07, 1.3, 0.1), wood, 0, hand, 0.15);
      if (t.weapon === 'staff') { part(m.arm, box(0.09, 0.09, 1.6), wood, 0, hand, 0.4); part(m.arm, new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshBasicMaterial({ color: 0xb46bff }), 0, hand, 1.25); }
    }
    root.scale.setScalar(t.scale);
    scene.add(root);
    // Полоса здоровья над головой
    m.bar = new THREE.Sprite(new THREE.SpriteMaterial({ color: t.boss ? 0xffa030 : 0xd9453c }));
    scene.add(m.bar);
    return m;
  }

  const list = WOA.enemySpawns.map(([key, x, z]) => {
    const e = B.create(key, x, z);
    const view = build(e.type);
    let flash = 0, walkPhase = 0, lastHp = e.hp;
    e.view = view;
    e.absorb = (dmg, from, kind) => B.absorb(e, dmg, from, kind);
    e.animate = (dt, far) => {
      view.root.visible = !far && !(e.hp <= 0 && e.dead > 6);
      view.bar.visible = view.root.visible && e.hp > 0 && e.hp < e.maxHp;
      if (e.hp < lastHp) flash = 0.15;
      lastHp = e.hp;
      flash -= dt;
      if (far) return;
      const a = e.attack, ground = height(e.x, e.z);
      view.root.position.set(e.x, ground, e.z);
      view.root.rotation.y = e.yaw;
      walkPhase += e.speed * dt * 2;
      const s = e.speed > 0.2 ? Math.sin(walkPhase) * 0.6 : 0;
      view.legs.forEach((leg, i) => { leg.rotation.x = i === 1 || i === 2 ? -s : s; });
      const warn = a && a.t < a.windup ? a.t / a.windup : 0;
      if (view.arm) {
        let arm = -s * 0.5, off = s * 0.5;
        if (a) arm = e.type.ranged ? -1.6 : a.t < a.windup ? -2.8 * Math.min(1, warn * 1.6) : -0.3;
        if (e.guardTime > 0) { arm = -1.4; off = -1.4; }
        if (e.state === 'stagger') arm = 0.6;
        view.arm.rotation.x += (arm - view.arm.rotation.x) * (1 - Math.exp(-18 * dt));
        view.off.rotation.x += (off - view.off.rotation.x) * (1 - Math.exp(-14 * dt));
        view.body.rotation.x = e.state === 'stagger' ? -0.25 : 0;
      } else {
        // Волк приседает и прыгает вперёд
        view.body.position.z = a ? (a.t < a.windup ? -0.35 * warn : 0.6) : 0;
        view.body.position.y = a && a.t < a.windup ? -0.15 * warn : 0;
      }
      view.root.rotation.z = e.hp <= 0 ? Math.min(1.5, e.dead * 5) : 0;
      view.glow.emissive.setRGB(flash > 0 ? 0.7 : warn * 0.6, flash > 0 ? 0.7 : e.guardTime > 0 ? 0.15 : 0, flash > 0 ? 0.7 : e.guardTime > 0 ? 0.35 : 0);
      view.bar.position.set(e.x, ground + (e.type.wolf ? 2 : 3.1) * e.type.scale, e.z);
      view.bar.scale.set((e.type.boss ? 3 : 1.2) * e.hp / e.maxHp, 0.14, 1);
    };
    return e;
  });

  // Палатки лагеря
  for (const [x, z] of [[-45, -45], [-36, -52], [-52, -40]]) {
    part(scene, new THREE.ConeGeometry(2.2, 2.6, 5), lambert('#7a5c3a'), x, height(x, z) + 1.3, z);
    WOA.colliders.push({ x, z, r: 1.7, top: height(x, z) + 2.6 });
  }

  const shots = [];
  function shoot(e, p) {
    const magic = e.key === 'mage';
    const mesh = new THREE.Mesh(magic ? new THREE.SphereGeometry(0.35, 8, 6) : box(0.1, 0.1, 1),
      new THREE.MeshBasicMaterial({ color: magic ? 0xb46bff : 0xf0e0b0 }));
    scene.add(mesh);
    const y = height(e.x, e.z) + 1.7 * e.type.scale, speed = magic ? 12 : 22;
    const flight = Math.max(0.1, Math.hypot(p.x - e.x, p.z - e.z) / speed);
    // Летит по направлению выстрела, за героем не поворачивает
    shots.push({ mesh, x: e.x, z: e.z, y, vx: Math.sin(e.yaw) * speed, vz: Math.cos(e.yaw) * speed,
      vy: (p.y + 1.3 - y) / flight, life: 2, dmg: e.type.dmg, resolved: false });
  }
  function removeShot(i) {
    const s = shots[i];
    scene.remove(s.mesh);
    s.mesh.geometry.dispose();
    s.mesh.material.dispose();
    shots.splice(i, 1);
  }

  return {
    list,
    // hit(источник, урон) возвращает результат; evaded() — герой вышел из зоны удара
    update(dt, p, alive, action, view, hit, evaded) {
      for (const e of list) {
        const d = Math.hypot(e.x - p.x, e.z - p.z);
        if (d < 70 || e.hp <= 0) B.update(e, p, { dt, alive, action, hit, evaded, shoot: who => shoot(who, p) });
        e.animate(dt, d > view);
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        const from = { x: s.x - s.vx * 0.1, z: s.z - s.vz * 0.1 };
        s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt; s.life -= dt;
        s.mesh.position.set(s.x, s.y, s.z);
        s.mesh.rotation.y = Math.atan2(s.vx, s.vz);
        const touching = Math.hypot(s.x - p.x, s.z - p.z) < 0.9 && Math.abs(s.y - p.y - 1.3) < 1.6;
        if (touching && !s.resolved) {
          s.resolved = true;
          const result = hit(from, s.dmg);
          if (result !== 'dodge' && result !== 'miss') { removeShot(i); continue; } // при уклонении летит дальше
        }
        if (s.life <= 0 || s.y < height(s.x, s.z) || WOA.physics.near(s.x, s.z).some(c => c.tree === undefined && s.y < c.top && Math.hypot(s.x - c.x, s.z - c.z) < c.r)) removeShot(i);
      }
    },
    // После гибели героя враги возвращаются, снаряды исчезают
    reset() { for (let i = shots.length - 1; i >= 0; i--) removeShot(i); }
  };
};
