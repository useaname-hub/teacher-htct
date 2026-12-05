/* =========================================================
   组件：slider-sim 参数滑块模拟
   拖动滑块调节变量，实时更新数值、分段结论，并向 .ss-stage 注入 CSS 变量
   --v (当前值) 和 --p (0~1 比例)，方便驱动图形大小/亮度/水位/速率等变化！
   用法：
   <div class="cw-slider-sim" data-component="slider-sim"
        data-label="光照强度" data-min="0" data-max="100" data-val="40" data-unit="%"
        data-states="0-20:光照过弱，光合速率极低|21-75:光照充足，光合作用旺盛|76-100:光照过强，气孔关闭速率下降">
     <div class="ss-stage">
       <!-- 任意图形，可用 calc(var(--p) * 100%) 等直接响应滑块 -->
       <div class="ss-meter"><i></i></div>
       <p class="ss-readout">当前速率：<b data-bind="v">40</b>%</p>
     </div>
   </div>
   ========================================================= */
CW.init('slider-sim', root => {
  const label = root.dataset.label || '参数';
  const min = Number(root.dataset.min ?? 0);
  const max = Number(root.dataset.max ?? 100);
  const step = Number(root.dataset.step ?? 1);
  const initVal = Number(root.dataset.val ?? Math.round((min + max) / 2));
  const unit = root.dataset.unit || '';

  /* 解析分段状态：min-max:文案|... */
  const states = (root.dataset.states || '').split('|').filter(Boolean).map(s => {
    const [range, text] = s.split(':');
    const [a, b] = range.split('-').map(Number);
    return { a, b, text };
  });

  const stage = root.querySelector('.ss-stage') || CW.el('div', 'ss-stage');
  if (!stage.parentElement) root.appendChild(stage);

  const ctrl = CW.el('div', 'ss-ctrl');
  ctrl.innerHTML = `
    <div class="ss-head">
      <span class="ss-lbl"></span>
      <strong class="ss-val"></strong>
    </div>
    <input class="ss-range" type="range" min="${min}" max="${max}" step="${step}" value="${initVal}">
    <div class="ss-ticks"><span>${min}${unit}</span><span>${max}${unit}</span></div>
    <div class="ss-state" ${states.length ? '' : 'hidden'}></div>
  `;
  ctrl.querySelector('.ss-lbl').textContent = label;
  const valEl = ctrl.querySelector('.ss-val');
  const range = ctrl.querySelector('.ss-range');
  const stateEl = ctrl.querySelector('.ss-state');
  root.appendChild(ctrl);

  function update(v) {
    v = Number(v);
    const p = max === min ? 0 : (v - min) / (max - min);
    valEl.textContent = `${v}${unit}`;
    root.style.setProperty('--v', v);
    root.style.setProperty('--p', p.toFixed(4));
    root.querySelectorAll('[data-bind="v"]').forEach(el => { el.textContent = v; });
    root.querySelectorAll('[data-bind="pct"]').forEach(el => { el.textContent = Math.round(p * 100); });
    if (states.length) {
      const hit = states.find(s => v >= s.a && v <= s.b);
      stateEl.textContent = hit ? hit.text : '';
    }
    root.dispatchEvent(new CustomEvent('sim:change', { detail: { value: v, ratio: p } }));
  }

  range.addEventListener('input', e => update(e.target.value));
  range.addEventListener('change', () => range.blur()); // 拖完自动失焦，避免影响翻页笔翻页
  CW.onReset(root, () => { range.value = initVal; update(initVal); });
  update(initVal);
});
