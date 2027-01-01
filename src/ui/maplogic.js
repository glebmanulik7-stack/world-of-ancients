// Расчёты карты без Three.js и без рисования
(function () {
  // Смещение в мире -> смещение на миникарте: «вверх» там, куда смотрит камера
  const project = (dx, dz, yaw) => [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)];
  const ENTRANCE = { x: -99, z: -12, label: 'Вход в катакомбы' };
  const exit = () => ({ x: WOA.zones.DUNGEON.minX + 1, z: 14, label: 'Выход наружу' });

  // Куда идти по главной из взятых задач. c: { player, opened, npcs, chests, enemies }
  function goals(s, c) {
    const Q = WOA.quests, inside = WOA.zones.inDungeon;
    const npc = id => { const n = c.npcs.find(n => n.id === id); return { x: n.x, z: n.z, label: n.name }; };
    const x = Q.QUESTS.find(x => x.id in s.active);
    let list = [];
    if (!x) list = c.npcs.filter(n => Q.offers(s, n.id).length).slice(0, 1).map(n => npc(n.id));
    else if (x.id === 'heart' || Q.ready(s, x, c.opened) || x.goal.type === 'talk') list = [].concat(x.to).map(npc);
    else if (x.goal.type === 'chest') {
      const ch = c.chests.find(ch => ch[0] === x.goal.key);
      list = [{ x: ch[1], z: ch[2], label: 'Сундук' }];
    } else {
      // Ближайший живой противник нужного типа; сначала в той же части мира, что и герой
      const same = e => inside(e.x) === inside(c.player.x);
      const d = e => Math.hypot(e.x - c.player.x, e.z - c.player.z);
      const foes = c.enemies.filter(e => e.key === x.goal.key && e.hp > 0).sort((a, b) => same(b) - same(a) || d(a) - d(b));
      list = foes.slice(0, 1).map(e => ({ x: e.x, z: e.z, label: 'Цель' }));
    }
    // Если цель в другой части мира, ведём к переходу
    return list.map(g => inside(g.x) === inside(c.player.x) ? g : inside(g.x) ? ENTRANCE : exit());
  }
  WOA.maplogic = { project, goals };
})();
