// Сборка модулей, игровой цикл и кнопки интерфейса
(function () {
  const $ = id => document.getElementById(id);
  const msg = $('msg');
  try {
    if (!window.THREE) throw new Error('не загрузилась библиотека Three.js, проверьте интернет');
    const canvas = $('view');
    const S = WOA.save;
    let picked = S.read('woa.quality');
    // Раньше качество записывалось без кавычек
    if (!picked) try { picked = localStorage.getItem('woa.quality'); } catch (e) {}
    const startQuality = WOA.config.quality[picked] ? picked : WOA.perf.defaultQuality(navigator);
    const engine = WOA.createEngine(canvas, { antialias: startQuality !== 'low' });
    WOA.createTerrain(engine.scene);
    const forest = WOA.createForest(engine.scene);
    const structures = WOA.createStructures(engine.scene);
    const regions = WOA.createRegions(engine.scene);
    const targets = WOA.createTargets(engine.scene);
    const enemies = WOA.createEnemies(engine.scene);
    const foes = targets.list.concat(enemies.list);
    let viewRange = 320, actorRange = 80, trackWait = 0, zoneAlpha = -1;
    const view = WOA.createCamera(canvas, engine.camera);
    const input = WOA.createInput();
    const animate = WOA.createAnimator();
    const hud = WOA.createHud();
    const C = WOA.combat;
    const player = WOA.physics.create(0, 7);
    let hero, fighter, deadTime = 0, blockHeld = false, blockKey = false, dodgeAsked = false, slowTime = 0;
    // Кольцо на месте, с которого герой ушёл из-под удара
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x6ff3e0, transparent: true, side: THREE.DoubleSide }));
    ring.visible = false;
    engine.scene.add(ring);
    let ringAge = 1;
    function dodged(x, z) {
      ring.position.set(x, WOA.noise.height(x, z) + 0.15, z);
      ringAge = 0;
      slowTime = 0.3;
      hud.note('Уклонение!');
      hud.sound(620, 0.3, 'sine');
    }

    const R = WOA.rpg, I = WOA.items;
    const heroShots = WOA.createHeroShots(engine.scene);
    const savedPlace = S.position(S.read('woa.pos')); // читаем до создания героя
    const inv = I.load(S.read('woa.items'));
    // Оберег спрятан в круге древних камней
    const Q = WOA.quests;
    const quests = Q.load(S.read('woa.quests'));
    const saveQuests = () => S.write('woa.quests', quests);
    const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), new THREE.MeshBasicMaterial({ color: 0xffd35a }));
    relic.position.set(55, WOA.noise.height(55, 62) + 1, 62);
    relic.visible = !inv.found;
    engine.scene.add(relic);
    // Боец получает тип оружия, а модель героя — всю экипировку
    function dress() {
      const color = uid => { const it = I.find(inv, uid); return it ? I.RARITY[it.rarity][1] : null; };
      const armor = I.find(inv, inv.equip.armor), type = I.BASES[I.find(inv, inv.equip.weapon).base].weapon;
      fighter.weapon = type;
      const steel = c => c === I.RARITY[0][1] ? '#c9d1d8' : c;
      WOA.equip(hero, { weapon: type, weaponColor: steel(color(inv.equip.weapon)), shieldColor: inv.equip.shield ? steel(color(inv.equip.shield)) : null,
        armor: armor ? armor.base : null, armorColor: color(inv.equip.armor) });
      $('weapon').textContent = C.WEAPONS[type].name;
    }
    const progress = R.load(S.read('woa.progress'));
    const race = () => R.RACES[hero.userData.race];
    // Опыт с учётом расы; возвращает число новых уровней
    const gainXp = xp => R.gain(progress, Math.round(xp * race().xp));
    function heroStats() {
      const base = {};
      for (const [k, range] of Object.entries(WOA.characters[hero.userData.race].stats)) base[k] = WOA.middle(range);
      return Object.assign(I.apply(inv, R.stats(progress, base)), { prof: race().prof });
    }
    // Применяет характеристики к бойцу и сохраняет прогресс
    function progressChanged(full) {
      const stats = heroStats();
      const hpPart = full ? 1 : fighter.hp / fighter.maxHp, staPart = full ? 1 : fighter.stamina / fighter.maxStamina;
      Object.assign(fighter, { stats, maxHp: stats.hp, maxStamina: stats.sta * 9 });
      fighter.hp = stats.hp * hpPart;
      fighter.stamina = fighter.maxStamina * staPart;
      dress();
      hud.progress(progress);
      const button = $('skill');
      button.style.visibility = progress.skill ? 'visible' : 'hidden';
      if (progress.skill) button.textContent = C.SKILLS[progress.skill].name;
      S.write('woa.progress', progress);
      S.write('woa.items', inv);
    }
    function reward(target) {
      const xp = R.XP[target.key];
      if (!xp) return;
      const ups = gainXp(xp), found = I.loot(inv, target.key);
      for (const name of Q.killed(quests, target.key)) found.push('Цель выполнена: ' + name);
      saveQuests();
      progressChanged(ups > 0);
      hud.note(found.length ? found.join(' · ') : ups ? 'Новый уровень: ' + progress.level + '!' : target.name + ' повержен · +' + Math.round(xp * race().xp) + ' опыта');
      if (ups) hud.sound(520, 0.5, 'triangle');
    }
    function useSkill() {
      if (engine.paused || !progress.skill || !player.grounded) return;
      if (C.skill(fighter, progress.skill)) { hud.sound(420, 0.3, 'sawtooth'); hud.note(C.SKILLS[progress.skill].name); }
      else if (fighter.cooldowns[progress.skill] > 0) hud.note('Навык перезаряжается');
    }

    function setHero(next) {
      WOA.disposeHero(hero);
      hero = next;
      fighter = C.create(heroStats());
      progressChanged(true);
      hero.rotation.order = 'YXZ';
      engine.scene.add(hero);
      animate(hero, player, 0, 0);
    }
    function respawn(x, z) {
      Object.assign(player, WOA.physics.create(x, z));
      view.follow(player, 0, true);
    }
    const savePlace = () => { if (fighter) S.write('woa.pos', S.pack(player, fighter, view.yaw)); };
    // Начало удара: доворачиваем героя к ближайшей цели впереди
    function strike(kind) {
      if (engine.paused || !player.grounded) return;
      if (!fighter.action) {
        const reach = C.WEAPONS[fighter.weapon].reach;
        let best = null, bestD = reach + 2;
        for (const t of foes) {
          const d = Math.hypot(t.x - player.x, t.z - player.z);
          if (t.hp > 0 && d < bestD && C.angleTo(player, t) < 1.6) { best = t; bestD = d; }
        }
        if (best) player.yaw = Math.atan2(best.x - player.x, best.z - player.z);
      }
      if (C.attack(fighter, kind)) hud.sound(kind === 'heavy' ? 140 : 260, 0.12, 'sawtooth');
      else if (!fighter.action && fighter.stamina < 30) hud.note('Нет выносливости');
    }
    function nextWeapon() {
      if (engine.paused || fighter.action) return;
      I.cycle(inv);
      progressChanged(false);
    }

    $('attack').addEventListener('pointerdown', () => strike('light'));
    $('heavy').addEventListener('pointerdown', () => strike('heavy'));
    $('weapon').onclick = nextWeapon;
    $('skill').addEventListener('pointerdown', useSkill);
    $('dodge').addEventListener('pointerdown', () => { if (!engine.paused) dodgeAsked = true; });
    const block = $('block');
    block.addEventListener('pointerdown', e => { block.setPointerCapture(e.pointerId); blockHeld = true; });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) block.addEventListener(name, () => { blockHeld = false; });
    window.addEventListener('keydown', e => {
      if (e.repeat) return;
      if (e.code === 'KeyJ') strike('light');
      if (e.code === 'KeyK') strike('heavy');
      if (e.code === 'KeyL') blockKey = true;
      if (e.code === 'KeyQ') nextWeapon();
      if (e.code === 'KeyR') useSkill();
      if (e.code === 'KeyE' && !engine.paused) dodgeAsked = true;
    });
    window.addEventListener('keyup', e => { if (e.code === 'KeyL') blockKey = false; });
    window.addEventListener('blur', () => { blockHeld = blockKey = false; });

    function buttons(id, items, initial, onPick) {
      const nav = $(id);
      for (const [key, item] of Object.entries(items)) {
        const b = document.createElement('button');
        b.textContent = item.label;
        b.setAttribute('aria-pressed', key === initial);
        b.onclick = () => {
          nav.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
          onPick(key, item);
        };
        nav.append(b);
      }
    }
    function applyQuality(key, q) {
      engine.setQuality(q);
      viewRange = q.view * 0.6;
      actorRange = q.actors;
      forest.setCount(q.trees);
      S.write('woa.quality', key);
    }
    const menu = $('menu'), menuBtn = $('menuBtn');
    let sure = false, muted = S.read('woa.sound') === false;
    const soundLabel = () => { $('sound').textContent = muted ? 'Звук: выкл' : 'Звук: вкл'; hud.mute(muted); };
    soundLabel();
    $('sound').onclick = () => { muted = !muted; S.write('woa.sound', !muted); soundLabel(); };
    // Второе нажатие подтверждает удаление
    $('reset').onclick = () => {
      if (!sure) { sure = true; $('reset').textContent = 'Стереть всё и начать заново?'; return; }
      S.wipe();
      location.reload();
    };
    function toggleMenu(open) {
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open);
      sure = false;
      $('reset').textContent = 'Новая игра';
      if (open) {
        savePlace();
        $('saveInfo').textContent = S.failed ? 'Сохранить не удаётся: браузер запретил хранилище' : 'Игра сохраняется сама в этом браузере';
      }
    }
    menuBtn.onclick = () => toggleMenu(menu.hidden);
    $('edit').addEventListener('click', () => toggleMenu(false));
    // Быстрое перемещение: встаём на свободное место у выбранной точки
    function travel(key) {
      const at = { village: [0, 7], forest: [-70, 35], castle: [72, -30], stones: [55, 54], camp: [-28, -26], elves: [-55, -65], dwarves: [30, -88], cave: [-92, -12] }[key];
      respawn(at[0], at[1]);
      savePlace();
      toggleMenu(false);
    }
    buttons('places', WOA.config.places, 'village', travel);
    buttons('quality', WOA.config.quality, startQuality, applyQuality);
    applyQuality(startQuality, WOA.config.quality[startQuality]);
    let fps = S.read('woa.fps') === 30 ? 30 : 60, auto = S.read('woa.auto') !== false;
    function screenOptions() {
      engine.setFps(fps);
      engine.setAuto(auto);
      $('fps').textContent = 'Кадры: до ' + fps;
      $('auto').textContent = auto ? 'Авточёткость: вкл' : 'Авточёткость: выкл';
    }
    $('fps').onclick = () => { fps = fps === 60 ? 30 : 60; S.write('woa.fps', fps); screenOptions(); };
    $('auto').onclick = () => { auto = !auto; S.write('woa.auto', auto); screenOptions(); };
    screenOptions();

    function enemyHit(t, dmg) {
      const result = C.receive(fighter, player, t, dmg);
      if (result === 'dodge') dodged(player.x, player.z);
      if (result === 'parry') { if (t.golem) targets.stun(t); hud.note('Парирование! Контратакуйте'); hud.sound(900, 0.25); }
      if (result === 'block') { hud.note('Блок'); hud.sound(200, 0.15); }
      if (result === 'break') { hud.note('Защита пробита'); hud.sound(90, 0.3); }
      if (result === 'hit') { hud.note('Вас ударили'); hud.sound(110, 0.2, 'sawtooth'); }
      return result;
    }

    WOA.createCreator(engine, setHero);
    const talk = WOA.createTalk(engine, { inventory: () => inv, changed: () => progressChanged(false), quests: () => quests, forgeDiscount: () => race().forge,
      accept(id) { if (Q.accept(quests, id)) { saveQuests(); hud.sound(500, 0.2, 'sine'); } },
      complete(id, npc, choice) {
        const reward = Q.complete(quests, id, npc, inv.opened, choice);
        if (!reward) return null;
        inv.shards += reward.shards || 0;
        if (reward.item) I.add(inv, reward.item[0], reward.item[1]);
        if (reward.artifact) I.giveArtifact(inv, reward.artifact);
        const ups = gainXp(reward.xp || 0);
        progressChanged(ups > 0);
        saveQuests();
        hud.note('Задание выполнено: ' + Q.find(id).name);
        hud.sound(660, 0.5, 'triangle');
        return reward;
      }
    });
    const journal = WOA.createJournal(engine, { state: () => quests, opened: () => inv.opened });
    const world = WOA.createInteractions(engine.scene, {
      talk: npc => talk.open(npc),
      mark: id => Q.mark(quests, id, inv.opened),
      opened: () => inv.opened,
      travel(x, z) { respawn(x, z); savePlace(); },
      chest(id) {
        const got = I.openChest(inv, id);
        if (!got) return;
        progressChanged(false);
        hud.note(got.join(' · '));
        hud.sound(640, 0.4, 'triangle');
      }
    });
    let zoneName = '', zoneTime = 0;
    function interact() {
      const spot = !engine.paused && !fighter.dead && world.near(player);
      if (spot) spot.run();
    }
    $('use').addEventListener('click', interact);
    window.addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat) interact(); });
    WOA.createBag(engine, { inventory: () => inv, changed: () => progressChanged(false) });
    WOA.createHeroPanel(engine, { progress: () => progress, stats: heroStats, changed: () => progressChanged(false) });
    const map = WOA.createMap(engine, {
      context: () => ({ player, opened: inv.opened, npcs: world.npcs, chests: world.chests, enemies: enemies.list }),
      quests: () => quests, yaw: () => view.yaw, mark: id => Q.mark(quests, id, inv.opened)
    });
    $('mapBtn').onclick = () => { toggleMenu(false); map.open(); };
    // Возвращаем героя туда, где он был
    if (savedPlace) {
      respawn(savedPlace.x, savedPlace.z);
      player.yaw = savedPlace.yaw;
      view.yaw = savedPlace.camera;
      fighter.hp = fighter.maxHp * savedPlace.hp;
      fighter.stamina = fighter.maxStamina * savedPlace.sta;
    }
    window.addEventListener('pagehide', savePlace);
    document.addEventListener('visibilitychange', () => { if (document.hidden) savePlace(); });
    let saveTime = 2;
    view.follow(player, 0, true);
    engine.start((realDt, time) => {
      saveTime -= realDt;
      if (saveTime <= 0) { saveTime = 2; savePlace(); }
      // Короткое замедление времени после удачного уклонения
      const dt = slowTime > 0 ? realDt * 0.4 : realDt;
      slowTime -= realDt;
      structures.update(time);
      const move = input.read();
      if (dodgeAsked) {
        dodgeAsked = false;
        const dir = WOA.physics.direction(move, view.yaw);
        if (player.grounded && C.dodge(fighter, dir.x, dir.z, player.yaw)) {
          if (fighter.dodge.kind === 'roll') player.yaw = Math.atan2(fighter.dodge.x, fighter.dodge.z);
          player.dodgeFrom = { x: player.x, z: player.z, age: 0 };
          hud.sound(330, 0.18, 'triangle');
        } else if (fighter.stamina < 22) hud.note('Нет выносливости');
      }
      if (player.dodgeFrom) player.dodgeFrom.age += dt;
      // Во время боя движение замедляется
      const slow = fighter.dead || fighter.stun > 0 ? 0 : fighter.action ? 0.15 : fighter.block ? 0.35 : 1;
      move.x *= slow; move.y *= slow;
      if (slow < 1) { move.jump = false; move.sprint = false; }
      move.dash = C.dash(fighter);
      if (move.dash) move.jump = false;
      const yaw = player.yaw;
      move.speed = fighter.stats.move;
      WOA.physics.step(player, move, view.yaw, dt, hero.userData.race);
      if (slow < 1 || move.dash) player.yaw = yaw;

      C.setBlock(fighter, (blockHeld || blockKey) && player.grounded);
      const hits = [];
      for (const event of C.update(fighter, player, foes, dt)) {
        if (event.shot) heroShots.fire(event.shot, player.y + 1.6);
        else hits.push(event);
      }
      for (const hit of hits.concat(heroShots.update(fighter, foes, dt))) {
        targets.hurt(hit.target);
        hud.target(hit.target, hit.dmg);
        hud.sound(170, 0.1);
        if (hit.target.hp <= 0) reward(hit.target);
      }
      relic.rotation.y = time * 2;
      if (relic.visible && Math.hypot(player.x - 55, player.z - 62) < 1.6) {
        relic.visible = false;
        inv.found = true;
        I.giveArtifact(inv, 'ward');
        progressChanged(false);
        hud.note('Артефакт: Каменный оберег');
        hud.sound(700, 0.5, 'triangle');
      }
      // Локация: видимость дальних зон, освещение, название и кнопка действия
      regions.update(player, viewRange);
      world.update(player, viewRange);
      engine.setIndoor(WOA.zones.inDungeon(player.x));
      const zone = WOA.zones.name(player.x, player.z);
      if (zone !== zoneName) { zoneName = zone; zoneTime = 3; $('zone').textContent = zone; }
      zoneTime -= realDt;
      const alpha = Math.round(Math.max(0, Math.min(1, zoneTime)) * 20) / 20;
      if (alpha !== zoneAlpha) { zoneAlpha = alpha; $('zone').style.opacity = alpha; }
      trackWait -= realDt;
      if (trackWait <= 0) { trackWait = 0.25; journal.track(); }
      map.update(realDt);
      const spot = world.near(player);
      $('use').hidden = !spot;
      if (spot && $('use').textContent !== spot.label) $('use').textContent = spot.label;
      targets.update(dt, player, !fighter.dead, enemyHit, () => dodged(player.dodgeFrom.x, player.dodgeFrom.z));
      enemies.update(dt, player, !fighter.dead, fighter.action, actorRange, enemyHit, () => dodged(player.dodgeFrom.x, player.dodgeFrom.z));
      ringAge += realDt;
      ring.visible = ringAge < 0.5;
      ring.scale.setScalar(1 + ringAge * 3);
      ring.material.opacity = Math.max(0, 1 - ringAge * 2);
      $('dodge').style.opacity = fighter.dodge || fighter.cooldown > 0 || fighter.stamina < 14 ? 0.45 : 1;
      if (fighter.dead) {
        hud.note('Вы пали. Возрождение…');
        deadTime += dt;
        if (deadTime > 3) {
          deadTime = 0;
          Object.assign(fighter, C.create(fighter.stats), { weapon: fighter.weapon });
          respawn(0, 7);
          enemies.reset();
        }
      }
      animate(hero, player, dt, time);
      WOA.combatPose(hero, fighter);
      hud.update(dt, fighter);
      $('skill').style.opacity = progress.skill && (fighter.cooldowns[progress.skill] > 0 || fighter.stamina < C.SKILLS[progress.skill].cost) ? 0.45 : 1;
      return view.follow(player, dt);
    });
    WOA.createAndroid();
    msg.hidden = true;
  } catch (err) {
    msg.textContent = 'Не удалось запустить 3D: ' + err.message;
  }
})();
