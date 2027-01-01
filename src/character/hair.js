// Причёски и бороды
WOA.buildHair = function (b, style, female, head) {
  const { surf, ball, tube, curve } = b;
  const rad = d => d * Math.PI / 180;
  const rnd = i => { const s = Math.sin(i * 91.7) * 4375.85; return s - Math.floor(s); };
  // Точка на черепе: az 0 = лицо, t = угол от макушки, k = отступ
  const scalp = (az, t, k) => head(rad(az), rad(t), k);
  // До какого угла волосы спускаются: лоб спереди, виски, затылок
  function hairline(az) {
    const a = Math.abs(((az + 180) % 360 + 360) % 360 - 180);
    const front = 42 + a * .25, side = 58 + 38 * style.sides, back = 72 + 55 * Math.max(style.sides, .35);
    if (a < 35) return front;
    if (a < 85) return front + (side - front) * (a - 35) / 50;
    if (a < 180) return side + (back - side) * (a - 85) / 95;
    return back;
  }
  surf('hair', 40, 10, (u, v) => scalp(u * 360, v * hairline(u * 360), style.cap));
  if (style.sides < .5) // выбритые виски: тонкий слой щетины
    surf('stubble', 36, 8, (u, v) => scalp(65 + u * 230, 35 + v * 82, 1.012));

  function braid(pts, r, n) {
    tube('hair', pts, v => r * .7 * (1 - .35 * v), 6, 16); // сердцевина, чтобы коса не распадалась
    n = Math.round(n * 1.5);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), c = curve(pts, t), k = r * (1 - .35 * t), side = i % 2 ? 1 : -1;
      ball('hair', [c[0] + side * k * .38, c[1], c[2]], [k * .85, k * 1.05, k * .85], 6);
    }
    const end = pts[pts.length - 1];
    ball('gold', [end[0], end[1] - r * .5, end[2]], [r * .62, r * .45, r * .62], 6);
    tube('hair', [[end[0], end[1] - r * .7, end[2]], [end[0], end[1] - r * 3, end[2]]], v => r * .6 * (1 - v) + .01, 6, 4);
  }

  if (style.len) { // распущенные пряди вокруг затылка
    const short = style.len < .5, n = 26;
    for (let i = 0; i <= n; i++) {
      const az = 68 + i * 224 / n, len = style.asym && az < 180 ? .5 : style.len;
      if (short) continue;
      const root = scalp(az, 20, style.cap), mid = scalp(az, 68, style.cap + .06), ear = scalp(az, 96, style.cap + .08);
      const backness = Math.max(0, -Math.cos(rad(az)));
      const spread = 1.02 + (style.blunt ? .04 : .12);
      const pts = [root, mid, ear];
      for (let k = 1; k <= 5; k++) {
        const f = k / 5, y = ear[1] - (len - .3) * f;
        const w = Math.sin(f * 9 + i * 1.3) * style.wave * f * 1.4;
        const low = Math.min(1, Math.max(0, (-.8 - y) / .6)); // ниже подбородка волосы ложатся за плечи
        const z = ear[2] * spread - low * backness * .35 - low * .25 + w * .6;
        pts.push([ear[0] * (spread + low * .12) + w, y, z]);
      }
      tube('hair', pts, v => (.17 - (style.blunt ? .03 : .15) * v * v) * (v < .05 ? .6 : 1), 6, 22);
    }
  }

  if (style.fringe) {
    const part = style.fringe === 'part';
    for (const side of [-1, 1]) {
      const n = part || side > 0 ? 5 : 2;
      for (let i = 0; i < n; i++) {
        const start = part ? side * (3 + i * 4) : -28 + side * (3 + i * 4);
        const drop = i * 4;
        tube('hair', [scalp(start, 18 + drop, style.cap),
          scalp(start + side * 22, 38 + drop * .6, style.cap + .05),
          scalp(side * (48 + i * 5), 55 + drop, style.cap + .06),
          scalp(side * (66 + i * 5), 74 + drop, style.cap + .05)],
          v => .1 * (1 - v * .7), 5, 12);
      }
    }
  }

  if (style.sweep) // андеркат: зачёс назад
    for (let i = -4; i <= 4; i++)
      tube('hair', [scalp(i * 8, 46, 1.05), scalp(i * 10, 14, 1.2), scalp(180 - i * 9, 35, 1.08)], v => .13 * (1 - v * .6), 6, 12);

  if (style.curls) {
    const n = Math.round(110 * style.curls);
    for (let i = 0; i < n; i++) {
      const az = rnd(i) * 360, t = 6 + rnd(i + 500) * (hairline(az) - 10);
      ball('hair', scalp(az, t, style.cap + .05), [.13, .12, .13], 5);
    }
    if (style.len) for (let i = 0; i < 70 * style.curls; i++) {
      const p = scalp(75 + rnd(i + 9) * 210, 95, style.cap + .12);
      ball('hair', [p[0] * (1 + rnd(i) * .2), p[1] - rnd(i + 3) * (style.len - .5), p[2] - .1], [.14, .15, .14], 5);
    }
  }

  if (style.bun) {
    const c = style.bun === 'top' ? scalp(180, 22, 1.34) : scalp(180, 92, 1.34);
    ball('hair', c, [.36, .32, .36], 12);
    const ring = [];
    for (let i = 0; i <= 12; i++) ring.push([c[0] + Math.cos(i / 12 * 6.283) * .35, c[1] + Math.sin(i / 12 * 12.566) * .09, c[2] + Math.sin(i / 12 * 6.283) * .35]);
    tube('hair', ring, .09, 6, 32);
  }

  if (style.tail) {
    const s = scalp(180, 55, 1.05), L = style.tail;
    ball('gold', [s[0], s[1], s[2] - .1], [.2, .16, .2]);
    for (let i = -2; i <= 2; i++)
      tube('hair', [s, [i * .1, s[1] + .12, s[2] - .42], [i * .15, s[1] - L * .4, s[2] - .55], [i * .1, s[1] - L, s[2] - .38]],
        v => .17 * Math.sin(Math.PI * (.12 + v * .84)), 6, 18);
  }

  if (style.locks) // свободные пряди у лица
    for (const x of [-1, 1])
      tube('hair', [scalp(x * 45, 42, 1.08), scalp(x * 68, 80, 1.1), [x * .82, -.65, .42], [x * .72, -1.2, .48]], v => .07 * (1 - v * .7), 5, 14);

  if (style.braids === 'front')
    for (const x of [-1, 1]) {
      tube('hair', [scalp(x * 25, 30, 1.08), scalp(x * 70, 68, 1.1), scalp(x * 88, 100, 1.1)], .12, 6, 10);
      braid([scalp(x * 88, 100, 1.1), [x * .92, -.85, .2], [x * .84, -1.6, .55], [x * .72, -2.4, .66]], .17, 16);
    }
  if (style.braids === 'back')
    for (let i = -2; i <= 2; i++) {
      const pts = [scalp(i * 16, 44, 1.09), scalp(i * 22, 8, 1.11), scalp(180 - i * 22, 55, 1.11), scalp(180 - i * 18, 105, 1.12)];
      for (let k = 0; k < 22; k++) ball('hair', curve(pts, k / 21), [.095, .085, .095], 5);
    }
  if (style.braids === 'crown')
    for (let i = 0; i < 56; i++) {
      const az = i / 56 * 360, t = 52 + 14 * (1 - Math.cos(rad(az))) / 2 + (i % 2 ? 2.5 : -2.5);
      ball('hair', scalp(az, t, style.cap + .06), [.12, .1, .12], 5);
    }

  if (style.mohawk)
    for (let i = 0; i < 13; i++) {
      const t = -52 + i * 13, az = t < 0 ? 0 : 180;
      const a = scalp(az, Math.abs(t), 1), tip = scalp(az, Math.abs(t), 1.6 - Math.abs(i - 4) * .025);
      tube('hair', [a, tip], v => .17 * (1 - v) + .02, 6, 3);
    }

  if (style.tiara) {
    const pts = [-62, -35, -14, 0, 14, 35, 62].map(a => scalp(a, a === 0 ? 55 : 49, style.cap + .1));
    tube('gold', pts, .025, 5, 24);
    ball('gem', scalp(0, 55, style.cap + .13), [.07, .09, .04]);
  }

  if (female) return;
  const beard = style.beard;
  if (!beard) return;
  if (beard === 'stubble' || beard === 'full' || beard === 'braids' || beard === 'long')
    surf('stubble', 24, 8, (u, v) => head(rad(-82 + u * 164), rad(112 + v * 58 - 14 * Math.pow(Math.abs(u * 2 - 1), 2)), 1.006));
  if (beard === 'stubble') return;
  for (const x of [-1, 1]) // усы
    tube('hair', [[x * .03, -.42, .93], [x * .32, -.5, .88], [x * .52, -.72, .76], [x * (beard === 'mustache' ? .78 : .6), beard === 'mustache' ? -1.45 : -1, .7]],
      v => (beard === 'mustache' ? .15 : .12) * (1 - v * .75), 7, 14);
  if (beard === 'mustache') return;
  const long = beard === 'long' ? 2.9 : beard === 'braids' ? 1.5 : 1.8;
  for (let i = 0; i <= 14; i++) { // борода от щёк и подбородка
    const a = -84 + i * 12, f = 1 - Math.abs(a) / 95;
    const p = head(rad(a), rad(a * a < 900 ? 138 : 120), 1.02);
    tube('hair', [p, [p[0] * 1.08, p[1] - .4, p[2] + .18], [p[0] * .72, -1.1 - long * f * .55, .88], [p[0] * .35, -1.1 - long * f, .72]],
      v => .24 * (1 - v * v * .9), 7, 14);
  }
  if (beard !== 'full')
    for (const x of [-1, 1])
      braid([[x * .32, -1.15, .95], [x * .42, -2, 1.02], [x * .36, -1.4 - long, .96]], .19, 12);
};
