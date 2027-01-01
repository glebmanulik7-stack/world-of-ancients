// Типы противников и точки их появления
(function () {
  const base = { dmg: 12, speed: 4.5, sight: 14, reach: 2.6, keep: 3.2, windup: 0.75, recover: 0.6, cooldown: 1.6,
    guard: 0, combo: false, ranged: false, slam: false, leash: 32, r: 0.6, scale: 1 };
  const type = o => Object.assign({}, base, o);
  WOA.enemyTypes = {
    bandit:   type({ name: 'Разбойник', hp: 70, guard: 0.3, skin: '#c99673', cloth: '#5a4030', weapon: 'sword' }),
    skeleton: type({ name: 'Скелет', hp: 55, dmg: 10, speed: 3.8, guard: 0.2, skin: '#d9d3bd', cloth: '#8a8674', weapon: 'sword', thin: true }),
    orc:      type({ name: 'Орк', hp: 130, dmg: 18, speed: 4.2, windup: 0.9, combo: true, r: 0.8, scale: 1.2, skin: '#6f8a48', cloth: '#4a3828', weapon: 'axe', tusks: true }),
    darkElf:  type({ name: 'Тёмный эльф', hp: 60, dmg: 13, speed: 5.5, sight: 18, ranged: true, reach: 15, keep: 11, cooldown: 2.2, skin: '#8a7aa8', cloth: '#23202e', hair: '#e8e8f0', weapon: 'bow', ears: true }),
    wolf:     type({ name: 'Волк', hp: 45, dmg: 9, speed: 7.5, sight: 16, windup: 0.45, recover: 0.4, cooldown: 1, combo: true, skin: '#6b6660', wolf: true }),
    mage:     type({ name: 'Маг', hp: 65, dmg: 20, speed: 3.5, sight: 17, ranged: true, reach: 14, keep: 10, windup: 1.1, cooldown: 2.8, skin: '#c9a184', cloth: '#3a2a6e', weapon: 'staff' }),
    heavy:    type({ name: 'Тяжёлый воин', hp: 220, dmg: 26, speed: 3, windup: 1.15, recover: 0.9, cooldown: 2, guard: 0.55, r: 0.9, scale: 1.35, skin: '#b88a6a', cloth: '#55585f', weapon: 'hammer' }),
    boss:     type({ name: 'Владыка руин', hp: 600, dmg: 28, speed: 4, sight: 18, reach: 3.8, keep: 4.2, windup: 1, cooldown: 1.6, guard: 0.3, combo: true, slam: true, boss: true, leash: 24, r: 1.3, scale: 2, skin: '#9aa2b0', cloth: '#3b1c24', weapon: 'axe', tusks: true })
  };
  WOA.enemySpawns = [
    ['bandit', -40, -40], ['bandit', -46, -36], ['bandit', -37, -47],
    ['orc', 36, -22], ['orc', 42, -14],
    ['darkElf', -88, 28], ['darkElf', -92, 40],
    ['wolf', -52, 66], ['wolf', -46, 60], ['wolf', -58, 72],
    ['skeleton', 68, -58], ['skeleton', 77, -57],
    ['heavy', 72, -46], ['boss', 72, -68],
    ['mage', 78, 76],
    ['skeleton', 604, -12], ['skeleton', 594, -16], ['orc', 600, -31]
  ];
})();
