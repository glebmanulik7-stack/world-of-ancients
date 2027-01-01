// Движение героя без Three.js: скорость, поворот, прыжок, падение, препятствия
(function () {
  const RADIUS = 0.5, GRAVITY = 22, JUMP = 8.5;
  const SPEED = { walk: 3, run: 7, sprint: 11 };
  const RACE = { human: 1, elf: 1.1, dwarf: 0.9 };
  const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  function create(x, z) {
    return { x, z, y: WOA.noise.height(x, z), vx: 0, vz: 0, vy: 0, yaw: 0, grounded: true, speed: 0, mode: 'idle' };
  }
  // Сетка препятствий: проверяются только соседние клетки, а не весь мир
  const CELL = 8, NONE = [];
  let grid = new Map(), source = null, indexed = 0;
  const id = (i, j) => (i + 512) * 1024 + (j + 512);
  function near(x, z) {
    const all = WOA.colliders;
    if (source !== all || indexed > all.length) { grid = new Map(); source = all; indexed = 0; }
    for (; indexed < all.length; indexed++) {
      const c = all[indexed], ci = Math.floor(c.x / CELL), cj = Math.floor(c.z / CELL);
      for (let i = ci - 1; i <= ci + 1; i++)
        for (let j = cj - 1; j <= cj + 1; j++) {
          const key = id(i, j);
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(c);
        }
    }
    return grid.get(id(Math.floor(x / CELL), Math.floor(z / CELL))) || NONE;
  }
  function collide(p) {
    for (const c of near(p.x, p.z)) {
      if (c.tree !== undefined && c.tree >= (WOA.treeCount || 0)) continue;
      if (p.y > c.top) continue;
      const dx = p.x - c.x, dz = p.z - c.z, min = c.r + RADIUS;
      const d = Math.hypot(dx, dz);
      if (d >= min) continue;
      p.x = c.x + (d ? dx / d : 1) * min;
      p.z = c.z + (d ? dz / d : 0) * min;
    }
  }
  // input: x вправо, y вперёд (-1..1), sprint, jump
  function step(p, input, camYaw, dt, race) {
    const mag = Math.min(1, Math.hypot(input.x, input.y));
    const gait = input.sprint ? 'sprint' : mag < 0.6 ? 'walk' : 'run';
    let tx = 0, tz = 0;
    if (input.dash) { // перекат или отскок: скорость задаёт боевая система
      p.vx = tx = input.dash.x;
      p.vz = tz = input.dash.z;
    } else if (mag > 0.08) {
      const len = Math.hypot(input.x, input.y);
      const ix = input.x / len, iy = input.y / len;
      tx = Math.cos(camYaw) * ix - Math.sin(camYaw) * iy;
      tz = -Math.sin(camYaw) * ix - Math.cos(camYaw) * iy;
      p.yaw = turnTo(p.yaw, Math.atan2(tx, tz), 1 - Math.exp(-12 * dt));
      const wade = p.y < -2.2 ? 0.55 : 1;
      const v = SPEED[gait] * (RACE[race] || 1) * wade * (input.speed || 1);
      tx *= v; tz *= v;
    }
    const k = 1 - Math.exp(-(p.grounded ? 10 : 2) * dt); // разгон и торможение
    p.vx += (tx - p.vx) * k;
    p.vz += (tz - p.vz) * k;

    const ox = p.x, oz = p.z;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    collide(p);
    if (p.x > 400) { // стены подземелья
      p.x = Math.min(612, Math.max(588, p.x));
      p.z = Math.min(18, Math.max(-38, p.z));
    } else {
      const edge = Math.hypot(p.x, p.z);
      if (edge > 130) { p.x *= 130 / edge; p.z *= 130 / edge; }
    }
    if (WOA.noise.height(p.x, p.z) < -3.2) { p.x = ox; p.z = oz; } // слишком глубоко

    if (input.jump && p.grounded) { p.vy = JUMP; p.grounded = false; }
    const ground = WOA.noise.height(p.x, p.z);
    if (p.grounded && p.y - ground < 0.4) p.y = ground; // держимся за склон
    else {
      p.grounded = false;
      p.vy -= GRAVITY * dt;
      p.y += p.vy * dt;
      if (p.y <= ground) { p.y = ground; p.vy = 0; p.grounded = true; }
    }
    p.speed = Math.hypot(p.x - ox, p.z - oz) / (dt || 1);
    p.mode = input.dash ? 'dodge' : !p.grounded ? (p.vy > 0 ? 'jump' : 'fall') : p.speed < 0.3 ? 'idle' : gait;
    return p;
  }
  // Направление ввода в мировых координатах с учётом камеры
  const direction = (input, camYaw) => ({
    x: Math.cos(camYaw) * input.x - Math.sin(camYaw) * input.y,
    z: -Math.sin(camYaw) * input.x - Math.cos(camYaw) * input.y
  });
  WOA.physics = { create, step, direction, collide, near };
})();
