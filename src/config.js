// Все настройки этапа 1 в одном месте
window.WOA = window.WOA || {};
WOA.colliders = []; // круги-препятствия: {x, z, r, top, tree}
WOA.config = {
  worldSize: 320,
  seed: 7,
  quality: {
    low:    { label: 'Низкое',  pixelRatio: 1,   shadows: 0,    trees: 250,  view: 220, actors: 55,  lights: false },
    medium: { label: 'Среднее', pixelRatio: 1.5, shadows: 1024, trees: 600,  view: 320, actors: 80,  lights: true },
    high:   { label: 'Высокое', pixelRatio: 2,   shadows: 2048, trees: 1100, view: 420, actors: 120, lights: true }
  },
  places: {
    village: { label: 'Деревня', x: 0,   z: 0,   dist: 45 },
    forest:  { label: 'Лес',     x: -70, z: 35,  dist: 40 },
    castle:  { label: 'Замок',   x: 72,  z: -62, dist: 55 },
    stones:  { label: 'Камни',   x: 55,  z: 58,  dist: 28 },
    camp:    { label: 'Лагерь разбойников', x: -44, z: -42, dist: 30 },
    elves:   { label: 'Эльфы',   x: -55, z: -80, dist: 40 },
    dwarves: { label: 'Гномы',   x: 30,  z: -100, dist: 40 },
    cave:    { label: 'Пещера',  x: -100, z: -12, dist: 20 }
  }
};
