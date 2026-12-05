/* =========================================================
   组件：hotspot 热区标注
   在图片上放置可点击的圆点：探索模式显示名称与说明；找一找模式用于检测
   用法：
   <div class="cw-hotspot" data-component="hotspot" style="height:760px">
     <div class="hs-stage">
       <img src="assets/plant-cell.png" alt="">
       <button class="hs-point" style="left:32%; top:40%"
               data-title="细胞核" data-desc="含有遗传物质，控制细胞的生命活动"></button>
       ……
     </div>
   </div>
   可选属性（写在 .cw-hotspot 上）：
     data-mode="explore|find"  explore 探索（默认）| find 找一找（依次提问，点对得分）
     data-intro="提示语"        说明面板初始文字
     data-numbers="off"         圆点不显示序号
     data-panel="none"          不显示右侧说明面板（说明以气泡显示在圆点旁）
     data-stepper               开启后，→ / 翻页笔 按顺序打开下一个圆点（仅探索模式）
   圆点可选属性：data-img="assets/xx.png"（说明面板配图）
   定位辅助：按住 Shift 点击图片任意位置，会显示并复制该点的 left/top 百分比
   ========================================================= */
CW.init('hotspot', root => {
  const mode = root.dataset.mode || 'explore';
  const stageWrap = CW.el('div', 'hs-wrap');
  const stage = root.querySelector('.hs-stage');
  const img = stage.querySelector('img');
  stage.parentNode.insertBefore(stageWrap, stage);
  stageWrap.appendChild(stage);
  const pts = Array.from(stage.querySelectorAll('.hs-point'));
  const noPanel = root.dataset.panel === 'none';
  if (noPanel) root.classList.add('no-panel');

  /* 让舞台与图片同比例，保证百分比坐标准确 */
  function fitStage() {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    if (!iw || !ih) return;
    const cw = stageWrap.clientWidth, ch = stageWrap.clientHeight;
    const s = Math.min(cw / iw, ch / ih);
    stage.style.width = iw * s + 'px';
    stage.style.height = ih * s + 'px';
  }
  if (img.complete) fitStage(); else img.addEventListener('load', fitStage);
  CW.onEnter(root, fitStage);

  pts.forEach((p, i) => {
    p.type = 'button';
    const num = root.dataset.numbers === 'off' ? '' : i + 1;
    p.innerHTML = `<span class="hs-dot">${num}</span><span class="hs-label"></span>`;
    p.querySelector('.hs-label').textContent = p.dataset.title || '';
    if (noPanel && p.dataset.desc) {
      const tip = CW.el('span', 'hs-tip');
      tip.textContent = p.dataset.desc;
      p.appendChild(tip);
    }
    p.addEventListener('click', e => { e.stopPropagation(); mode === 'find' ? guess(i) : select(i); });
  });

  /* 说明面板 */
  const panel = CW.el('aside', 'hs-panel');
  const intro = root.dataset.intro || (mode === 'find' ? '根据提示，在图中找到对应的结构' : '点击图中的圆点，认识各个结构');
  panel.innerHTML = `<div class="hs-body"></div><div class="hs-foot"><span class="hs-progress"></span></div>`;
  const body = panel.querySelector('.hs-body');
  const prog = panel.querySelector('.hs-progress');
  if (!noPanel || mode === 'find') root.appendChild(panel);
  if (noPanel && mode === 'find') root.classList.remove('no-panel');

  /* ---------- 探索模式 ---------- */
  const visited = new Set();
  let active = -1;
  function select(i) {
    active = i;
    pts.forEach((p, j) => p.classList.toggle('is-active', j === i));
    const p = pts[i];
    const first = !visited.has(i);
    visited.add(i);
    p.classList.add('is-visited');
    body.innerHTML = '';
    const h = CW.el('h3', 'hs-title'); h.textContent = p.dataset.title || '';
    const d = CW.el('p', 'hs-desc'); d.textContent = p.dataset.desc || '';
    body.append(h, d);
    if (p.dataset.img) { const im = CW.el('img', 'hs-img'); im.src = p.dataset.img; body.appendChild(im); }
    body.classList.remove('is-in'); void body.offsetWidth; body.classList.add('is-in');
    CW.play('pop');
    updateProgress();
    if (first && visited.size === pts.length) { setTimeout(() => CW.play('done'), 250); }
  }

  /* ---------- 找一找模式 ---------- */
  let queue = [], qi = 0;
  function startFind() {
    queue = CW.shuffle(pts.map((_, i) => i)); qi = 0;
    pts.forEach(p => p.classList.remove('is-found'));
    root.classList.add('is-find');
    ask();
  }
  function ask() {
    body.innerHTML = '';
    if (qi >= queue.length) {
      body.innerHTML = `<p class="hs-ask">🎉 全部找到了！</p>`;
      CW.play('done'); CW.confetti();
    } else {
      const a = CW.el('p', 'hs-ask');
      a.innerHTML = '请找出：<b></b>';
      a.querySelector('b').textContent = pts[queue[qi]].dataset.title;
      body.appendChild(a);
    }
    body.classList.remove('is-in'); void body.offsetWidth; body.classList.add('is-in');
    prog.textContent = `${Math.min(qi, queue.length)} / ${queue.length}`;
  }
  function guess(i) {
    if (qi >= queue.length || pts[i].classList.contains('is-found')) return;
    if (i === queue[qi]) {
      pts[i].classList.add('is-found');
      CW.play('ok'); qi++; setTimeout(ask, 500);
    } else {
      CW.play('no'); CW.shake(pts[i]);
    }
  }

  function updateProgress() {
    prog.textContent = `已探索 ${visited.size} / ${pts.length}`;
  }
  function reset() {
    visited.clear(); active = -1;
    pts.forEach(p => p.classList.remove('is-active', 'is-visited', 'is-found'));
    if (mode === 'find') { startFind(); return; }
    body.innerHTML = `<p class="hs-intro"></p>`;
    body.querySelector('.hs-intro').textContent = intro;
    updateProgress();
  }
  if (mode === 'find') {
    body.innerHTML = `<p class="hs-intro"></p>`;
    body.querySelector('.hs-intro').textContent = intro;
    queue = CW.shuffle(pts.map((_, i) => i));
    setTimeout(startFind, 0);
  } else reset();

  CW.stepper(root, {
    next() {
      if (mode !== 'explore') return false;
      const n = pts.findIndex((_, j) => !visited.has(j));
      if (n < 0) return false;
      select(n); return true;
    },
    prev() { return false; },
  }, false);
  CW.onReset(root, reset);

  /* ---------- 定位辅助：Shift + 点击 ---------- */
  stage.addEventListener('click', e => {
    if (!e.shiftKey) return;
    const r = stage.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width * 100).toFixed(1);
    const y = ((e.clientY - r.top) / r.height * 100).toFixed(1);
    const txt = `left:${x}%; top:${y}%`;
    if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
    const t = CW.el('div', 'cw-toast'); t.textContent = `坐标 ${txt}（已复制）`;
    document.querySelector('.deck').appendChild(t);
    setTimeout(() => t.remove(), 2200);
    console.log('[hotspot]', txt);
  });
});
