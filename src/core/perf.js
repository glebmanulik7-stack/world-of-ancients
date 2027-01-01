// Подстройка под телефон без Three.js: чёткость по FPS и качество при первом запуске
(function () {
  // Чёткость снижается, если кадров мало дольше секунды, и медленно возвращается
  function createScaler(min = 0.55) {
    let scale = 1, slow = 0, fast = 0, skip = 4;
    return {
      get scale() { return scale; },
      reset() { scale = 1; slow = fast = 0; },
      // fps за последние полсекунды, target: 60 или 30. Возвращает true, если чёткость изменилась
      sample(fps, target) {
        if (skip > 0) { skip--; return false; } // при загрузке кадры неровные
        const low = target === 30 ? 26 : 28, high = target === 30 ? 29 : 55;
        slow = fps < low ? slow + 1 : 0;
        fast = fps >= high ? fast + 1 : 0;
        const old = scale;
        if (slow >= 3) { scale = Math.max(min, scale - 0.15); slow = 0; }
        if (fast >= 16) { scale = Math.min(1, scale + 0.15); fast = 0; }
        return scale !== old;
      }
    };
  }
  // Слабые телефоны начинают с низкого качества
  function defaultQuality(nav) {
    const phone = /Android|iPhone|iPad|Mobile/i.test(nav.userAgent || '');
    const weak = (nav.deviceMemory || 8) <= 4 || (nav.hardwareConcurrency || 8) <= 4;
    return phone && weak ? 'low' : 'medium';
  }
  WOA.perf = { createScaler, defaultQuality };
})();
