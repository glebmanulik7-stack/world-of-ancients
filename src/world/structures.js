// Деревня людей, заброшенный замок и круг древних камней
WOA.createStructures = function (scene) {
  const { height, hash } = WOA.noise;
  const mat = color => new THREE.MeshLambertMaterial({ color });
  const wall = mat(0xc9b48c), roof = mat(0x8a3f2d), wood = mat(0x4d3524),
        stone = mat(0x77746e), dark = mat(0x55524e);
  const still = [];
  function add(geo, material, x, y, z, ry = 0) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, height(x, z) + y, z);
    m.rotation.y = ry;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    still.push(m);
    return m;
  }
  const solid = (x, z, r, h) => WOA.colliders.push({ x, z, r, top: height(x, z) + h });
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // Деревня: дома по кругу, дверями к колодцу
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, x = Math.sin(a) * 16, z = Math.cos(a) * 16;
    add(box(6, 4, 5), wall, x, 2, z, a);
    solid(x, z, 3.2, 7);
    add(new THREE.ConeGeometry(4.8, 3, 4).rotateY(Math.PI / 4), roof, x, 5.5, z, a);
    add(box(1.2, 2.2, 0.2), wood, x - Math.sin(a) * 2.55, 1.1, z - Math.cos(a) * 2.55, a);
  }
  add(new THREE.CylinderGeometry(1.6, 1.6, 1.2, 10), stone, 0, 0.6, 0);
  solid(0, 0, 1.6, 1.2);

  // Замок: четыре башни и разрушенные стены
  const cx = 72, cz = -62;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => {
    const h = 10 + hash(i, 40) * 8;
    add(new THREE.CylinderGeometry(3, 3.4, h, 9), stone, cx + sx * 13, h / 2, cz + sz * 13);
    solid(cx + sx * 13, cz + sz * 13, 3.3, h);
  });
  for (let i = -4; i <= 4; i++) {
    for (const [x, z] of [[i * 2.6, -13], [-13, i * 2.6], [13, i * 2.6], [i * 2.6, 13]]) {
      if (z === 13 && Math.abs(i) < 2) continue; // проём ворот
      const h = 2 + hash(x, z) * 5;
      add(box(2.7, h, 2.7), dark, cx + x, h / 2, cz + z);
      solid(cx + x, cz + z, 1.45, h);
    }
  }

  // Древние камни и парящий кристалл
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    add(box(1.4, 4.5, 0.8), stone, 55 + Math.sin(a) * 8, 2, 58 + Math.cos(a) * 8, a);
    solid(55 + Math.sin(a) * 8, 58 + Math.cos(a) * 8, 0.75, 4.5);
  }
  const crystal = add(new THREE.OctahedronGeometry(1.1), new THREE.MeshBasicMaterial({ color: 0x6ff3e0 }), 55, 3.5, 58);
  const glow = new THREE.PointLight(0x6ff3e0, 60, 30);
  glow.position.copy(crystal.position);
  scene.add(glow);
  const baseY = crystal.position.y;
  WOA.mergeStatic(scene, still.filter(m => m !== crystal)); // кристалл движется
  return { update(t) { crystal.rotation.y = t; crystal.position.y = baseY + Math.sin(t * 2) * 0.35; } };
};
