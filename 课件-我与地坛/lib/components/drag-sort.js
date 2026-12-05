/* =========================================================
   组件：drag-sort 拖拽分类 / 配对
   支持鼠标拖拽，也支持"点击卡片 → 点击目标区"（适合触控板/大屏）
   用法：
   <div class="cw-drag-sort" data-component="drag-sort">
     <div class="ds-pool">
       <button class="ds-item" data-group="plant">细胞壁</button>
       <button class="ds-item" data-group="both">细胞核</button>
       <button class="ds-item" data-group="plant">叶绿体</button>
     </div>
     <div class="ds-zones">
       <div class="ds-zone" data-group="plant"><h3>植物细胞特有</h3></div>
       <div class="ds-zone" data-group="both"><h3>动植物细胞共有</h3></div>
     </div>
   </div>
   可选属性（写在 .cw-drag-sort 上）：
     data-check="instant|submit"  instant 放入即判对错（默认）| submit 全部放完点按钮检查
     data-shuffle="off"           不打乱待选卡片顺序（默认自动打乱）
   ========================================================= */
CW.init('drag-sort', root => {
  const pool = root.querySelector('.ds-pool');
  const zones = Array.from(root.querySelectorAll('.ds-zone'));
  const items = Array.from(pool.querySelectorAll('.ds-item'));
  if (!pool || !zones.length || !items.length) return;

  const checkMode = root.dataset.check || 'instant';
  const doShuffle = root.dataset.shuffle !== 'off';

  /* 为每个目标区准备放置容器 */
  const lists = new Map();
  zones.forEach(z => {
    let list = z.querySelector('.ds-list');
    if (!list) {
      list = CW.el('div', 'ds-list');
      z.appendChild(list);
    }
    lists.set(z, list);
  });

  /* 头部状态与按钮 */
  const head = CW.el('div', 'ds-head');
  const status = CW.el('span', 'ds-status');
  const actions = CW.el('div', 'ds-actions');
  const checkBtn = CW.el('button', 'cw-btn', '检查答案');
  checkBtn.type = 'button';
  checkBtn.hidden = checkMode !== 'submit';
  const resetBtn = CW.el('button', 'cw-btn ghost', '重置');
  resetBtn.type = 'button';
  actions.append(checkBtn, resetBtn);
  head.append(status, actions);
  root.prepend(head);

  let selected = null;
  let dragging = null;

  function updateStatus() {
    const placed = items.filter(it => it.parentElement !== pool).length;
    const locked = items.filter(it => it.classList.contains('is-right')).length;
    if (checkMode === 'instant') {
      status.textContent = `已完成 ${locked} / ${items.length}`;
    } else {
      status.textContent = `已归类 ${placed} / ${items.length}`;
    }
  }

  function clearSelected() {
    if (selected) {
      selected.classList.remove('is-selected');
      selected = null;
    }
  }

  function placeItem(item, zone) {
    if (!item || item.classList.contains('is-right')) return;
    clearSelected();

    if (checkMode === 'instant') {
      const ok = item.dataset.group === zone.dataset.group;
      if (ok) {
        lists.get(zone).appendChild(item);
        item.classList.remove('is-wrong');
        item.classList.add('is-right');
        item.draggable = false;
        CW.play('ok');
        updateStatus();
        if (items.every(it => it.classList.contains('is-right'))) {
          status.textContent = '🎉 全部归类正确！';
          setTimeout(() => { CW.play('done'); CW.confetti(); }, 250);
        }
      } else {
        CW.play('no');
        CW.shake(zone);
        CW.shake(item);
      }
      return;
    }

    /* submit 模式：允许自由放入并支持改放 */
    lists.get(zone).appendChild(item);
    item.classList.remove('is-right', 'is-wrong');
    CW.play('pop');
    updateStatus();
  }

  /* 绑定卡片事件（点击选中 + 原生拖拽） */
  items.forEach(item => {
    item.type = 'button';
    item.draggable = true;

    item.addEventListener('click', e => {
      e.stopPropagation();
      if (item.classList.contains('is-right')) return;
      if (selected === item) {
        clearSelected();
        return;
      }
      clearSelected();
      selected = item;
      item.classList.add('is-selected');
      CW.play('pop');
    });

    item.addEventListener('dragstart', e => {
      if (item.classList.contains('is-right')) { e.preventDefault(); return; }
      dragging = item;
      clearSelected();
      item.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', item.textContent);
      }
    });

    item.addEventListener('dragend', () => {
      item.classList.remove('is-dragging');
      dragging = null;
      zones.forEach(z => z.classList.remove('is-over'));
      pool.classList.remove('is-over');
    });
  });

  /* 绑定目标区事件 */
  zones.forEach(zone => {
    zone.addEventListener('click', () => {
      if (selected) placeItem(selected, zone);
    });
    zone.addEventListener('dragover', e => {
      e.preventDefault();
      zone.classList.add('is-over');
    });
    zone.addEventListener('dragleave', () => {
      zone.classList.remove('is-over');
    });
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('is-over');
      if (dragging) placeItem(dragging, zone);
    });
  });

  /* 允许在 submit 模式下拖回/点回待选区 */
  pool.addEventListener('click', () => {
    if (checkMode === 'submit' && selected && selected.parentElement !== pool) {
      pool.appendChild(selected);
      selected.classList.remove('is-wrong', 'is-right');
      clearSelected();
      updateStatus();
    }
  });
  pool.addEventListener('dragover', e => {
    if (checkMode === 'submit') { e.preventDefault(); pool.classList.add('is-over'); }
  });
  pool.addEventListener('dragleave', () => pool.classList.remove('is-over'));
  pool.addEventListener('drop', e => {
    if (checkMode !== 'submit' || !dragging) return;
    e.preventDefault();
    pool.classList.remove('is-over');
    pool.appendChild(dragging);
    dragging.classList.remove('is-wrong', 'is-right');
    updateStatus();
  });

  /* submit 模式下检查答案 */
  checkBtn.addEventListener('click', () => {
    const unplaced = items.filter(it => it.parentElement === pool);
    if (unplaced.length) {
      CW.play('no');
      CW.shake(pool);
      status.textContent = `还有 ${unplaced.length} 项未归类`;
      return;
    }
    let rightCount = 0;
    items.forEach(it => {
      const z = it.closest('.ds-zone');
      const ok = z && z.dataset.group === it.dataset.group;
      it.classList.toggle('is-right', ok);
      it.classList.toggle('is-wrong', !ok);
      if (ok) { it.draggable = false; rightCount++; }
    });
    if (rightCount === items.length) {
      status.textContent = '🎉 全部归类正确！';
      CW.play('done');
      CW.confetti();
    } else {
      status.textContent = `答对 ${rightCount} / ${items.length}，红色卡片可点选或拖到正确分类`;
      CW.play('no');
    }
  });

  function reset() {
    clearSelected();
    const order = doShuffle ? CW.shuffle(items) : items;
    order.forEach(it => {
      it.classList.remove('is-right', 'is-wrong', 'is-selected', 'is-dragging');
      it.draggable = true;
      pool.appendChild(it);
    });
    updateStatus();
  }

  resetBtn.addEventListener('click', reset);
  CW.onReset(root, reset);
  reset();
});
