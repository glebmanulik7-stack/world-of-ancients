// Миникарта в углу и большая карта мира
WOA.createMap = function (engine, api) {
  const $ = id => document.getElementById(id);
  const { height, noise, step } = WOA.noise;
  const M = WOA.maplogic;
  const mini = $('minimap'), big = $('mapView');
  const HALF = WOA.config.worldSize / 2, RANGE = 45;
  let wait = 0, ground = null;

  // Картинка местности строится один раз
  function land() {
    if (ground) return ground;
    const N = 200, canvas = document.createElement('canvas');
    canvas.width = canvas.height = N;
    const g = canvas.getContext('2d'), img = g.createImageData(N, N);
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = (i / N - 0.5) * HALF * 2, z = (j / N - 0.5) * HALF * 2, h = height(x, z);
        let c = mix([79, 122, 58], [138, 138, 71], noise(x / 17, z / 17));
        if (h < -1.2) c = [168, 147, 106];
        c = mix(mix(c, [111, 107, 102], step(7, 14, h)), [232, 238, 242], step(27, 34, h));
        if (h < -2) c = [47, 111, 143];
        img.data.set([c[0], c[1], c[2], 255], (j * N + i) * 4);
      }
    g.putImageData(img, 0, 0);
    return (ground = canvas);
  }
  function dot(g, x, y, r, color, square) {
    g.fillStyle = color;
    g.strokeStyle = '#000';
    g.lineWidth = 1.5;
    g.beginPath();
    if (square) g.rect(x - r, y - r, r * 2, r * 2); else g.arc(x, y, r, 0, 7);
    g.fill();
    g.stroke();
  }
  function arrow(g, x, y, ax, ay, size) {
    const len = Math.hypot(ax, ay) || 1, ux = ax / len, uy = ay / len;
    g.fillStyle = '#fff';
    g.strokeStyle = '#000';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x + ux * size, y + uy * size);
    g.lineTo(x - ux * size * 0.7 - uy * size * 0.7, y - uy * size * 0.7 + ux * size * 0.7);
    g.lineTo(x - ux * size * 0.7 + uy * size * 0.7, y - uy * size * 0.7 - ux * size * 0.7);
    g.closePath();
    g.fill();
    g.stroke();
  }
  // place(x, z) переводит точку мира в точку холста
  function markers(g, c, place, k) {
    for (const [id, x, z] of c.chests) if (!c.opened.includes(id)) dot(g, ...place(x, z), 4 * k, '#d9ad56', true);
    for (const n of c.npcs) {
      const mark = api.mark(n.id);
      dot(g, ...place(n.x, n.z), 4.5 * k, mark === 'ready' ? '#6ff3e0' : mark ? '#ffd35a' : '#f1ead8');
    }
  }
  function drawMini() {
    const g = mini.getContext('2d'), c = api.context(), p = c.player, yaw = api.yaw();
    const R = mini.width / 2, k = R / RANGE;
    const inside = WOA.zones.inDungeon(p.x);
    const place = (x, z) => { const [u, v] = M.project(x - p.x, z - p.z, yaw); return [R + u * k, R + v * k]; };
    g.save();
    g.clearRect(0, 0, R * 2, R * 2);
    g.beginPath();
    g.arc(R, R, R - 2, 0, 7);
    g.clip();
    g.fillStyle = '#0d1116';
    g.fillRect(0, 0, R * 2, R * 2);
    g.setTransform(k * Math.cos(yaw), k * Math.sin(yaw), -k * Math.sin(yaw), k * Math.cos(yaw), R, R);
    g.translate(-p.x, -p.z);
    if (inside) {
      const D = WOA.zones.DUNGEON;
      g.fillStyle = '#4a4440';
      g.fillRect(D.minX, D.minZ, D.maxX - D.minX, D.maxZ - D.minZ);
    } else g.drawImage(land(), -HALF, -HALF, HALF * 2, HALF * 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
    markers(g, c, place, 1.3);
    for (const e of c.enemies) if (e.hp > 0 && Math.hypot(e.x - p.x, e.z - p.z) < RANGE) dot(g, ...place(e.x, e.z), 5, '#e0483e');
    g.restore();
    // Цель за краем прижимается к краю круга
    for (const t of M.goals(api.quests(), c)) {
      let [x, y] = place(t.x, t.z);
      const d = Math.hypot(x - R, y - R), max = R - 12;
      if (d > max) { x = R + (x - R) * max / d; y = R + (y - R) * max / d; }
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); dot(g, 0, 0, 6, '#ff8c1a', true); g.restore();
    }
    const [ax, ay] = M.project(Math.sin(p.yaw), Math.cos(p.yaw), yaw);
    arrow(g, R, R, ax, ay, 10);
  }
  // Большая карта: север сверху
  function drawBig() {
    const g = big.getContext('2d'), c = api.context(), p = c.player, S = big.width;
    const inside = WOA.zones.inDungeon(p.x), D = WOA.zones.DUNGEON;
    const view = inside ? { x: D.x, z: (D.minZ + D.maxZ) / 2, half: 34 } : { x: 0, z: 0, half: 140 };
    const k = S / (view.half * 2);
    const place = (x, z) => [S / 2 + (x - view.x) * k, S / 2 + (z - view.z) * k];
    g.fillStyle = '#0d1116';
    g.fillRect(0, 0, S, S);
    if (inside) {
      g.fillStyle = '#4a4440';
      g.fillRect(...place(D.minX, D.minZ), (D.maxX - D.minX) * k, (D.maxZ - D.minZ) * k);
    } else g.drawImage(land(), ...place(-HALF, -HALF), HALF * 2 * k, HALF * 2 * k);
    markers(g, c, place, 1.6);
    g.font = 'bold 18px system-ui,sans-serif';
    g.textAlign = 'center';
    g.lineJoin = 'round';
    const label = (text, x, y) => {
      g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeText(text, x, y);
      g.fillStyle = '#eee7d6'; g.fillText(text, x, y);
    };
    if (!inside) for (const a of Object.values(WOA.config.places)) {
      const [x, y] = place(a.x, a.z);
      label(a.label, Math.min(S - 110, Math.max(110, x)), y - 14);
    }
    for (const t of M.goals(api.quests(), c)) {
      const [x, y] = place(t.x, t.z);
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); dot(g, 0, 0, 8, '#ff8c1a', true); g.restore();
      label(t.label, Math.min(S - 90, Math.max(90, x)), y + 40);
    }
    const [x, y] = place(p.x, p.z);
    arrow(g, x, y, Math.sin(p.yaw), Math.cos(p.yaw), 14);
    $('mapTitle').textContent = 'Карта · ' + WOA.zones.name(p.x, p.z);
  }
  function show(on) {
    $('map').hidden = !on;
    engine.paused = on;
    if (on) drawBig();
  }
  mini.onclick = () => show(true);
  $('mapClose').onclick = () => show(false);
  return {
    open: () => show(true),
    update(dt) { // десяти кадров в секунду миникарте достаточно
      wait -= dt;
      if (wait <= 0) { wait = 0.1; drawMini(); }
    }
  };
};
