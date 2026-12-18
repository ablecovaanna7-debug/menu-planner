/*! Based on apple-buttons 1.0.0 | MIT | https://github.com/millkivey/apple-buttons — look rules replaced, selector widened to all buttons */
// Buttons that answer the finger. Put class="apple-button" on a button or a link, that is all.
// One listener serves the whole page, so buttons that are added later work too.
(() => {
  if (typeof document === 'undefined' || window.AppleButtons) return;

  /* ---- how they look. :where() weighs nothing, so any rule of yours wins ---- */
  const css = `
:where(button,.meal,.shop-item,.dish){position:relative;isolation:isolate;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
:where(button,.meal,.shop-item,.dish)::after{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit;pointer-events:none;opacity:var(--press,0);background:radial-gradient(circle 110px at var(--finger-x,50%) var(--finger-y,50%),var(--glow,rgb(0 0 0/.12)),transparent)}
[data-theme=dark] :where(button,.meal,.shop-item,.dish)::after{--glow:rgb(255 255 255/.18)}
:where(.btn.primary,.hbtn.main,.day-row button.active,.chip.active,.seg button.active)::after{background:radial-gradient(circle 110px at var(--finger-x,50%) var(--finger-y,50%),rgb(255 255 255/.35),transparent)}`;
  const sheet = document.createElement('style'); sheet.textContent = css; document.head.prepend(sheet);

  /* ---- a spring: it can be interrupted at any moment and carries on from where it is ---- */
  class Spring {
    at = 0; to = 0; speed = 0;
    /** The exact answer after `dt` seconds, so 60 Hz and 240 Hz screens show the same. `bounce`: 1 stops dead, less swings. */
    step(dt, tempo, bounce) {
      const k = bounce * tempo, w = tempo * Math.sqrt(1 - bounce * bounce), a = this.at - this.to, b = (this.speed + k * a) / w;
      const fade = Math.exp(-k * dt), c = Math.cos(w * dt), s = Math.sin(w * dt);
      this.at = this.to + fade * (a * c + b * s);
      this.speed = fade * ((b * w - a * k) * c - (a * w + b * k) * s);
    }
    get still() { return Math.abs(this.at - this.to) < 0.002 && Math.abs(this.speed) < 0.04; }
  }

  const settings = { grow: 3, lean: 5, speed: 1 };      // px on each side, px at most, 1 is as fast as it should be
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const all = new WeakMap(), held = new Map(), moving = new Set();
  let last = 0;

  const of = (el) => all.get(el) || (all.set(el, { el, press: new Spring(), x: new Spring(), y: new Spring() }), all.get(el));
  const wake = (b) => { if (!moving.size) { last = performance.now(); requestAnimationFrame(frame); } moving.add(b); };

  function down(el, id, e) {
    const b = of(el), box = el.getBoundingClientRect();
    b.box = box; b.from = e && [e.clientX, e.clientY]; b.press.to = 1; held.set(id, b);
    if (e) move(id, e); else { el.style.removeProperty('--finger-x'); el.style.removeProperty('--finger-y'); }
    wake(b);
  }
  function move(id, e) {
    const b = held.get(id); if (!b) return;
    const { x, y, width, height } = b.box, pull = (d) => settings.lean * Math.tanh(d / 90);      // the further, the less willingly
    b.el.style.setProperty('--finger-x', `${(((e.clientX - x) / width) * 100).toFixed(2)}%`); b.el.style.setProperty('--finger-y', `${(((e.clientY - y) / height) * 100).toFixed(2)}%`);
    b.x.to = pull(e.clientX - b.from[0]); b.y.to = pull(e.clientY - b.from[1]); wake(b);
  }
  function up(id) { const b = held.get(id); if (!b) return; held.delete(id); b.press.to = b.x.to = b.y.to = 0; wake(b); }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)) * settings.speed; last = now;
    for (const b of moving) {
      const { el, press, x, y } = b, on = press.to === 1;
      for (const s of [press, x, y]) s.step(dt, on ? 20 : 15, on ? 0.7 : 0.36);      // a firm push, a loose way back
      const rest = press.still && x.still && y.still;
      if (rest) moving.delete(b);
      if (rest && !on) { for (const p of ['translate', 'scale', '--press']) el.style.removeProperty(p); continue; }
      el.style.setProperty('--press', Math.max(0, Math.min(1, press.at)).toFixed(3));
      if (calm.matches) continue;
      // it grows by the same few pixels on each side, long or short; pulled aside it gets longer and by as much lower
      const w = el.offsetWidth, grow = 1 + Math.min(0.25, (settings.grow * 2) / w) * press.at, long = 1 + (1.2 * (Math.abs(x.at) - Math.abs(y.at))) / w;
      el.style.translate = `${x.at.toFixed(2)}px ${y.at.toFixed(2)}px`; el.style.scale = `${(grow * long).toFixed(4)} ${(grow / long).toFixed(4)}`;
    }
    if (moving.size) requestAnimationFrame(frame);
  }

  const button = (e) => { const el = e.target.closest?.('button,.meal,.shop-item,.dish'); return el && !el.disabled && el.getAttribute('aria-disabled') !== 'true' ? el : null; };
  addEventListener('pointerdown', (e) => { const el = !e.button && button(e); if (el) down(el, e.pointerId, e); }, { passive: true });
  addEventListener('pointermove', (e) => move(e.pointerId, e), { passive: true });
  addEventListener('pointerup', (e) => up(e.pointerId)); addEventListener('pointercancel', (e) => up(e.pointerId));
  addEventListener('keydown', (e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) { const el = button(e); if (el && !held.has('key')) down(el, 'key'); } });
  addEventListener('keyup', () => up('key')); addEventListener('blur', () => [...held.keys()].forEach(up));

  window.AppleButtons = settings;
})();
