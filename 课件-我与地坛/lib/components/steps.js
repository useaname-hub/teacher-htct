/* =========================================================
   组件：steps 步骤动画 / 时间轴
   把一个过程拆成若干阶段，用时间轴切换；适合分裂、循环、实验步骤等过程类知识
   用法：
   <div class="cw-steps" data-component="steps" style="height:720px">
     <div class="step" data-label="间期"> 任意内容（图片、文字、cols 栅格等） </div>
     <div class="step" data-label="前期"> …… </div>
   </div>
   可选属性：
     data-nav="top|bottom"   时间轴位置，默认 top
     data-autoplay="3000"    显示"播放"按钮，自动播放间隔（毫秒）
     data-stepper="off"      默认 → / 翻页笔 先逐步推进，走完最后一步再翻页；off 则关闭
   ========================================================= */
CW.init('steps', root => {
  const steps = Array.from(root.querySelectorAll(':scope > .step'));
  if (!steps.length) return;
  const view = CW.el('div', 'st-view');
  steps.forEach(s => view.appendChild(s));

  const nav = CW.el('div', 'st-nav');
  const track = CW.el('div', 'st-track', '<i></i>');
  nav.appendChild(track);
  const btns = steps.map((s, i) => {
    const b = CW.el('button', 'st-btn');
    b.type = 'button';
    b.innerHTML = `<i>${i + 1}</i><span></span>`;
    b.querySelector('span').textContent = s.dataset.label || `第 ${i + 1} 步`;
    b.addEventListener('click', () => { stop(); show(i); });
    nav.appendChild(b);
    return b;
  });
  nav.style.setProperty('--n', steps.length);

  if (root.dataset.nav === 'bottom') root.append(view, nav); else root.append(nav, view);

  let cur = -1, timer = null;
  let playBtn = null;
  if (root.dataset.autoplay) {
    playBtn = CW.el('button', 'cw-btn ghost st-play', '▶ 播放');
    playBtn.type = 'button';
    playBtn.addEventListener('click', () => (timer ? stop() : play()));
    root.appendChild(playBtn);
  }

  function show(i) {
    i = Math.max(0, Math.min(steps.length - 1, i));
    if (i === cur) return;
    const dir = i > cur ? 1 : -1;
    cur = i;
    steps.forEach((s, j) => {
      s.classList.toggle('is-active', j === i);
      s.style.setProperty('--dir', dir);
    });
    btns.forEach((b, j) => {
      b.classList.toggle('is-current', j === i);
      b.classList.toggle('is-done', j < i);
    });
    track.firstElementChild.style.width = steps.length > 1 ? (i / (steps.length - 1) * 100) + '%' : '100%';
  }
  function play() {
    if (cur >= steps.length - 1) show(0);
    playBtn.textContent = '❚❚ 暂停';
    timer = setInterval(() => {
      if (cur >= steps.length - 1) { stop(); return; }
      show(cur + 1);
    }, Number(root.dataset.autoplay) || 3000);
  }
  function stop() {
    if (!timer) return;
    clearInterval(timer); timer = null;
    if (playBtn) playBtn.textContent = '▶ 播放';
  }

  show(0);
  CW.stepper(root, {
    next() { stop(); if (cur < steps.length - 1) { show(cur + 1); return true; } return false; },
    prev() { stop(); if (cur > 0) { show(cur - 1); return true; } return false; },
  }, true);
  CW.onReset(root, () => { stop(); cur = -1; show(0); });
  document.addEventListener('deck:leave', e => { if (e.detail.slide === root.closest('.slide')) stop(); });
});
