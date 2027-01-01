// Процедурная анимация с плавными переходами между состояниями
WOA.createAnimator = function () {
  let phase = 0;
  return function (hero, p, dt, time) {
    hero.scale.setScalar(hero.userData.scale);
    const n = hero.userData.nodes, air = !p.grounded;
    const amp = p.mode === 'sprint' ? 1.0 : p.mode === 'run' ? 0.75 : p.mode === 'walk' ? 0.45 : 0;
    phase += Math.min(p.speed, 12) * dt * 1.25;
    const s = Math.sin(phase) * amp, k = 1 - Math.exp(-14 * dt);
    const set = (node, x, z) => {
      if (!node) return;
      node.rotation.x += (x - node.rotation.x) * k;
      node.rotation.z += ((z || 0) - node.rotation.z) * k;
    };
    const idle = p.mode === 'idle' ? Math.sin(time * 2) * 0.03 : 0;
    set(n.legL, air ? -0.7 : s);
    set(n.legR, air ? 0.35 : -s);
    set(n.armL, air ? (p.mode === 'jump' ? -1.1 : -0.3) : -s * 0.85, air ? 0.45 : 0.05 + idle);
    set(n.armR, air ? (p.mode === 'jump' ? -1.1 : -0.3) : s * 0.85, air ? -0.45 : -0.05 - idle);
    set(n.cape, Math.min(p.speed * 0.07, 0.75) + (p.mode === 'fall' ? 0.5 : 0) + idle * 0.5);
    const bob = p.grounded ? Math.abs(Math.cos(phase)) * amp * 0.1 : 0;
    hero.position.set(p.x, p.y - hero.userData.floor * hero.scale.y + bob, p.z);
    hero.rotation.y = p.yaw;
  };
};
