/* =========================================================
   组件：reveal 逐块揭示（悬念揭示）
   一张图被色块覆盖，点击色块逐块揭开；适合导入环节制造悬念
   用法：
   <div class="cw-reveal" data-component="reveal" data-grid="3x4" style="height:640px">
     <img src="assets/mystery.png" alt="">
   </div>
   可选属性：
     data-grid="行x列"        默认 3x4
     data-labels="线索1,线索2"  色块上的文字（默认显示序号；填 none 则不显示）
     data-order="random"      翻页笔逐块揭开时的顺序：seq（默认）| random
     data-stepper             开启后，→ / 翻页笔 逐块揭开
   ========================================================= */
CW.init('reveal', root => {
  const [rows, cols] = (root.dataset.grid || '3x4').split(/[x×*]/).map(Number);
  const labelsAttr = root.dataset.labels || '';
  const labels = labelsAttr === 'none' ? null : labelsAttr.split(/[,，]/).map(s => s.trim()).filter(Boolean);

  const cover = CW.el('div', 'rv-cover');
  cover.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
  cover.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  const tiles = [];
  for (let i = 0; i < rows * cols; i++) {
    const t = CW.el('button', 'rv-tile');
    t.type = 'button';
    t.textContent = labels === null ? '' : (labels[i] || (labels.length ? '' : i + 1));
    t.style.setProperty('--d', `${(i % cols + Math.floor(i / cols)) * 40}ms`);
    t.addEventListener('click', () => open(t, true));
    cover.appendChild(t);
    tiles.push(t);
  }
  root.appendChild(cover);

  const allBtn = CW.el('button', 'cw-btn ghost rv-all', '全部揭开');
  allBtn.type = 'button';
  allBtn.addEventListener('click', () => { tiles.forEach(t => open(t, false)); CW.play('done'); });
  root.appendChild(allBtn);

  function open(t, sound) {
    if (t.classList.contains('is-open')) return;
    t.classList.add('is-open');
    if (sound) CW.play('pop');
    if (tiles.every(x => x.classList.contains('is-open'))) {
      root.classList.add('is-done');
      allBtn.hidden = true;
    }
  }
  function reset() {
    tiles.forEach(t => t.classList.remove('is-open'));
    root.classList.remove('is-done');
    allBtn.hidden = false;
  }

  CW.stepper(root, {
    next() {
      const rest = tiles.filter(t => !t.classList.contains('is-open'));
      if (!rest.length) return false;
      open(root.dataset.order === 'random' ? rest[Math.floor(Math.random() * rest.length)] : rest[0], true);
      return true;
    },
    prev() { return false; },
  }, false);
  CW.onReset(root, reset);
});
