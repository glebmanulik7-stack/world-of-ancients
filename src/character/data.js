// Расы, причёски и цвета с концепт-арта
(function () {
  window.WOA = window.WOA || {};
  // len: длина прядей, wave: волна, cap: объём на макушке, sides: длина на висках (0..1)
  const s = (name, o) => Object.assign({ name, cap: 1.07, sides: 1, len: 0, wave: 0 }, o);
  const hairColors = ['#17120f', '#3b2418', '#6b4428', '#a5784a', '#e3c98f', '#8e2a1f', '#c27a24', '#b9ab98', '#9a9894', '#dcdcda', '#1f5fa8'];
  WOA.characters = {
    human: {
      label: 'Люди', skin: '#d9a57f', eyes: '#5d7f8c', cloth: '#3a302b', trim: '#8a7a62', cape: '#7c1f1c',
      colors: hairColors, defaultColor: 1,
      male: [
        s('Короткая классика', { sides: .55, fringe: 'side', len: .1, cap: 1.11 }),
        s('Бокс', { sides: .25, cap: 1.035 }),
        s('Андеркат', { sides: .15, cap: 1.04, top: .35, sweep: true }),
        s('Кудри', { sides: .7, curls: 1 }),
        s('Длинные волосы', { len: 2.0, fringe: 'part' }),
        s('Хвост', { sides: .7, tail: 1.6 }),
        s('Пучок', { sides: .5, bun: 'top' }),
        s('Косы', { braids: 'back', sides: .8 }),
        s('Волны', { len: 1.2, wave: .12, fringe: 'side' }),
        s('Романтика', { len: 1.5, wave: .07, fringe: 'part', cap: 1.14 })
      ],
      female: [
        s('Длинные прямые', { len: 2.7, fringe: 'part' }),
        s('Косы', { braids: 'front', fringe: 'part' }),
        s('Пучок', { bun: 'top', locks: true }),
        s('Волны', { len: 2.4, wave: .15, fringe: 'side' }),
        s('Плетение', { len: 2.2, braids: 'crown' }),
        s('Каре', { len: 1.15, blunt: true, fringe: 'part' }),
        s('Боб', { len: .85, blunt: true, fringe: 'side', cap: 1.14 }),
        s('Кудри', { len: 1.7, wave: .2, curls: .6, fringe: 'part' })
      ]
    },
    elf: {
      label: 'Эльфы', skin: '#e8c3a6', eyes: '#6f9bb0', cloth: '#1f3b30', trim: '#b89a58', cape: null,
      colors: hairColors, defaultColor: 4,
      male: [
        s('Длинные прямые', { len: 3.0, fringe: 'part' }),
        s('Косы эльфа', { len: 2.6, braids: 'front', fringe: 'part' }),
        s('Полураспущенные', { len: 2.6, tail: 1.6 }),
        s('Пучок', { len: 2.0, bun: 'top' }),
        s('Волны', { len: 2.4, wave: .13, fringe: 'part' }),
        s('Хвост', { sides: .7, tail: 2.6 }),
        s('Плетение', { len: 2.4, braids: 'crown' }),
        s('Короткие', { sides: .5, len: .15, fringe: 'side', cap: 1.1 }),
        s('Асимметрия', { len: 2.3, asym: true, fringe: 'side' }),
        s('Свободные волосы', { len: 2.5, wave: .06, fringe: 'side', cap: 1.13 })
      ],
      female: [
        s('Длинные прямые', { len: 3.2, fringe: 'part', tiara: true }),
        s('Косы', { braids: 'front', len: 1.6, fringe: 'part' }),
        s('Пучок', { bun: 'top', locks: true, tiara: true }),
        s('Волны', { len: 2.8, wave: .15, fringe: 'part', tiara: true }),
        s('Хвост', { tail: 2.8, locks: true }),
        s('Плетение', { len: 2.6, braids: 'crown' }),
        s('Убранные', { bun: 'low', braids: 'crown' }),
        s('Каре', { len: 1.15, blunt: true, fringe: 'part' }),
        s('Кудри', { len: 2.2, wave: .2, curls: .6, fringe: 'part' }),
        s('Эльфийская корона', { len: 2.6, braids: 'crown', tiara: true, bun: 'top' })
      ]
    },
    dwarf: {
      label: 'Гномы', skin: '#c98d6c', eyes: '#6b7a55', cloth: '#34363b', trim: '#8c8275', cape: null,
      colors: ['#17120f', '#54301c', '#8e2a1f', '#b9741f', '#e3c98f', '#b4501b', '#6e351c', '#a7a29c', '#d8d8d6', '#7a2130'], defaultColor: 5,
      male: [
        s('Короткая стрижка', { sides: .3, beard: 'full' }),
        s('Борода и усы', { sides: .5, beard: 'braids', fringe: 'side' }),
        s('Косы', { braids: 'front', beard: 'braids' }),
        s('Пучок', { sides: .3, bun: 'top', beard: 'full' }),
        s('Длинные волосы', { len: 2.0, beard: 'full', fringe: 'part' }),
        s('Усы (акцент)', { sides: .4, beard: 'mustache' }),
        s('Борода (длинная)', { sides: .2, beard: 'long' }),
        s('Ирокез', { sides: 0, cap: 1.015, mohawk: true, beard: 'full' }),
        s('Боковые косы', { sides: .2, braids: 'front', beard: 'braids' }),
        s('Кудри', { len: 1.6, wave: .18, curls: .7, beard: 'full' })
      ],
      female: [
        s('Короткая стрижка', { len: .7, blunt: true, fringe: 'side' }),
        s('Косы', { braids: 'front', fringe: 'part' }),
        s('Пучок', { bun: 'top', locks: true }),
        s('Боковые косы', { braids: 'front', len: 1.8, fringe: 'side' }),
        s('Длинные волосы', { len: 2.4, fringe: 'part' }),
        s('Плетение', { len: 2.0, braids: 'crown' }),
        s('Кудри', { len: 1.8, wave: .2, curls: .8 }),
        s('Хвост', { tail: 2.0, locks: true }),
        s('Убранные косы', { bun: 'low', braids: 'crown' }),
        s('Корона', { braids: 'crown', bun: 'top', tiara: true })
      ]
    }
  };
})();
