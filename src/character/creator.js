// Строит 3D-объект героя; конечности и плащ — отдельные узлы для анимации
WOA.makeHero = function (state) {
  const data = WOA.buildCharacter(state.race, state.gender, state.style, state);
  const pal = WOA.palette(state.race, state);
  const root = new THREE.Group(), nodes = {};
  for (const [key, p] of Object.entries(data.parts)) {
    const [part, name] = key.split('|');
    const pivot = data.pivots[part] || [0, 0, 0];
    if (!nodes[part]) {
      nodes[part] = new THREE.Group();
      nodes[part].position.set(...pivot);
      root.add(nodes[part]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p.pos.map((v, i) => v - pivot[i % 3]), 3));
    geo.setIndex(p.idx);
    geo.computeVertexNormals();
    const shiny = name === 'metal' || name === 'gold';
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: pal[name], side: THREE.DoubleSide, roughness: shiny ? 0.35 : 0.75, metalness: shiny ? 0.5 : 0 }));
    mesh.castShadow = true;
    nodes[part].add(mesh);
  }
  // Рост в см переводится в размер в мире (1.4 единицы на метр)
  root.userData = { sw: data.sw, hand: data.hand, floor: data.floor, nodes, race: state.race, scale: state.height * 0.014 / (1.02 - data.floor) };
  return root;
};
WOA.disposeHero = function (g) {
  if (!g) return;
  if (g.parent) g.parent.remove(g);
  g.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
};

// Экран создания героя с панелью справа
WOA.createCreator = function (engine, onDone) {
  const $ = id => document.getElementById(id);
  const canvas = $('hero');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xdde8ff, 0x3a2c22, 1.7));
  const key = new THREE.DirectionalLight(0xffe4c0, 2.2); key.position.set(-4, 5, 7);
  const rim = new THREE.DirectionalLight(0x8fb8ff, 1.6); rim.position.set(5, 3, -6);
  scene.add(key, rim);

  const saved = WOA.save.read('woa.hero');
  let state = WOA.normalize(saved), model, yaw = -0.3, full = false, dragX = null, open = false;
  const STATS = [['hp', 'Здоровье', '#d9453c', 150], ['str', 'Сила', '#e0902f', 18], ['def', 'Защита', '#4a8fd6', 18],
    ['agi', 'Ловкость', '#5cb85c', 18], ['int', 'Интеллект', '#9a63d8', 18], ['sta', 'Выносливость', '#d8b23c', 18]];

  function el(tag, props, parent) {
    const node = Object.assign(document.createElement(tag), props);
    if (parent) parent.append(node);
    return node;
  }
  function buttons(id, items, current, pick) {
    const box = $(id);
    box.textContent = '';
    items.forEach(([value, label, color]) => {
      const b = el('button', { type: 'button', textContent: color ? '' : label, onclick: () => { pick(value); refresh(); } }, box);
      if (color) { b.style.background = color; b.className = 'dot'; }
      b.title = label;
      b.setAttribute('aria-label', label);
      b.setAttribute('aria-pressed', value === current);
    });
  }
  const swatches = (id, colors, field, label) =>
    buttons(id, colors.map((c, i) => [i, label + ' ' + (i + 1), c]), state[field], v => { state[field] = v; });
  // Строка «‹ значение ›»
  function stepper(parent, title, names, field, disabled) {
    const row = el('div', { className: 'row' }, parent);
    el('span', { textContent: title }, row);
    const arrow = (text, d, label) => {
      const b = el('button', { type: 'button', textContent: text, disabled: !!disabled,
        onclick: () => { state[field] = (state[field] + d + names.length) % names.length; refresh(); } }, row);
      b.setAttribute('aria-label', title + ': ' + label);
    };
    arrow('‹', -1, 'назад');
    el('b', { textContent: disabled ? 'Нет' : names[state[field]] }, row);
    arrow('›', 1, 'вперёд');
  }

  function rebuild() {
    WOA.disposeHero(model);
    model = WOA.makeHero(state);
    const s = state.height / WOA.middle(WOA.characters[state.race].height[state.gender]);
    model.scale.setScalar(s);
    model.position.y = model.userData.floor * (1 - s); // ступни остаются на месте
    scene.add(model);
  }
  function refresh() {
    state = WOA.normalize(state);
    const race = WOA.characters[state.race];
    $('heroName').textContent = race.label + ' · ' + (state.gender === 'male' ? 'мужчина' : 'женщина');

    const stats = $('stats-list');
    stats.textContent = '';
    for (const [id, label, color, max] of STATS) {
      const range = race.stats[id], value = WOA.middle(range);
      const row = el('div', { className: 'stat', title: label + ': ' + range[0] + '–' + range[1] }, stats);
      el('span', { textContent: label }, row);
      el('b', { textContent: value }, row);
      const bar = el('i', {}, row), fill = el('i', {}, bar);
      fill.style.width = (value / max * 100) + '%';
      fill.style.background = color;
      el('small', { textContent: range[0] + '–' + range[1] }, row);
    }
    el('small', { textContent: WOA.rpg ? WOA.rpg.RACES[state.race].text : '', className: 'perk' }, stats);
    buttons('genders', [['male', '♂ Муж.'], ['female', '♀ Жен.']], state.gender,
      v => { state.gender = v; state.style = 0; delete state.height; });
    buttons('races', Object.entries(WOA.characters).map(([k, r]) => [k, r.label]), state.race,
      v => { state = WOA.normalize({ race: v, gender: state.gender, build: state.build, tattoo: state.tattoo, scar: state.scar, ink: state.ink }); });
    swatches('skins', race.skins, 'skin', 'Цвет кожи');
    swatches('eyeColors', race.eyeColors, 'eyes', 'Цвет глаз');
    swatches('colors', race.colors, 'color', 'Цвет волос');
    swatches('inks', WOA.inkColors, 'ink', 'Цвет татуировки');

    const rows = $('steppers');
    rows.textContent = '';
    stepper(rows, 'Телосложение', WOA.builds.map(b => b[0]), 'build');
    stepper(rows, 'Лицо', race.faces.map(f => f.name), 'face');
    stepper(rows, 'Причёска', race[state.gender].map(s => s.name), 'style');
    stepper(rows, 'Татуировка', WOA.tattoos.map(t => t.name), 'tattoo');
    stepper(rows, 'Шрамы', WOA.scars.map(t => t.name), 'scar');
    stepper(rows, 'Борода и усы', WOA.beards.map(b => b[0]), 'beard', state.gender === 'female');

    const h = race.height[state.gender], slider = $('height');
    slider.min = h[0]; slider.max = h[1]; slider.value = state.height;
    $('heightValue').textContent = state.height + ' см';
    rebuild();
  }
  function draw() {
    if (!open) return;
    requestAnimationFrame(draw);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const floor = model.userData.floor;
    const cy = full ? (floor + 2) / 2 : -0.5, tall = full ? 2.8 - floor : 3.9;
    const dist = Math.max(tall, (full ? 5 : 3.6) / camera.aspect) / (2 * Math.tan(camera.fov * Math.PI / 360));
    camera.position.set(0, cy, dist);
    camera.lookAt(0, cy, 0);
    model.rotation.y = yaw;
    renderer.render(scene, camera);
  }
  function show(on) {
    open = on;
    $('creator').hidden = !on;
    engine.paused = on;
    if (on) { refresh(); draw(); }
  }
  canvas.addEventListener('pointerdown', e => { dragX = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!dragX) return;
    yaw += WOA.screen.local(e.clientX - dragX[0], e.clientY - dragX[1])[0] * 0.01;
    dragX = [e.clientX, e.clientY];
  });
  canvas.addEventListener('pointerup', () => { dragX = null; });
  canvas.addEventListener('pointercancel', () => { dragX = null; });
  $('height').addEventListener('input', e => {
    state.height = Number(e.target.value);
    $('heightValue').textContent = state.height + ' см';
    rebuild();
  });
  $('zoom').onclick = () => { full = !full; $('zoom').textContent = full ? 'Крупно' : 'Во весь рост'; };
  $('done').onclick = () => {
    WOA.save.write('woa.hero', state);
    onDone(WOA.makeHero(state));
    show(false);
  };
  $('edit').onclick = () => show(true);
  onDone(WOA.makeHero(state));
  show(!saved);
};
