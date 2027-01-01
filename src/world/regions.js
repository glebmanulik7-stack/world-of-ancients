// Поселение эльфов, город гномов, пещера и подземелье. Дальние зоны скрываются
WOA.createRegions = function (scene) {
  const { height } = WOA.noise;
  const mats = {};
  const mat = (c, glow) => mats[c + !!glow] || (mats[c + !!glow] = glow ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c }));
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
  const zones = [];
  function zone(x, z) {
    const group = new THREE.Group();
    scene.add(group);
    zones.push({ group, x, z, meshes: [] });
    group.userData.meshes = zones[zones.length - 1].meshes;
    return group;
  }
  function add(g, geo, m, x, y, z, ry = 0) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, height(x, z) + y, z);
    o.rotation.y = ry;
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    g.userData.meshes.push(o);
    return o;
  }
  const solid = (x, z, r, h) => WOA.colliders.push({ x, z, r, top: height(x, z) + h });

  // Эльфы: дома-башни вокруг большого древа, светящиеся фонари
  const elf = zone(-55, -80);
  add(elf, cyl(1.6, 2.4, 14), mat(0x8a7356), -55, 7, -80);
  add(elf, new THREE.SphereGeometry(7, 10, 8), mat(0x4f9a6a), -55, 17, -80);
  solid(-55, -80, 2.4, 14);
  for (let i = 0; i < 5; i++) {
    const a = 0.9 + i / 5 * Math.PI * 2, x = -55 + Math.sin(a) * 14, z = -80 + Math.cos(a) * 14;
    add(elf, cyl(2.2, 2.6, 5), mat(0xd8d2bc), x, 2.5, z);
    add(elf, new THREE.ConeGeometry(3.4, 4.5, 8), mat(0x2f6b57), x, 7.2, z);
    add(elf, box(1.1, 2.2, 0.3), mat(0x4d3524), x - Math.sin(a) * 2.4, 1.1, z - Math.cos(a) * 2.4, a);
    add(elf, new THREE.SphereGeometry(0.3, 8, 6), mat(0x9ffff0, true), x - Math.sin(a) * 3.4, 3, z - Math.cos(a) * 3.4);
    solid(x, z, 2.6, 8);
  }

  // Гномы: каменные дома, ворота в скале и кузница
  const dwarf = zone(30, -100);
  add(dwarf, box(20, 12, 4), mat(0x5f5b57), 30, 6, -114);
  add(dwarf, box(5, 7, 0.5), mat(0x1a1210), 30, 3.5, -111.8);
  for (let x = 21; x <= 39; x += 3) solid(x, -114, 2.2, 12);
  for (const s of [-1, 1]) {
    add(dwarf, box(4, 16, 4), mat(0x6d6863), 30 + s * 11, 8, -112);
    add(dwarf, box(4.8, 1.2, 4.8), mat(0x8a5a2a), 30 + s * 11, 16.5, -112);
    solid(30 + s * 11, -112, 2.8, 16);
    for (const z of [-100, -90]) {
      const x = 30 + s * 13;
      add(dwarf, box(6, 3.5, 6), mat(0x77726c), x, 1.75, z);
      add(dwarf, box(6.6, 0.8, 6.6), mat(0x6a3a26), x, 3.9, z);
      add(dwarf, box(0.3, 2.2, 1.6), mat(0x3a2618), x - s * 3.05, 1.1, z);
      add(dwarf, box(1, 2, 1), mat(0x4a4642), x + s * 1.5, 5, z - 1.5);
      solid(x, z, 3.6, 5);
    }
  }
  add(dwarf, box(2.4, 1.4, 1.6), mat(0x35312e), 24, 0.7, -103);
  add(dwarf, box(1.6, 0.25, 1), mat(0xff7a1a, true), 24, 1.5, -103);
  solid(24, -103, 1.3, 1.6);
  const fire = new THREE.PointLight(0xff7a1a, 30, 18);
  fire.position.set(24, height(24, -103) + 2.5, -103);
  dwarf.add(fire);

  // Вход в пещеру
  const cave = zone(-100, -12);
  for (const [dx, dz, r] of [[-3, -3.5, 3], [-3, 3.5, 3.2], [-4, 0, 4.2], [-6, -6, 3], [-6, 6, 3]]) {
    add(cave, new THREE.DodecahedronGeometry(r), mat(0x56534f), -100 + dx, r * 0.6, -12 + dz);
    solid(-100 + dx, -12 + dz, r * 0.75, r * 2);
  }
  add(cave, box(0.4, 3.6, 2.8), mat(0x050505, true), -100.1, 1.8, -12);

  // Подземелье: отдельная зона вдали от мира
  const D = WOA.zones.DUNGEON, deep = zone(D.x, -10);
  add(deep, new THREE.PlaneGeometry(28, 60).rotateX(-Math.PI / 2), mat(0x3b3733), D.x, 0, -10);
  const wall = (x, z, w, d) => {
    add(deep, box(w, 7, d), mat(0x4a4540), x, 3.5, z);
    for (let a = -w / 2; a <= w / 2; a += 2) for (let b = -d / 2; b <= d / 2; b += 2) solid(x + a, z + b, 1.1, 7);
  };
  wall(587, -10, 1.6, 58);
  wall(613, -10, 1.6, 58);
  wall(600, -39, 24, 1.6);
  wall(600, 19, 24, 1.6);
  wall(592, -2, 8, 1.6);
  wall(608, -22, 8, 1.6);
  for (const [x, z] of [[590, 8], [610, -10], [590, -30]]) {
    add(deep, new THREE.SphereGeometry(0.25, 8, 6), mat(0xffa030, true), x, 3, z);
    const torch = new THREE.PointLight(0xffa030, 60, 28);
    torch.position.set(x, 3.2, z);
    deep.add(torch);
  }
  add(deep, box(0.3, 3.4, 2.4), mat(0x9fc8ff, true), 588.1, 1.7, 14);

  for (const z of zones) WOA.mergeStatic(z.group, z.meshes);

  return {
    update(p, range) {
      const inside = WOA.zones.inDungeon(p.x);
      for (const z of zones) z.group.visible = WOA.zones.inDungeon(z.x) === inside && (inside || Math.hypot(p.x - z.x, p.z - z.z) < range);
    }
  };
};
