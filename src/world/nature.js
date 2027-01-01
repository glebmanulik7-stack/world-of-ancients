// Лес: два InstancedMesh (стволы и кроны) вместо тысяч отдельных объектов
WOA.createForest = function (scene) {
  const { height, hash } = WOA.noise;
  const max = Math.max(...Object.values(WOA.config.quality).map(q => q.trees));
  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.25, 0.4, 2, 5).translate(0, 1, 0),
    new THREE.MeshLambertMaterial({ color: 0x5b4330 }), max);
  const crowns = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.8, 5, 7).translate(0, 4, 0),
    new THREE.MeshLambertMaterial({ color: 0xffffff }), max);
  const o = new THREE.Object3D(), c = new THREE.Color();
  const keepClear = Object.values(WOA.config.places).filter(p => p.label !== 'Лес');
  let count = 0;
  for (let i = 0; count < max && i < max * 20; i++) {
    // половина попыток сгущается в районе леса
    const dense = i % 2 === 0;
    const x = dense ? -70 + (hash(i, 1) - 0.5) * 90 : (hash(i, 2) - 0.5) * 250;
    const z = dense ? 35 + (hash(i, 3) - 0.5) * 100 : (hash(i, 4) - 0.5) * 250;
    const h = height(x, z);
    if (h < -1 || h > 11) continue;
    if (keepClear.some(p => Math.hypot(x - p.x, z - p.z) < 27)) continue;
    o.position.set(x, h - 0.2, z);
    o.scale.setScalar(0.7 + hash(i, 5) * 0.8);
    o.rotation.y = hash(i, 6) * 6.28;
    o.updateMatrix();
    trunks.setMatrixAt(count, o.matrix);
    crowns.setMatrixAt(count, o.matrix);
    crowns.setColorAt(count, c.setHSL(0.27 + hash(i, 7) * 0.09, 0.42, 0.2 + hash(i, 8) * 0.1));
    WOA.colliders.push({ x, z, r: 0.4 * o.scale.x, top: h + 7 * o.scale.x, tree: count });
    count++;
  }
  trunks.castShadow = crowns.castShadow = true;
  scene.add(trunks, crowns);
  return { setCount(n) { WOA.treeCount = n; trunks.count = crowns.count = Math.min(n, count); } };
};
