// Поведение на телефоне: экран не гаснет во время игры, долгое нажатие не открывает меню
WOA.createAndroid = function () {
  let lock = null, asking = false;
  async function awake() {
    if (asking || (lock && !lock.released) || document.hidden || !navigator.wakeLock) return;
    asking = true;
    try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}
    asking = false;
  }
  window.addEventListener('pointerdown', awake);
  document.addEventListener('visibilitychange', awake);
  document.getElementById('app').addEventListener('contextmenu', e => e.preventDefault());
};
