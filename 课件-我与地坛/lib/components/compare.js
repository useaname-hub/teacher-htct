/* =========================================================
   组件：compare 双图对比滑块
   左右拖动竖线对比两张图（如：课本简图 vs 3D 渲染/真实显微图、实验前后）
   用法：
   <div class="cw-compare" data-component="compare" data-left="课本简图" data-right="显微实拍" style="height:680px">
     <img src="assets/before.png" alt="左图">
     <img src="assets/after.png" alt="右图">
   </div>
   可选属性：
     data-left / data-right   左右角标文字
     data-start="50"          初始分割线位置（0–100，默认 50）
   ========================================================= */
CW.init('compare', root => {
  const imgs = Array.from(root.querySelectorAll('img'));
  if (imgs.length < 2) return;
  const imgL = imgs[0], imgR = imgs[1];
  imgL.classList.add('cp-img', 'cp-img-left');
  imgR.classList.add('cp-img', 'cp-img-right');
  imgL.draggable = imgR.draggable = false;

  const start = Number(root.dataset.start ?? 50);

  /* 角标 */
  if (root.dataset.left) {
    const tL = CW.el('span', 'cp-tag cp-tag-l');
    tL.textContent = root.dataset.left;
    root.appendChild(tL);
  }
  if (root.dataset.right) {
    const tR = CW.el('span', 'cp-tag cp-tag-r');
    tR.textContent = root.dataset.right;
    root.appendChild(tR);
  }

  /* 拖动分割线与手柄 */
  const bar = CW.el('div', 'cp-bar', '<span class="cp-handle">‹ ›</span>');
  root.appendChild(bar);

  function setPos(pct) {
    pct = Math.max(0, Math.min(100, pct));
    imgL.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    bar.style.left = pct + '%';
  }
  function clientToPct(clientX) {
    const r = root.getBoundingClientRect();
    return ((clientX - r.left) / r.width) * 100;
  }

  let dragging = false;
  root.addEventListener('pointerdown', e => {
    dragging = true;
    root.classList.add('is-dragging');
    root.setPointerCapture && root.setPointerCapture(e.pointerId);
    setPos(clientToPct(e.clientX));
  });
  root.addEventListener('pointermove', e => {
    if (!dragging) return;
    setPos(clientToPct(e.clientX));
  });
  const endDrag = () => {
    dragging = false;
    root.classList.remove('is-dragging');
  };
  root.addEventListener('pointerup', endDrag);
  root.addEventListener('pointercancel', endDrag);

  setPos(start);
  CW.onReset(root, () => setPos(start));
});
