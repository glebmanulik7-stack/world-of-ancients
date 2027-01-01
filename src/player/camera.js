// Камера от третьего лица: вращение пальцем или мышью, приближение, не проходит сквозь стены
WOA.createCamera = function (canvas, camera) {
  const { height } = WOA.noise;
  const focus = new THREE.Vector3(), goal = new THREE.Vector3(), points = new Map();
  let yaw = 0.6, pitch = 0.3, dist = 11, shown = 11, pinch = 0;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const zoom = k => { dist = clamp(dist * k, 5, 24); };

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pinch = 0;
  });
  canvas.addEventListener('pointermove', e => {
    const p = points.get(e.pointerId);
    if (!p) return;
    if (points.size === 1) {
      const [dx, dy] = WOA.screen.local(e.clientX - p.x, e.clientY - p.y);
      yaw -= dx * 0.006;
      pitch = clamp(pitch + dy * 0.004, -0.1, 1.2);
    }
    p.x = e.clientX; p.y = e.clientY;
    if (points.size === 2) {
      const [a, b] = [...points.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch && d) zoom(pinch / d);
      pinch = d;
    }
  });
  const release = e => { points.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });

  // Насколько далеко можно отъехать, не попав внутрь препятствия
  function free(dx, dy, dz) {
    for (let d = 1; d <= dist; d += 0.5) {
      const x = focus.x + dx * d, y = focus.y + dy * d, z = focus.z + dz * d;
      for (const c of WOA.physics.near(x, z))
        if (c.tree === undefined && y < c.top && Math.hypot(x - c.x, z - c.z) < c.r + 0.2) return Math.max(2, d - 0.6);
    }
    return dist;
  }
  return {
    get yaw() { return yaw; },
    set yaw(v) { yaw = v; },
    follow(p, dt, instant) {
      goal.set(p.x, p.y + 2, p.z);
      if (instant) focus.copy(goal); else focus.lerp(goal, 1 - Math.exp(-12 * dt));
      const dx = Math.sin(yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = Math.cos(yaw) * Math.cos(pitch);
      const limit = free(dx, dy, dz);
      shown = instant || limit < shown ? limit : shown + (limit - shown) * (1 - Math.exp(-4 * dt));
      const x = focus.x + dx * shown, z = focus.z + dz * shown;
      camera.position.set(x, Math.max(focus.y + dy * shown, height(x, z) + 0.6), z);
      camera.lookAt(focus);
      return focus;
    }
  };
};
