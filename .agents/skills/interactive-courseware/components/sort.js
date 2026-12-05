/* =========================================================
   组件：sort 排序题
   将打乱的卡片排成正确顺序（支持点击交换、上下按钮、拖拽），适合过程/时间轴检测
   用法：
   <div class="cw-sort" data-component="sort">
     <div class="sr-item">擦拭玻片</div>
     <div class="sr-item">滴加清水</div>
     <div class="sr-item">撕取表皮</div>
     <div class="sr-item">盖片染色</div>
   </div>
   说明：HTML 中按正确顺序编写 .sr-item，组件初始化时会自动打乱
   可选属性：
     data-explain="操作口诀：擦、滴、撕、展、盖、染"  提交正确后显示的解析
   ========================================================= */
CW.init('sort', root => {
  const items = Array.from(root.querySelectorAll(':scope > .sr-item'));
  if (items.length < 2) return;
  const explain = root.dataset.explain || '';

  const head = CW.el('div', 'sr-head');
  const tip = CW.el('span', 'sr-tip', '点击两张卡片可交换顺序（或拖动排序）');
  const btns = CW.el('div', 'sr-actions');
  const checkBtn = CW.el('button', 'cw-btn', '检查顺序'); checkBtn.type = 'button';
  const resetBtn = CW.el('button', 'cw-btn ghost', '重新打乱'); resetBtn.type = 'button';
  btns.append(checkBtn, resetBtn);
  head.append(tip, btns);

  const list = CW.el('div', 'sr-list');
  items.forEach((it, idx) => {
    it.dataset.order = idx;
    const text = it.innerHTML;
    it.innerHTML = `<span class="sr-no"></span><span class="sr-txt">${text}</span><span class="sr-mark"></span>`;
    it.draggable = true;
    list.appendChild(it);
  });
  root.append(head, list);

  let expEl = null;
  if (explain) {
    expEl = CW.el('div', 'sr-explain');
    expEl.textContent = explain;
    expEl.hidden = true;
    root.appendChild(expEl);
  }

  let picked = null, dragging = null, locked = false;

  function renumber() {
    Array.from(list.children).forEach((el, i) => {
      el.querySelector('.sr-no').textContent = i + 1;
    });
  }
  function clearState() {
    Array.from(list.children).forEach(el => el.classList.remove('is-right', 'is-wrong', 'is-picked'));
    picked = null;
    if (expEl) expEl.hidden = true;
  }
  function swap(a, b) {
    if (!a || !b || a === b) return;
    const p = list;
    const aNext = a.nextSibling === b ? a : a.nextSibling;
    p.insertBefore(a, b);
    p.insertBefore(b, aNext);
    renumber();
    CW.play('pop');
  }

  items.forEach(it => {
    it.addEventListener('click', () => {
      if (locked) return;
      clearState();
      if (!picked) { picked = it; it.classList.add('is-picked'); CW.play('pop'); }
      else if (picked === it) { picked = null; }
      else { swap(picked, it); picked = null; }
    });
    it.addEventListener('dragstart', () => { if (locked) return; dragging = it; it.classList.add('is-dragging'); clearState(); });
    it.addEventListener('dragend', () => { it.classList.remove('is-dragging'); dragging = null; });
    it.addEventListener('dragover', e => e.preventDefault());
    it.addEventListener('drop', e => {
      e.preventDefault();
      if (locked || !dragging || dragging === it) return;
      const children = Array.from(list.children);
      if (children.indexOf(dragging) < children.indexOf(it)) list.insertBefore(dragging, it.nextSibling);
      else list.insertBefore(dragging, it);
      renumber();
      CW.play('pop');
    });
  });

  checkBtn.addEventListener('click', () => {
    const cur = Array.from(list.children);
    let okCount = 0;
    cur.forEach((el, i) => {
      const right = Number(el.dataset.order) === i;
      el.classList.toggle('is-right', right);
      el.classList.toggle('is-wrong', !right);
      if (right) okCount++;
    });
    if (okCount === cur.length) {
      locked = true;
      tip.textContent = '🎉 排序完全正确！';
      if (expEl) expEl.hidden = false;
      CW.play('done'); CW.confetti();
    } else {
      tip.textContent = `已有 ${okCount} / ${cur.length} 项位置正确，可继续调整`;
      CW.play('no');
      CW.shake(list);
    }
  });

  function reset() {
    locked = false;
    clearState();
    tip.textContent = '点击两张卡片可交换顺序（或拖动排序）';
    let shuffled = CW.shuffle(items);
    /* 确保初始不会恰好完全排好 */
    if (shuffled.every((el, i) => Number(el.dataset.order) === i)) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
    shuffled.forEach(el => list.appendChild(el));
    renumber();
  }

  resetBtn.addEventListener('click', reset);
  CW.onReset(root, reset);
  reset();
});
