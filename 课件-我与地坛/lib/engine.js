/* =========================================================
   交互课件 · 翻页引擎
   - 等比缩放 1920×1080 舞台
   - 翻页：→ ↓ PageDown 空格 Enter / ← ↑ PageUp Backspace / Home End
   - F 全屏 · G 或 Esc 目录 · B 或 . 黑屏 · R 重置本页交互 · E 开启/退出文字编辑
   - 逐步显现：class="fragment"，可用 data-frag="n" 让多个元素同时出现
   - 组件接口：
       document 事件  deck:enter / deck:leave / deck:reset   detail = { index, slide }
       Deck.registerStepper(slide, { next(){return bool}, prev(){return bool} })
         返回 true 表示组件消费了这次翻页（用于步骤动画等）
   ========================================================= */
(function () {
  'use strict';
  const deck = document.querySelector('.deck');
  if (!deck) return;
  const slides = Array.from(deck.querySelectorAll(':scope > .slide'));
  const W = 1920, H = 1080;
  let cur = -1;
  const steppers = new Map();

  /* ---------- 缩放 ---------- */
  function fit() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    deck.style.setProperty('--scale', s);
  }
  window.addEventListener('resize', fit);
  fit();

  /* ---------- 逐步显现分组 ---------- */
  slides.forEach(sl => {
    const frags = Array.from(sl.querySelectorAll('.fragment'));
    const groups = [];
    let auto = 0;
    const map = new Map();
    frags.forEach(el => {
      let k = el.dataset.frag !== undefined ? Number(el.dataset.frag) : null;
      if (k === null) { k = auto; }
      auto = Math.max(auto, k + 1);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(el);
    });
    Array.from(map.keys()).sort((a, b) => a - b).forEach(k => groups.push(map.get(k)));
    sl._groups = groups;
    sl._step = 0;
  });

  function setStep(sl, n) {
    sl._step = n;
    sl._groups.forEach((g, i) => g.forEach(el => {
      el.classList.toggle('is-visible', i < n);
      el.classList.toggle('is-current', i === n - 1);
    }));
  }

  /* ---------- 界面控件 ---------- */
  const ui = document.createElement('div');
  ui.innerHTML = `
    <div class="deck-progress"><i></i></div>
    <div class="deck-counter"></div>
    <div class="deck-nav">
      <button data-act="prev" title="上一页 ←">‹</button>
      <button data-act="next" title="下一页 →">›</button>
      <button data-act="overview" title="目录 G">☰</button>
      <button data-act="edit" title="编辑文字 E">✎</button>
      <button data-act="fullscreen" title="全屏 F">⛶</button>
    </div>
    <div class="deck-editbar">
      <span>✎ 编辑模式：直接点击页面上的文字即可修改（方向键不会翻页）</span>
      <button data-act="save-html">保存为新 HTML</button>
      <button data-act="edit" class="is-ghost">完成 (E)</button>
    </div>
    <div class="deck-overview"><h2>目录</h2><ol></ol></div>
    <div class="deck-blackout"></div>`;
  while (ui.firstElementChild) deck.appendChild(ui.firstElementChild);
  const bar = deck.querySelector('.deck-progress > i');
  const counter = deck.querySelector('.deck-counter');
  const ovList = deck.querySelector('.deck-overview ol');

  slides.forEach((sl, i) => {
    const li = document.createElement('li');
    const title = sl.dataset.title || (sl.querySelector('h1,h2,h3') || {}).textContent || `第 ${i + 1} 页`;
    li.innerHTML = `<button data-go="${i}"><b>${i + 1}</b><span></span></button>`;
    li.querySelector('span').textContent = title.trim();
    ovList.appendChild(li);
  });

  deck.addEventListener('click', e => {
    const b = e.target.closest('[data-act],[data-go]');
    if (!b) return;
    if (b.dataset.go !== undefined) { toggleOverview(false); go(Number(b.dataset.go)); return; }
    ({
      prev, next,
      overview: () => toggleOverview(),
      fullscreen: toggleFullscreen,
      edit: () => toggleEdit(),
      'save-html': saveHtml,
    })[b.dataset.act]();
  });

  let uiTimer;
  window.addEventListener('mousemove', () => {
    deck.classList.add('show-ui');
    clearTimeout(uiTimer);
    uiTimer = setTimeout(() => deck.classList.remove('show-ui'), 2500);
  });

  /* ---------- 事件 ---------- */
  function emit(name, i) {
    if (i < 0 || !slides[i]) return;
    const detail = { index: i, slide: slides[i] };
    document.dispatchEvent(new CustomEvent(name, { detail }));
    slides[i].dispatchEvent(new CustomEvent(name, { detail }));
  }

  /* ---------- 翻页 ---------- */
  function go(n, opts = {}) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === cur) return;
    const old = cur;
    emit('deck:leave', old);
    slides.forEach((sl, i) => {
      sl.classList.toggle('is-active', i === n);
      sl.classList.toggle('is-past', i < n);
    });
    cur = n;
    setStep(slides[n], opts.toEnd ? slides[n]._groups.length : 0);
    bar.style.width = ((n + 1) / slides.length * 100) + '%';
    counter.textContent = `${n + 1} / ${slides.length}`;
    ovList.querySelectorAll('button').forEach((b, i) => b.classList.toggle('is-current', i === n));
    if (history.replaceState) history.replaceState(null, '', '#/' + (n + 1));
    emit('deck:enter', n);
  }

  function next() {
    const sl = slides[cur];
    const st = steppers.get(sl);
    if (st && st.next && st.next() === true) return;
    if (sl._step < sl._groups.length) { setStep(sl, sl._step + 1); return; }
    go(cur + 1);
  }

  function prev() {
    const sl = slides[cur];
    const st = steppers.get(sl);
    if (st && st.prev && st.prev() === true) return;
    if (sl._step > 0) { setStep(sl, sl._step - 1); return; }
    go(cur - 1, { toEnd: true });
  }

  function toggleOverview(force) {
    deck.classList.toggle('show-overview', force);
  }
  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  }
  function resetSlide() {
    const sl = slides[cur];
    setStep(sl, 0);
    emit('deck:reset', cur);
  }

  /* ---------- 网页直接编辑文字 & 导出新 HTML ---------- */
  const EDIT_SEL = '.slide h1, .slide h2, .slide h3, .slide p, .slide li, .slide .callout, .slide .tag, .slide .subtitle, .slide .meta, .slide .q-label, .slide .q-text, .slide .section-no, .slide .caption';
  /* 在任何组件脚本运行前，先给可编辑文字编号并备份纯净的 deck 源码 */
  deck.querySelectorAll(EDIT_SEL).forEach((el, idx) => { el.dataset.eid = idx; });
  const cleanDeckHtml = deck.innerHTML;
  let editing = false;
  function setEditable(on) {
    editing = on;
    deck.classList.toggle('is-editing', on);
    deck.querySelectorAll(EDIT_SEL).forEach(el => {
      if (on) el.setAttribute('contenteditable', 'true');
      else el.removeAttribute('contenteditable');
    });
  }
  function toggleEdit() { setEditable(!editing); }
  function saveHtml() {
    setEditable(false);
    /* 收集当前所有被修改后的文字，回填到纯净的 cleanDeckHtml 中，保证新文件重新打开时所有组件能正常初始化 */
    const latest = new Map();
    deck.querySelectorAll('[data-eid]').forEach(el => latest.set(el.dataset.eid, el.innerHTML));
    const clone = document.documentElement.cloneNode(true);
    clone.querySelectorAll('.cw-confetti,.cw-toast').forEach(n => n.remove());
    const dk = clone.querySelector('.deck');
    if (dk) {
      dk.classList.remove('is-editing', 'show-ui', 'show-overview', 'blackout');
      dk.innerHTML = cleanDeckHtml;
      dk.querySelectorAll('[data-eid]').forEach(el => {
        if (latest.has(el.dataset.eid)) el.innerHTML = latest.get(el.dataset.eid);
        el.removeAttribute('data-eid');
      });
    }
    const html = '<!DOCTYPE html>\n' + clone.outerHTML;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (document.title || '课件') + '-已编辑.html';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- 键盘 / 翻页笔 ---------- */
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (deck.classList.contains('blackout') && !['b', 'B', '.'].includes(k)) { deck.classList.remove('blackout'); e.preventDefault(); return; }
    if (deck.classList.contains('show-overview') && k === 'Escape') { toggleOverview(false); return; }
    switch (k) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ':
        e.preventDefault(); next(); break;
      case 'Enter':
        if (t && t.tagName === 'BUTTON') return;
        e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
        e.preventDefault(); prev(); break;
      case 'Home': go(0); break;
      case 'End': go(slides.length - 1); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case 'g': case 'G': case 'Escape': toggleOverview(); break;
      case 'b': case 'B': case '.': deck.classList.toggle('blackout'); break;
      case 'r': case 'R': resetSlide(); break;
      case 'e': case 'E': toggleEdit(); break;
    }
  });

  /* ---------- 触摸滑动（交互组件内不触发） ---------- */
  let tx = null, ty = null;
  deck.addEventListener('touchstart', e => {
    if (e.target.closest('[data-component]')) { tx = null; return; }
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  deck.addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    tx = null;
  });

  /* ---------- 对外接口 ---------- */
  window.Deck = {
    next, prev, go, resetSlide,
    get index() { return cur; },
    slides,
    scale: () => Number(getComputedStyle(deck).getPropertyValue('--scale')) || 1,
    registerStepper(slide, handler) { steppers.set(slide, handler); },
  };

  /* ---------- 启动 ---------- */
  const m = location.hash.match(/^#\/(\d+)/);
  // 等组件脚本注册完成后再进入首页
  window.addEventListener('DOMContentLoaded', () => go(m ? Number(m[1]) - 1 : 0));
  if (document.readyState !== 'loading') setTimeout(() => { if (cur < 0) go(m ? Number(m[1]) - 1 : 0); });
})();
