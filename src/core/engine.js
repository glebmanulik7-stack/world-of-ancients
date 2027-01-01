// Рендерер, свет, туман, качество графики и игровой цикл
WOA.createEngine = function (canvas, options = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: options.antialias !== false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const sky = new THREE.Color(0x8fb4cf);
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 90, 320);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 600);
  const ambient = new THREE.HemisphereLight(0xcfe4ff, 0x4a4030, 1.8);
  scene.add(ambient);
  const dark = new THREE.Color(0x0b0a0c);
  let view = 320, indoor = false;
  function atmosphere() {
    scene.background = scene.fog.color = indoor ? dark : sky;
    scene.fog.near = indoor ? 18 : view * 0.3;
    scene.fog.far = indoor ? 70 : view;
    ambient.intensity = indoor ? 0.7 : 1.8;
    sun.intensity = indoor ? 0.25 : 2.4;
  }
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.4);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 250 });
  sun.shadow.bias = -0.001;
  scene.add(sun, sun.target);

  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  const scaler = WOA.perf.createScaler();
  let ratio = 1.5, cap = 60, auto = true;
  function sharpness() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratio) * scaler.scale);
    resize();
  }
  function setQuality(q) {
    ratio = q.pixelRatio;
    scaler.reset();
    view = q.view;
    scene.traverse(o => { if (o.isPointLight) o.visible = q.lights; });
    atmosphere();
    sun.castShadow = q.shadows > 0;
    if (q.shadows) sun.shadow.mapSize.set(q.shadows, q.shadows);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    sharpness();
  }

  function start(update) {
    const clock = new THREE.Clock();
    let frames = 0, since = 0, time = 0, last = 0;
    renderer.setAnimationLoop((now = 0) => {
      // Ограничение частоты бережёт батарею и не даёт телефону перегреваться
      if (cap === 30 && now - last < 31) return;
      last = now;
      const dt = Math.min(clock.getDelta(), 0.1);
      time += dt; frames++; since += dt;
      if (api.paused) { frames = 0; since = 0; return; }
      const focus = update(dt, time);
      sun.target.position.copy(focus);
      sun.position.set(focus.x + 60, focus.y + 90, focus.z + 40);
      renderer.render(scene, camera);
      if (since >= 0.5) {
        const fps = frames / since;
        if (auto && scaler.sample(fps, cap)) sharpness();
        document.getElementById('stats').textContent = Math.round(fps) + ' FPS\n' + renderer.info.render.calls + ' вызовов' +
          (scaler.scale < 1 ? '\nчёткость ' + Math.round(scaler.scale * 100) + '%' : '');
        frames = 0; since = 0;
      }
    });
  }
  const api = { scene, camera, setQuality, start, paused: false,
    setFps(n) { cap = n; },
    setAuto(on) { auto = on; if (!on) { scaler.reset(); sharpness(); } },
    setIndoor(on) { if (on !== indoor) { indoor = on; atmosphere(); } } };
  return api;
};
