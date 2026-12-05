/* =========================================================
   组件：book 课本翻页（真 3D 书盒 + 3D 桌面摇臂三段式镜头）
   用法：
   <div class="cw-book" data-component="book" data-cover="地坛生灵手札" data-paper="vintage">
     <div class="bk-page"><h3>第一页标题</h3><p>内容……</p></div>
     <div class="bk-page"><h3>第二页标题</h3><p>内容……</p></div>
     <div class="bk-page"><h3>第三页标题</h3><p>内容……</p></div>
     <div class="bk-page"><h3>第四页标题</h3><p>内容……</p></div>
   </div>
   可选属性：
     data-cover="书名"        开启真 3D 硬壳旧书与桌面三段式镜头（底部仰视 → 俯视封面 → 翻开阅读）
     data-paper="vintage"     泛黄做旧纸张质感
     data-stepper="off"       默认 → / 翻页笔 先逐次翻动书页，翻完再切换幻灯片；off 则关闭
   ========================================================= */
CW.init('book', root => {
  const rawPages = Array.from(root.querySelectorAll(':scope > .bk-page'));
  if (rawPages.length < 2) return;

  /* 补齐为偶数页，保证双页对称 */
  if (rawPages.length % 2 === 1) {
    const blank = CW.el('div', 'bk-page is-blank', '<p class="bk-end">— 本节完 —</p>');
    rawPages.push(blank);
  }

  /* 给每页加上左下/右下页码 */
  rawPages.forEach((p, idx) => {
    const num = CW.el('span', 'bk-pnum', `${idx + 1}`);
    p.appendChild(num);
  });

  const hasCover = root.dataset.cover !== undefined;
  if (hasCover) root.classList.add('has-cover');
  if (root.dataset.paper === 'vintage') root.classList.add('is-vintage');

  /* 外层透视视口（固定 perspective，保证 3D 镜头插值丝滑无跳变） */
  const viewport = CW.el('div', 'bk-viewport');
  const world = CW.el('div', 'bk-world');

  /* 3D 木质书桌平面（与书本同处一个 3D 世界，随视角一起从平视转俯视） */
  const table = CW.el('div', 'bk-table');
  world.appendChild(table);

  /* 昏黄微尘粒子层 */
  const dustCanvas = CW.el('canvas', 'bk-dust');
  dustCanvas.width = 1560; dustCanvas.height = 660;

  /* 书本主体容器 */
  const stage = CW.el('div', 'bk-stage');

  /* 右侧硬壳封底 + 3D 书芯厚度三切面（下端书底、右侧书口、左侧书脊） */
  const rightBlock = CW.el('div', 'bk-block-right');
  const backBoard = CW.el('div', 'bk-board bk-board-right');
  const edgeBottom = CW.el('div', 'bk-edge-bottom');
  const edgeRight = CW.el('div', 'bk-edge-right');
  const spineWall = CW.el('div', 'bk-spine-wall');
  /* 右侧最底层放最后一页 */
  const rightLast = CW.el('div', 'bk-base-page bk-base-right');
  rightLast.appendChild(rawPages[rawPages.length - 1]);
  rightBlock.append(backBoard, rightLast, edgeBottom, edgeRight, spineWall);
  stage.appendChild(rightBlock);

  /* 左侧封底（翻开封面后承托左页） */
  const leftBoard = CW.el('div', 'bk-board bk-board-left');
  stage.appendChild(leftBoard);

  let coverSheet = null;
  if (hasCover) {
    /* 硬壳封面：正面是深棕烫金封皮，背面是第 1 页 */
    coverSheet = CW.el('div', 'bk-sheet bk-cover-sheet');
    const cFront = CW.el('div', 'bk-face bk-front bk-cover-front');
    cFront.innerHTML = `
      <div class="bk-cover-frame">
        <span class="bk-cover-tag">手札 · 典藏</span>
        <h3 class="bk-cover-title"></h3>
        <i class="bk-cover-ornament"></i>
      </div>`;
    cFront.querySelector('.bk-cover-title').textContent = root.dataset.cover || '课堂手札';
    const cBack = CW.el('div', 'bk-face bk-back');
    cBack.appendChild(rawPages[0]);
    coverSheet.append(cFront, cBack);
  } else {
    const leftFirst = CW.el('div', 'bk-base-page bk-base-left');
    leftFirst.appendChild(rawPages[0]);
    stage.appendChild(leftFirst);
  }

  /* 中间可翻转的内页纸张：纸张 k 正面放 rawPages[2k+1]，背面放 rawPages[2k+2] */
  const sheets = [];
  for (let i = 1; i < rawPages.length - 1; i += 2) {
    const sheet = CW.el('div', 'bk-sheet bk-inner-sheet');
    const front = CW.el('div', 'bk-face bk-front');
    const back = CW.el('div', 'bk-face bk-back');
    front.appendChild(rawPages[i]);
    back.appendChild(rawPages[i + 1]);
    sheet.append(front, back);
    sheets.push(sheet);
    stage.appendChild(sheet);
  }

  if (coverSheet) stage.appendChild(coverSheet);
  const spineShadow = CW.el('div', 'bk-spine');
  stage.appendChild(spineShadow);

  world.appendChild(stage);
  viewport.append(world, dustCanvas);
  root.appendChild(viewport);

  /* 底部控制栏 */
  const foot = CW.el('div', 'bk-foot');
  const prevBtn = CW.el('button', 'cw-btn ghost', '← 上一页');
  prevBtn.type = 'button';
  const info = CW.el('span', 'bk-info');
  const nextBtn = CW.el('button', 'cw-btn', '下一页 →');
  nextBtn.type = 'button';
  foot.append(prevBtn, info, nextBtn);
  root.appendChild(foot);

  let cur = 0; // 已翻过去的内页张数（0 .. sheets.length）
  const total = sheets.length;
  let opened = !hasCover;

  /* 利用真实 Z 轴高度排布每一张纸，彻底杜绝穿模，保证每一页都有真实 3D 翻书弧度 */
  function updateStackZ() {
    const baseTopZ = 39; // 右侧书芯顶面高度
    sheets.forEach((s, i) => {
      const flipped = i < cur;
      s.classList.toggle('is-flipped', flipped);
      const z = flipped ? (35 + i * 1.2) : (baseTopZ - i * 1.2);
      s.style.setProperty('--z', `${z}px`);
    });
    if (coverSheet) {
      coverSheet.classList.toggle('is-flipped', opened);
      coverSheet.style.setProperty('--z', opened ? '33px' : '43px');
    }
  }

  function render(playSound) {
    updateStackZ();
    const leftNo = cur * 2 + 1;
    const rightNo = cur * 2 + 2;
    info.textContent = `第 ${leftNo}–${rightNo} 页 / 共 ${rawPages.length} 页`;
    prevBtn.disabled = !opened || cur === 0;
    nextBtn.disabled = !opened || cur === total;
    if (playSound) CW.play('pop');
  }

  function flipNext() {
    if (!opened) return false;
    if (cur >= total) return false;
    cur++; render(true); return true;
  }
  function flipPrev() {
    if (!opened) return false;
    if (cur <= 0) return false;
    cur--; render(true); return true;
  }

  prevBtn.addEventListener('click', flipPrev);
  nextBtn.addEventListener('click', flipNext);
  stage.addEventListener('click', e => {
    if (!opened) return;
    const r = stage.getBoundingClientRect();
    if (e.clientX - r.left > r.width / 2) flipNext(); else flipPrev();
  });

  /* 昏黄微尘粒子动画 */
  let dustRaf = null;
  function startDust() {
    cancelAnimationFrame(dustRaf);
    const ctx = dustCanvas.getContext('2d');
    const W = dustCanvas.width, H = dustCanvas.height;
    const ps = Array.from({ length: 48 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: 1.2 + Math.random() * 2.8,
      vx: (Math.random() - .35) * .38, vy: -(0.12 + Math.random() * .36),
      a: .22 + Math.random() * .55, ph: Math.random() * 6.28,
    }));
    function tick(t) {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.x = (p.x + p.vx + W) % W;
        p.y = (p.y + p.vy + H) % H;
        const alpha = p.a * (.55 + .45 * Math.sin(t * .0022 + p.ph));
        ctx.fillStyle = `rgba(255, 222, 150, ${alpha.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      });
      dustRaf = requestAnimationFrame(tick);
    }
    dustRaf = requestAnimationFrame(tick);
  }

  /* 三段式镜头调度：
     阶段 1 (0 ~ 1.3s)：书本平放桌面，从书本底部极低角度仰视（看清书底厚叠纸页与木桌透视）
     阶段 2 (1.3s ~ 2.9s)：摇臂镜头升起转为书本正上方俯视（合书状态，看清竖版封面）
     阶段 3 (2.9s ~ 4.2s)：掀开硬壳封面并居中摊开，进入翻书视角 */
  let t1 = null, t2 = null;
  function playArrive() {
    clearTimeout(t1); clearTimeout(t2);
    cur = 0;
    startDust();
    if (!hasCover) {
      opened = true;
      world.className = 'bk-world is-open';
      render(false);
      return;
    }
    opened = false;
    world.classList.add('no-anim');
    world.classList.remove('is-top', 'is-open');
    if (coverSheet) coverSheet.classList.add('no-anim');
    render(false);
    void world.offsetWidth;
    world.classList.remove('no-anim');
    if (coverSheet) coverSheet.classList.remove('no-anim');

    /* 1.3s 后：从书底仰视平滑抬起为正面俯视（封面仍合上） */
    t1 = setTimeout(() => {
      world.classList.add('is-top');
    }, 1300);

    /* 2.9s 后：俯视状态下掀开硬壳封面，书本右移居中进入翻书阅读视角 */
    t2 = setTimeout(() => {
      opened = true;
      world.classList.add('is-open');
      render(true);
    }, 2900);
  }

  CW.onEnter(root, playArrive);
  document.addEventListener('deck:leave', e => {
    if (e.detail.slide === root.closest('.slide')) cancelAnimationFrame(dustRaf);
  });
  setTimeout(playArrive, 50);

  CW.stepper(root, {
    next() {
      /* 如果三段式开场还没播完，按一下直接快进到摊开第 1–2 页，避免老师赶时间干等 */
      if (!opened) {
        clearTimeout(t1); clearTimeout(t2);
        opened = true;
        world.classList.add('is-top', 'is-open');
        render(true);
        return true;
      }
      return flipNext();
    },
    prev() { return flipPrev(); },
  }, true);
  CW.onReset(root, playArrive);
});
