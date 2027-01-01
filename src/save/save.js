// Сохранения: позиция и состояние героя, проверка данных, сброс. Без Three.js
(function () {
  // Всё, что стирает «Новая игра». Графика и звук остаются
  const GAME = ['woa.hero', 'woa.progress', 'woa.items', 'woa.quests', 'woa.pos'];
  let failed = false, frozen = false;
  const num = v => typeof v === 'number' && Number.isFinite(v);
  const part = (v, min) => num(v) ? Math.min(1, Math.max(min, v)) : 1;

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function write(key, value) {
    if (frozen) return false;
    try { localStorage.setItem(key, JSON.stringify(value)); failed = false; return true; }
    catch (e) { failed = true; return false; }
  }
  // Павший герой при следующем запуске появляется в деревне
  function pack(p, f, camera) {
    if (f.dead) return { x: 0, z: 7, yaw: 0, camera, hp: 1, sta: 1 };
    const r = v => Math.round(v * 100) / 100;
    return { x: r(p.x), z: r(p.z), yaw: r(p.yaw), camera: r(camera), hp: r(f.hp / f.maxHp), sta: r(f.stamina / f.maxStamina) };
  }
  // Возвращает null, если сохранения нет или место в нём недопустимо
  function position(data) {
    if (!data || !num(data.x) || !num(data.z)) return null;
    const D = WOA.zones.DUNGEON, { x, z } = data;
    const inside = WOA.zones.inDungeon(x);
    if (inside ? x < D.minX || x > D.maxX || z < D.minZ || z > D.maxZ : Math.hypot(x, z) > 130.5) return null;
    if (WOA.noise.height(x, z) < -3.2) return null;
    return { x, z, yaw: num(data.yaw) ? data.yaw : 0, camera: num(data.camera) ? data.camera : 0.6,
      hp: part(data.hp, 0.05), sta: part(data.sta, 0) };
  }
  function wipe() {
    frozen = true; // чтобы автосохранение не вернуло стёртое до перезагрузки
    for (const key of GAME) try { localStorage.removeItem(key); } catch (e) {}
  }
  WOA.save = { GAME, read, write, pack, position, wipe, get failed() { return failed; } };
})();
