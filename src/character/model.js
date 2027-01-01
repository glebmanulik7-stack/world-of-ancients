// Сборка персонажа: голова, лицо, тело, броня. Лицо смотрит в +Z, центр головы в (0,0,0).
const dwarf_ = key => key === 'dwarf';
WOA.buildCharacter = function (raceKey, gender, styleIndex, look = {}) {
  const race = WOA.characters[raceKey], female = gender === 'female';
  const face = (race.faces && race.faces[look.face]) || { w: 1, jaw: 0, nose: 1, brow: 1, frown: 0, eye: 1, mouth: 0 };
  const base = race[gender][styleIndex] || race[gender][0];
  const beardIndex = look.beard === undefined ? (dwarf_(raceKey) ? 4 : 0) : look.beard;
  const style = Object.assign({}, base, { beard: female ? null : WOA.beards[beardIndex][1] });
  const dwarf = raceKey === 'dwarf', elf = raceKey === 'elf';
  const b = WOA.Builder(), { surf, ball, tube } = b;
  const W = (dwarf ? .9 : elf ? .76 : .8) * face.w;
  const jaw = (female ? .4 : dwarf ? .12 : .24) + face.jaw;

  function head(az, t, k = 1) {
    const y = Math.cos(t) * 1.02, low = Math.max(0, -y);
    const x = Math.sin(t) * Math.sin(az) * W * (1 - jaw * low * low);
    let z = Math.sin(t) * Math.cos(az) * .9 * (1 - .1 * low * low);
    return [x * k, y * k, z * k];
  }
  surf('skin', 40, 28, (u, v) => head(u * 6.2832, v * Math.PI));
  const front = (x, y) => { // глубина поверхности лица в точке (x, y)
    const low = Math.max(0, -y / 1.02), sy = y / 1.02;
    const sx = x / (W * (1 - jaw * low * low));
    return Math.sqrt(Math.max(0, 1 - sy * sy - sx * sx)) * .9 * (1 - .1 * low * low);
  };

  for (const s of [-1, 1]) {
    const x = s * .31, z = front(x, .02);
    ball('white', [x, .02, z - .04], [.15, (female ? .085 : .07) * face.eye, .07]);
    ball('iris', [x, .02, z + .025], [.066, .068 * Math.min(1, face.eye), .025]);
    ball('dark', [x, .02, z + .048], [.032, .034, .012]);
    ball('white', [x + .022, .045, z + .06], [.012, .012, .006], 4);
    tube(female ? 'dark' : 'lid', [[x - .15, .04, z - .02], [x, .02 + .09 * face.eye, z + .06], [x + .15, .04 + (elf ? .04 : 0) * s, z - .02]], female ? .019 : .022, 5, 10);
    const lift = elf ? .02 : dwarf ? -.02 : .01;
    tube('brow', [[s * .12, .21 - face.frown, front(.12, .21 - face.frown) + .03], [s * .32, .26, front(.32, .26) + .035], [s * .52, .22 + lift, front(.52, .22) + .02]],
      v => (female ? .027 : dwarf ? .065 : .044) * face.brow * (1 - v * .5), 6, 10);
    if (elf) tube('skin', [[s * W * .93, -.06, -.03], [s * (W + .28), .14, -.14], [s * (W + .6), .52, -.3]], v => .15 * (1 - v) + .008, 8, 10);
    else {
      ball('skin', [s * W * .99, -.04, -.05], [.09, .2, .13]);
      ball('lid', [s * (W * .99 + .06), -.04, -.02], [.04, .11, .07]);
    }
    if (female) ball('gold', [s * W * .98, -.34, .02], [.04, .08, .04], 6);
  }
  const nose = (dwarf ? 1.5 : female ? .8 : 1) * face.nose;
  tube('skin', [[0, .08, front(0, .08) - .03], [0, -.12, front(0, -.12) + .06 * nose], [0, -.27, front(0, -.27) + .12 * nose]], v => .04 + .035 * v * nose, 8, 8);
  ball('skin', [0, -.28, front(0, -.28) + .07], [.09 * nose, .065 * nose, .085 * nose]);
  const mz = front(0, -.52);
  const corner = -.51 - face.mouth;
  tube('lip', [[-.2, corner, front(.2, corner) + .005], [-.07, -.485, mz + .03], [0, -.5, mz + .025], [.07, -.485, mz + .03], [.2, corner, front(.2, corner) + .005]], female ? .033 : .022, 6, 14);
  ball('lip', [0, -.555, mz], [.13, female ? .045 : .028, .045]);

  // Татуировки и шрамы повторяют поверхность лица
  const draw = (color, design, radius) => {
    for (const line of (design ? design.lines : [])) {
      const pts = [];
      for (let i = 0; i < line.length - 1; i++)
        for (let k = i ? 1 : 0; k <= 5; k++) {
          const x = line[i][0] + (line[i + 1][0] - line[i][0]) * k / 5, y = line[i][1] + (line[i + 1][1] - line[i][1]) * k / 5;
          pts.push([x * face.w, y, front(x * face.w, y) + .012]);
        }
      tube(color, pts, v => radius * (.35 + .65 * Math.sin(Math.PI * (.08 + v * .84))), 5, pts.length * 2);
    }
  };
  draw('ink', WOA.tattoos[look.tattoo || 0], .024);
  draw('scar', WOA.scars[look.scar || 0], .022);

  WOA.buildHair(b, style, female, head);

  // Тело: пропорции зависят от расы
  const sw = dwarf ? (female ? 1.55 : 1.95) : female ? 1.15 : elf ? 1.3 : 1.48; // ширина плеч
  const hip = dwarf ? -3.6 : -4.1, floor = dwarf ? -5.3 : elf ? -8 : -7.4;
  tube('skin', [[0, -.55, -.12], [0, -1.55, -.12]], dwarf ? .48 : female ? .27 : .36, 14, 6);
  tube('cloth', [[0, -1.25, -.12], [0, -1.6, -.12], [0, -2.3, -.08], [0, -3.2, -.1], [0, hip, -.1]],
    v => sw * (v < .12 ? .38 + v * 4 : v < .3 ? .86 : female ? .72 - .2 * Math.sin((v - .3) * 4.4) : .86 - (v - .3) * .38), 24, 20, .55);
  tube('trim', [[-sw * .3, -1.3, .1], [0, -1.9, sw * .48], [sw * .3, -1.3, .1]], .055, 6, 16);
  tube('leather', [[0, hip + .5, -.1], [0, hip + .2, -.1]], sw * (female ? .62 : .68), 24, 2, .6);
  ball('gold', [0, hip + .35, sw * .4], [.2, .17, .07]);
  const pivots = {};
  for (const s of [-1, 1]) {
    const x = s * sw, hand = hip - .45, side = s < 0 ? 'R' : 'L';
    pivots['arm' + side] = [x * .85, -1.8, -.1];
    pivots['leg' + side] = [s * sw * .34, hip + .2, -.1];
    b.setGroup('arm' + side);
    tube('cloth', [[x * .8, -1.75, -.1], [x * 1.05, -2.6, -.12], [x * 1.1, -3.5, -.05], [x * 1.13, hand + .3, .08]], v => (dwarf ? .44 : female ? .25 : .34) * (1 - v * .4), 10, 14);
    ball('skin', [x * 1.14, hand, .1], [.17, .25, .14]);
    if (!female || !elf) ball('metal', [x * .88, -1.78, -.1], dwarf ? [.66, .48, .62] : [.46, .34, .46], 14);
    tube('trim', [[x * .88 - .42, -1.95, .3], [x * .88, -1.88, .42], [x * .88 + .42, -1.95, .3]], .04, 5, 10);
    b.setGroup('leg' + side);
    const lx = s * sw * .34;
    tube('leather', [[lx, hip + .2, -.1], [lx * 1.05, (hip + floor) / 2, -.1], [lx * 1.08, floor + .3, -.1]], v => (dwarf ? .5 : female ? .34 : .4) * (1 - v * .38), 12, 10);
    ball('metal', [lx * 1.08, floor + .18, .12], [dwarf ? .48 : .3, .26, .55]);
  }
  b.setGroup('body');
  if (race.cape) {
    b.setGroup('cape');
    pivots.cape = [0, -1.5, -.4];
    surf('cape', 20, 16, (u, v) => {
      const x = (u - .5) * 2;
      return [x * (sw * .95 + v * .55), -1.45 - v * (-floor - 2.6) - .15 * x * x,
        -.62 - v * .35 + .55 * x * x * (1 - v) + Math.sin(x * 11) * .08 * v];
    });
    tube('cape', [[-sw * .65, -1.45, .02], [-.4, -1.55, .5], [0, -1.8, .66], [.4, -1.55, .5], [sw * .65, -1.45, .02]], .24, 8, 24);
    b.setGroup('body');
    ball('gold', [sw * .42, -1.65, .66], [.19, .19, .07]);
  }
  const sx = -sw * 1.14, pv = pivots.armR; // правая рука относительно плеча
  const hand = [sx - pv[0], hip - .45 - pv[1], .1 - pv[2]];
  // Телосложение меняет ширину и толщину всей фигуры, рост остаётся прежним
  const wide = (WOA.builds && WOA.builds[look.build] || [0, 1])[1];
  const widen = a => { for (let i = 0; i < a.length; i += 3) { a[i] *= wide; a[i + 2] *= wide; } };
  if (wide !== 1) {
    for (const p of Object.values(b.parts)) widen(p.pos);
    for (const p of Object.values(pivots)) widen(p);
    widen(hand);
  }
  return { sw: sw * wide, hand, parts: b.parts, pivots, style, floor };
};

// Цвета частей модели
WOA.palette = function (raceKey, look) {
  const r = WOA.characters[raceKey];
  const mix = (a, c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const skin = r.skins[look.skin], hair = r.colors[look.color];
  return {
    skin, lid: mix(skin, '#3a1d12', .35), lip: mix(skin, '#a02838', .42), iris: r.eyeColors[look.eyes],
    ink: mix(skin, WOA.inkColors[look.ink], .85), scar: mix(skin, '#8c2a30', .5),
    white: '#f1ece6', dark: '#1c100d', hair, stubble: mix(skin, hair, .5), brow: mix(hair, '#1a100a', .35),
    cloth: r.cloth, trim: r.trim, leather: '#4a3124', metal: '#5b5a60', gold: '#c8a04e', gem: '#8fe8ff', cape: r.cape || '#7c1f1c'
  };
};
