/* =========================================================
   组件：tools 课堂小工具（倒计时器 timer / 随机点名 picker）
   用法 1（倒计时器）：
   <div class="cw-tools" data-component="tools" data-type="timer" data-seconds="180"></div>
   用法 2（随机点名）：
   <div class="cw-tools" data-component="tools" data-type="picker" data-names="张三,李四,王五,赵六"></div>
   ========================================================= */
CW.init('tools', root => {
  const type = root.dataset.type || 'timer';

  if (type === 'timer') {
    const defSec = Number(root.dataset.seconds || 120);
    let left = defSec, timer = null;
    root.innerHTML = `
      <div class="tl-box">
        <div class="tl-presets">
          <button type="button" class="cw-btn ghost" data-sec="60">1 分钟</button>
          <button type="button" class="cw-btn ghost" data-sec="180">3 分钟</button>
          <button type="button" class="cw-btn ghost" data-sec="300">5 分钟</button>
        </div>
        <div class="tl-clock"></div>
        <div class="tl-btns">
          <button type="button" class="cw-btn tl-toggle">▶ 开始计时</button>
          <button type="button" class="cw-btn ghost tl-reset">重置</button>
        </div>
      </div>`;
    const clock = root.querySelector('.tl-clock');
    const toggle = root.querySelector('.tl-toggle');

    function fmt(s) {
      const m = String(Math.floor(s / 60)).padStart(2, '0');
      const sec = String(s % 60).padStart(2, '0');
      return `${m}:${sec}`;
    }
    function render() {
      clock.textContent = fmt(left);
      clock.classList.toggle('is-warn', left > 0 && left <= 10);
      clock.classList.toggle('is-done', left === 0);
    }
    function stop() { clearInterval(timer); timer = null; toggle.textContent = '▶ 继续'; }
    function start() {
      if (left <= 0) left = defSec;
      toggle.textContent = '❚❚ 暂停';
      timer = setInterval(() => {
        left--;
        render();
        if (left <= 0) { stop(); toggle.textContent = '▶ 再来一次'; CW.play('done'); CW.confetti(); }
      }, 1000);
    }
    toggle.addEventListener('click', () => (timer ? stop() : start()));
    root.querySelector('.tl-reset').addEventListener('click', () => {
      stop(); toggle.textContent = '▶ 开始计时'; left = defSec; render();
    });
    root.querySelectorAll('[data-sec]').forEach(b => b.addEventListener('click', () => {
      stop(); toggle.textContent = '▶ 开始计时'; left = Number(b.dataset.sec); render();
    }));
    CW.onReset(root, () => { stop(); toggle.textContent = '▶ 开始计时'; left = defSec; render(); });
    document.addEventListener('deck:leave', e => { if (e.detail.slide === root.closest('.slide')) stop(); });
    render();
    return;
  }

  /* ---------- 随机点名 ---------- */
  const rawNames = (root.dataset.names || '1号同学,2号同学,3号同学,4号同学,5号同学,6号同学').split(/[,，\n]+/).map(s => s.trim()).filter(Boolean);
  root.innerHTML = `
    <div class="tl-box">
      <div class="tl-name-card">准备抽选</div>
      <div class="tl-btns">
        <button type="button" class="cw-btn tl-pick">🎲 随机点名</button>
      </div>
      <p class="small">共 ${rawNames.length} 位候选，抽中后本轮不重复</p>
    </div>`;
  const card = root.querySelector('.tl-name-card');
  const pickBtn = root.querySelector('.tl-pick');
  let pool = rawNames.slice(), rolling = false;

  pickBtn.addEventListener('click', () => {
    if (rolling || !rawNames.length) return;
    if (!pool.length) pool = rawNames.slice();
    rolling = true;
    card.classList.remove('is-picked');
    let count = 0;
    const iv = setInterval(() => {
      card.textContent = rawNames[Math.floor(Math.random() * rawNames.length)];
      CW.play('pop');
      count++;
      if (count >= 16) {
        clearInterval(iv);
        const idx = Math.floor(Math.random() * pool.length);
        const winner = pool.splice(idx, 1)[0];
        card.textContent = winner;
        card.classList.add('is-picked');
        CW.play('done');
        rolling = false;
      }
    }, 65);
  });
  CW.onReset(root, () => { pool = rawNames.slice(); card.textContent = '准备抽选'; card.classList.remove('is-picked'); });
});
