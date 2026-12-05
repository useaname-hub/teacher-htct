/* =========================================================
   组件公共库 CW：音效、彩带、重置、初始化、翻页接管
   所有组件都依赖本文件，须在 engine.js 之后、各组件之前引入
   ========================================================= */
window.CW = (function () {
  'use strict';

  /* ---------- 音效（WebAudio 合成，无需音频文件） ---------- */
  let ctx = null;
  function tone(freqs, dur, type, gain) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = ctx.currentTime;
      freqs.forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.value = f;
        const t = t0 + i * dur;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
        o.connect(g).connect(ctx.destination);
        o.start(t); o.stop(t + dur + 0.15);
      });
    } catch (e) { /* 浏览器不支持时静默 */ }
  }
  const sounds = {
    ok:   () => tone([660, 990], 0.11, 'sine', 0.2),
    no:   () => tone([200, 160], 0.14, 'triangle', 0.18),
    pop:  () => tone([520], 0.08, 'sine', 0.15),
    done: () => tone([523, 659, 784, 1047], 0.1, 'sine', 0.2),
  };
  function play(name) {
    if (document.body.dataset.sound === 'off') return;
    sounds[name] && sounds[name]();
  }

  /* ---------- 彩带庆祝 ---------- */
  function confetti() {
    const deck = document.querySelector('.deck');
    if (!deck) return;
    const cv = document.createElement('canvas');
    cv.width = 1920; cv.height = 1080; cv.className = 'cw-confetti';
    deck.appendChild(cv);
    const c = cv.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const colors = ['--c-primary', '--c-accent', '--c-correct', '--c-primary-soft']
      .map(v => css.getPropertyValue(v).trim()).filter(Boolean).concat(['#ffffff']);
    const ps = Array.from({ length: 160 }, () => ({
      x: 960 + (Math.random() - .5) * 400, y: 1080,
      vx: (Math.random() - .5) * 26, vy: -(22 + Math.random() * 18),
      r: 8 + Math.random() * 10, a: Math.random() * 6.28, va: (Math.random() - .5) * .3,
      col: colors[Math.floor(Math.random() * colors.length)],
    }));
    const t0 = performance.now();
    (function frame(t) {
      c.clearRect(0, 0, 1920, 1080);
      ps.forEach(p => {
        p.vy += .7; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        c.save(); c.translate(p.x, p.y); c.rotate(p.a);
        c.fillStyle = p.col; c.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); c.restore();
      });
      if (t - t0 < 2600) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  /* ---------- 工具 ---------- */
  function init(name, fn) {
    const run = () => document.querySelectorAll(`[data-component="${name}"]`).forEach(el => {
      if (el._cwInit) return;
      el._cwInit = true;
      try { fn(el); } catch (e) { console.error(`[${name}] 初始化失败`, e, el); }
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
  }
  function onReset(root, fn) {
    const slide = root.closest('.slide');
    document.addEventListener('deck:reset', e => { if (e.detail.slide === slide) fn(); });
  }
  function onEnter(root, fn) {
    const slide = root.closest('.slide');
    document.addEventListener('deck:enter', e => { if (e.detail.slide === slide) fn(); });
  }
  /** 接管翻页笔/方向键。defaultOn=true 的组件可用 data-stepper="off" 关闭；否则需 data-stepper 开启 */
  function stepper(root, handler, defaultOn) {
    const v = root.dataset.stepper;
    const on = defaultOn ? v !== 'off' : (v !== undefined && v !== 'off');
    if (on && window.Deck) window.Deck.registerStepper(root.closest('.slide'), handler);
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function shake(el) {
    el.classList.remove('cw-shake'); void el.offsetWidth; el.classList.add('cw-shake');
  }
  function scale() { return window.Deck ? window.Deck.scale() : 1; }
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  return { play, confetti, init, onReset, onEnter, stepper, shuffle, shake, scale, el };
})();
