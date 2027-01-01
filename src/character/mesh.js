// Геометрия без Three.js: всё строится из параметрических поверхностей
(function () {
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));

  WOA.Builder = function () {
    const parts = {};
    let group = 'body';
    function surf(color, nu, nv, f) {
      const key = group + '|' + color;
      const p = parts[key] || (parts[key] = { pos: [], idx: [] });
      const base = p.pos.length / 3;
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) p.pos.push(...f(i / nu, j / nv));
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const a = base + j * (nu + 1) + i, b = a + nu + 1;
          p.idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const ball = (color, c, r, n = 10) => surf(color, n + 2, n, (u, v) => {
      const az = u * Math.PI * 2, t = v * Math.PI;
      return [c[0] + r[0] * Math.sin(t) * Math.sin(az), c[1] + r[1] * Math.cos(t), c[2] + r[2] * Math.sin(t) * Math.cos(az)];
    });
    // Гладкая линия через точки (Catmull-Rom)
    function curve(pts, t) {
      const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), x = t * n - i;
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)];
      return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * x +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * x * x + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * x * x * x));
    }
    // Труба переменной толщины; squash сплющивает сечение по Z
    function tube(color, pts, radius, sides = 6, seg = 14, squash = 1) {
      surf(color, sides, seg, (u, v) => {
        const c = curve(pts, v), d = norm(sub(curve(pts, Math.min(1, v + 0.01)), curve(pts, Math.max(0, v - 0.01))));
        const ref = Math.abs(d[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1];
        const x = norm(cross(d, ref)), y = cross(x, d);
        const r = typeof radius === 'function' ? radius(v) : radius;
        const o = add(mul(x, Math.cos(u * 6.2832) * r), mul(y, Math.sin(u * 6.2832) * r));
        return [c[0] + o[0], c[1] + o[1], c[2] + o[2] * squash];
      });
    }
    return { parts, surf, ball, tube, curve, setGroup(g) { group = g; } };
  };
})();
