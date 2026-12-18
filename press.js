(() => {
  'use strict';
  const controls = 'button,summary,a:is(.pill,.ghost,.route,.play-card,.footer-visit,.entry-home,.portal-button,.portal-help,.club-top-action,.club-contact-primary,.club-contact-secondary,.member-button,.atlas-action,.atlas-person),#mobil-menu nav a';
  const current = new Map(), timers = new WeakMap();
  const control = node => {
    const el = node instanceof Element ? node.closest(controls) : null;
    return el && !el.matches(':disabled,[aria-disabled="true"]') ? el : null;
  };
  function stop(el) {
    clearTimeout(timers.get(el));
    el.removeAttribute('data-crea-pressed');
  }
  function release(key, completed) {
    const el = current.get(key);
    if (!el) return;
    current.delete(key);
    if (!completed || !el.isConnected) return stop(el);
    el.dataset.creaPressed = 'release';
    timers.set(el, setTimeout(() => stop(el), 170));
  }
  function start(key, el) {
    if (!el) return;
    release(key, false);
    stop(el);
    current.set(key, el);
    el.dataset.creaPressed = 'down';
  }
  const passive = {capture: true, passive: true};
  document.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0) start(e.pointerId, control(e.target));
  }, passive);
  document.addEventListener('pointerup', e => release(e.pointerId, true), passive);
  document.addEventListener('pointercancel', e => release(e.pointerId, false), passive);
  document.addEventListener('keydown', e => {
    if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return;
    const el = control(e.target);
    if (e.key !== ' ' || el?.tagName !== 'A') start(e.key, el);
  }, passive);
  document.addEventListener('keyup', e => release(e.key, true), passive);
  const reset = () => { for (const key of current.keys()) release(key, false); };
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
})();
