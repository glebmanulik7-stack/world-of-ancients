// Полосы здоровья и выносливости, сообщения и звуки боя
WOA.createHud = function () {
  const $ = id => document.getElementById(id);
  let audio = null, noteTime = 0, targetTime = 0;
  let muted = false;
  function sound(freq, len, type = 'square') {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + len);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + len);
    } catch (e) {}
  }
  // Страница обновляется только когда значение изменилось
  const shown = {};
  function put(id, value, width) {
    if (shown[id] === value) return;
    shown[id] = value;
    if (width) $(id).style.width = value; else $(id).textContent = value;
  }
  return {
    sound,
    mute(on) { muted = on; },
    note(text) { $('note').textContent = text; noteTime = 1.2; },
    target(t, dmg) { $('target').textContent = `${t.name}: −${dmg} (${t.hp}/${t.maxHp})`; targetTime = 2.5; },
    progress(s) {
      $('xp').style.width = (s.level < WOA.rpg.MAX ? s.xp / WOA.rpg.need(s.level) * 100 : 100) + '%';
      $('xpText').textContent = 'Уровень ' + s.level + (WOA.rpg.attrPoints(s) || WOA.rpg.talentPoints(s) ? ' · есть очки' : '');
    },
    update(dt, f) {
      put('hp', Math.round(f.hp / f.maxHp * 100) + '%', true);
      put('sta', Math.round(f.stamina / f.maxStamina * 100) + '%', true);
      put('hpText', Math.ceil(f.hp) + '/' + f.maxHp);
      put('staText', Math.floor(f.stamina) + '/' + f.maxStamina);
      noteTime -= dt;
      targetTime -= dt;
      if (noteTime <= 0 && $('note').textContent) $('note').textContent = '';
      if (targetTime <= 0 && $('target').textContent) $('target').textContent = '';
    }
  };
};
