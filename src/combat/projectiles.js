// Стрелы и заклинания героя
WOA.createHeroShots = function (scene) {
  const { height } = WOA.noise;
  const list = [];
  function remove(i) {
    const s = list[i];
    scene.remove(s.mesh);
    s.mesh.geometry.dispose();
    s.mesh.material.dispose();
    list.splice(i, 1);
  }
  return {
    fire(shot, y) {
      shot.mesh = new THREE.Mesh(shot.magic ? new THREE.SphereGeometry(shot.big ? 0.45 : 0.25, 8, 6) : new THREE.BoxGeometry(0.08, 0.08, shot.big ? 1.3 : 0.9),
        new THREE.MeshBasicMaterial({ color: shot.magic ? 0x6ff3e0 : 0xf0e0b0 }));
      shot.y = y;
      scene.add(shot.mesh);
      list.push(shot);
    },
    // Возвращает попадания
    update(f, targets, dt) {
      const hits = WOA.combat.moveShots(f, list, targets, dt);
      for (let i = list.length - 1; i >= 0; i--) {
        const s = list[i];
        // Высота подстраивается под склон
        s.y += (Math.max(height(s.x, s.z) + 1.4, s.y - dt * 4) - s.y) * Math.min(1, dt * 8);
        s.mesh.position.set(s.x, s.y, s.z);
        s.mesh.rotation.y = s.yaw;
        const wall = WOA.physics.near(s.x, s.z).some(c => c.tree === undefined && !c.foe && s.y < c.top && Math.hypot(s.x - c.x, s.z - c.z) < c.r);
        if (s.done || wall) remove(i);
      }
      return hits;
    }
  };
};
