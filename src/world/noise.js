// Детерминированный шум и высота земли. Чистые функции, без Three.js.
(function () {
  const C = WOA.config;
  function hash(x, z) {
    const s = Math.sin(x * 127.1 + z * 311.7 + C.seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }
  const smooth = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  function noise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    const u = smooth(x - xi), v = smooth(z - zi);
    return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u),
                lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
  }
  const step = (a, b, x) => smooth(Math.min(1, Math.max(0, (x - a) / (b - a))));
  // Ровные площадки под деревню, замок и камни
  const flats = [[0, 0, 26, 1], [72, -62, 22, 5], [55, 58, 12, 2], [-55, -80, 18, 2], [30, -102, 17, 6], [-100, -12, 9, 3]];
  function height(x, z) {
    if (x > 400) return 0; // подземелье
    let h = (noise(x / 38, z / 38) - 0.4) * 10 + (noise(x / 11, z / 11) - 0.5) * 2;
    h += step(105, 155, Math.hypot(x, z)) * (18 + noise(x / 20, z / 20) * 30); // горы по краю
    for (const [fx, fz, r, fh] of flats)
      h = lerp(fh, h, step(r, r + 16, Math.hypot(x - fx, z - fz)));
    return h;
  }
  WOA.noise = { hash, noise, height, step };
})();
