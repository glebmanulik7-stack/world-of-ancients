// Горизонтальный режим: на телефоне в вертикальном положении поворачиваем всю игру на 90°
(function () {
  const app = document.getElementById('app');
  let rotated = false;
  function apply() {
    const w = window.innerWidth, h = window.innerHeight;
    rotated = h > w && window.matchMedia('(pointer: coarse)').matches;
    app.style.width = (rotated ? h : w) + 'px';
    app.style.height = (rotated ? w : h) + 'px';
    app.style.transform = rotated ? `translateX(${w}px) rotate(90deg)` : '';
  }
  window.addEventListener('resize', apply);
  apply();
  WOA.screen = {
    // Переводит смещение на экране в координаты повёрнутой игры
    local: (dx, dy) => rotated ? [dy, -dx] : [dx, dy]
  };
})();
