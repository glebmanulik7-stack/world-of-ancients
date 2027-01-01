// Виртуальный джойстик, кнопки и клавиатура
WOA.createInput = function () {
  const $ = id => document.getElementById(id);
  const stick = $('stick'), knob = $('knob'), keys = new Set();
  let jx = 0, jy = 0, id = null, jump = false, sprint = false;

  function move(e) {
    const r = stick.getBoundingClientRect(), max = r.width / 2;
    let [x, y] = WOA.screen.local(e.clientX - r.left - max, e.clientY - r.top - max);
    const d = Math.hypot(x, y);
    if (d > max) { x *= max / d; y *= max / d; }
    jx = x / max; jy = -y / max;
    knob.style.transform = `translate(${x}px, ${y}px)`;
  }
  function reset() { id = null; jx = jy = 0; knob.style.transform = ''; }
  stick.addEventListener('pointerdown', e => { id = e.pointerId; stick.setPointerCapture(id); move(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  stick.addEventListener('pointerup', reset);
  stick.addEventListener('pointercancel', reset);

  $('jump').addEventListener('pointerdown', () => { jump = true; });
  $('sprint').onclick = () => { sprint = !sprint; $('sprint').setAttribute('aria-pressed', sprint); };
  window.addEventListener('keydown', e => {
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) jump = true; }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); reset(); });

  return {
    read() {
      const key = (a, b) => keys.has(a) || keys.has(b) ? 1 : 0;
      const x = jx + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
      const y = jy + key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown');
      const out = { x, y, jump, sprint: sprint || keys.has('ShiftLeft') || keys.has('ShiftRight') };
      jump = false;
      return out;
    }
  };
};
