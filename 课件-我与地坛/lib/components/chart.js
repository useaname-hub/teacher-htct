/* =========================================================
   组件：chart 动态图表（柱状图 bar / 饼状图 pie / 折线图 line）
   纯 SVG 实现，进入页面时自动播放生长/展开动画，支持点击高亮交互
   用法：
   <div class="cw-chart" data-component="chart" data-type="bar" data-unit="%">
     <div class="ch-item" data-label="蛋白质" data-value="50" data-desc="说明文字（可选）"></div>
     <div class="ch-item" data-label="脂质" data-value="20"></div>
   </div>
   可选属性（写在 .cw-chart 上）：
     data-type="bar|pie|line"   图表类型，默认 bar
     data-unit="%"              数值单位
     data-title="图表标题"       图表内部副标题
     data-donut="off"           pie 模式下默认环形图，写 off 则为实心饼图
   ========================================================= */
CW.init('chart', root => {
  const type = root.dataset.type || 'bar';
  const unit = root.dataset.unit || '';
  const items = Array.from(root.querySelectorAll(':scope > .ch-item')).map(el => ({
    label: el.dataset.label || '',
    value: Number(el.dataset.value) || 0,
    desc: el.dataset.desc || '',
    color: el.dataset.color || '',
  }));
  if (!items.length) return;
  root.innerHTML = '';

  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  };

  /* 调色板：优先取主题色，再配和谐辅助色 */
  const css = getComputedStyle(document.documentElement);
  const cPri = css.getPropertyValue('--c-primary').trim() || '#3F8F5B';
  const cAcc = css.getPropertyValue('--c-accent').trim() || '#E8A23A';
  const palette = [cPri, cAcc, '#4B9CD3', '#8B6BB1', '#E06C75', '#2AB09C', '#D19A66'];
  items.forEach((it, i) => { if (!it.color) it.color = palette[i % palette.length]; });

  /* 布局结构 */
  if (root.dataset.title) {
    const h = CW.el('div', 'ch-title');
    h.textContent = root.dataset.title;
    root.appendChild(h);
  }
  const main = CW.el('div', `ch-main ch-${type}`);
  const stage = CW.el('div', 'ch-stage');
  const side = CW.el('div', 'ch-side');
  const detail = CW.el('div', 'ch-detail', '<p class="ch-hint">点击图表中的任意一项，查看详细说明</p>');
  main.append(stage, side);
  root.append(main, detail);

  let activeIdx = -1;
  const legendBtns = [];
  const shapeNodes = [];

  function select(idx) {
    activeIdx = idx;
    shapeNodes.forEach((n, i) => n.classList.toggle('is-active', i === idx));
    legendBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    const it = items[idx];
    const total = items.reduce((s, x) => s + x.value, 0) || 1;
    const pct = (it.value / total * 100).toFixed(1).replace(/\.0$/, '');
    const pctStr = (type === 'pie' && unit !== '%') ? `（占 ${pct}%）` : '';
    detail.innerHTML = '';
    const b = CW.el('strong', ''); b.textContent = `${it.label}：${it.value}${unit}${pctStr}`;
    const p = CW.el('span', ''); p.textContent = it.desc ? `　—　${it.desc}` : '';
    detail.append(b, p);
    CW.play('pop');
  }

  /* ---------- 1. 柱状图 ---------- */
  function buildBar() {
    side.hidden = true;
    const W = 1200, H = 520, padL = 90, padR = 40, padT = 60, padB = 80;
    const chartW = W - padL - padR, chartH = H - padT - padB;
    const maxV = Math.max(...items.map(x => x.value), 1) * 1.15;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg' });

    /* 参考横线 */
    for (let k = 0; k <= 4; k++) {
      const y = padT + chartH * (1 - k / 4);
      svg.appendChild(svgEl('line', { x1: padL, y1: y, x2: W - padR, y2: y, class: 'ch-grid' }));
      const tv = Math.round(maxV * k / 4);
      const t = svgEl('text', { x: padL - 16, y: y + 8, 'text-anchor': 'end', class: 'ch-axis-txt' });
      t.textContent = tv;
      svg.appendChild(t);
    }

    const slot = chartW / items.length;
    const bw = Math.min(110, slot * 0.52);

    items.forEach((it, i) => {
      const g = svgEl('g', { class: 'ch-bar-g' });
      const x = padL + slot * i + (slot - bw) / 2;
      const h = (it.value / maxV) * chartH;
      const y = padT + chartH - h;

      const rect = svgEl('rect', {
        x, y: padT + chartH, width: bw, height: 0, rx: 12,
        fill: it.color, class: 'ch-bar',
      });
      rect.dataset.ty = y;
      rect.dataset.th = h;

      const valTxt = svgEl('text', { x: x + bw / 2, y: y - 16, 'text-anchor': 'middle', class: 'ch-val' });
      valTxt.textContent = `0${unit}`;
      valTxt.dataset.target = it.value;

      const lblTxt = svgEl('text', { x: x + bw / 2, y: H - 24, 'text-anchor': 'middle', class: 'ch-lbl' });
      lblTxt.textContent = it.label;

      g.append(rect, valTxt, lblTxt);
      g.addEventListener('click', () => select(i));
      svg.appendChild(g);
      shapeNodes.push(g);
    });
    stage.appendChild(svg);
  }

  function animateBar() {
    const bars = stage.querySelectorAll('.ch-bar');
    const vals = stage.querySelectorAll('.ch-val');
    bars.forEach((r, i) => {
      r.style.transition = 'none';
      r.setAttribute('y', r.parentNode.parentNode.querySelector('.ch-grid').getAttribute('y1'));
      r.setAttribute('height', 0);
      vals[i].style.opacity = '0';
    });
    void stage.offsetWidth;
    const baseLineY = 520 - 80;
    bars.forEach((r, i) => {
      const ty = Number(r.dataset.ty), th = Number(r.dataset.th);
      setTimeout(() => {
        r.style.transition = 'y .7s cubic-bezier(.22,1,.36,1), height .7s cubic-bezier(.22,1,.36,1)';
        r.setAttribute('y', ty);
        r.setAttribute('height', th);
        vals[i].style.transition = 'opacity .4s ease .35s';
        vals[i].style.opacity = '1';
        countUp(vals[i], Number(vals[i].dataset.target), 700);
      }, i * 110);
    });
  }

  function countUp(el, target, dur) {
    const t0 = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - t0) / dur);
      const val = target * (1 - Math.pow(1 - p, 3));
      el.textContent = (Number.isInteger(target) ? Math.round(val) : val.toFixed(1)) + unit;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- 2. 饼状图 / 环形图 ---------- */
  function buildPie() {
    const S = 520, cx = 260, cy = 260, R = 200;
    const isDonut = root.dataset.donut !== 'off';
    const rIn = isDonut ? 110 : 0;
    const svg = svgEl('svg', { viewBox: `0 0 ${S} ${S}`, class: 'ch-svg' });
    const total = items.reduce((s, x) => s + x.value, 0) || 1;

    let acc = -Math.PI / 2;
    items.forEach((it, i) => {
      const ang = (it.value / total) * Math.PI * 2;
      const mid = acc + ang / 2;
      const x1 = cx + R * Math.cos(acc), y1 = cy + R * Math.sin(acc);
      const x2 = cx + R * Math.cos(acc + ang), y2 = cy + R * Math.sin(acc + ang);
      const large = ang > Math.PI ? 1 : 0;

      let d;
      if (rIn > 0) {
        const ix1 = cx + rIn * Math.cos(acc + ang), iy1 = cy + rIn * Math.sin(acc + ang);
        const ix2 = cx + rIn * Math.cos(acc), iy2 = cy + rIn * Math.sin(acc);
        d = `M ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${rIn} ${rIn} 0 ${large} 0 ${ix2} ${iy2} Z`;
      } else {
        d = `M ${cx} ${cy} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`;
      }

      const path = svgEl('path', {
        d, fill: it.color, class: 'ch-slice',
        style: `--ox:${Math.cos(mid) * 16}px; --oy:${Math.sin(mid) * 16}px; transition-delay:${i * 80}ms`,
      });
      path.addEventListener('click', () => select(i));
      svg.appendChild(path);
      shapeNodes.push(path);

      /* 图例按钮 */
      const pct = (it.value / total * 100).toFixed(1).replace(/\.0$/, '');
      const btn = CW.el('button', 'ch-legend-btn');
      btn.type = 'button';
      const rightTxt = unit === '%' ? `${it.value}%` : `${it.value}${unit} (${pct}%)`;
      btn.innerHTML = `<i style="background:${it.color}"></i><span></span><b>${rightTxt}</b>`;
      btn.querySelector('span').textContent = it.label;
      btn.addEventListener('click', () => select(i));
      side.appendChild(btn);
      legendBtns.push(btn);

      acc += ang;
    });

    if (isDonut) {
      const c = svgEl('text', { x: cx, y: cy + 12, 'text-anchor': 'middle', class: 'ch-center-txt' });
      c.textContent = `${total}${unit}`;
      svg.appendChild(c);
    }
    stage.appendChild(svg);
  }

  function animatePie() {
    stage.classList.remove('is-go');
    void stage.offsetWidth;
    stage.classList.add('is-go');
  }

  /* ---------- 3. 折线图 ---------- */
  function buildLine() {
    side.hidden = true;
    const W = 1200, H = 520, padL = 90, padR = 60, padT = 60, padB = 80;
    const chartW = W - padL - padR, chartH = H - padT - padB;
    const maxV = Math.max(...items.map(x => x.value), 1) * 1.15;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch-svg' });

    for (let k = 0; k <= 4; k++) {
      const y = padT + chartH * (1 - k / 4);
      svg.appendChild(svgEl('line', { x1: padL, y1: y, x2: W - padR, y2: y, class: 'ch-grid' }));
      const t = svgEl('text', { x: padL - 16, y: y + 8, 'text-anchor': 'end', class: 'ch-axis-txt' });
      t.textContent = Math.round(maxV * k / 4);
      svg.appendChild(t);
    }

    const stepX = items.length > 1 ? chartW / (items.length - 1) : 0;
    const pts = items.map((it, i) => ({
      x: padL + (items.length > 1 ? stepX * i : chartW / 2),
      y: padT + chartH - (it.value / maxV) * chartH,
    }));

    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const path = svgEl('path', { d, fill: 'none', stroke: cPri, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'ch-line-path' });
    svg.appendChild(path);

    pts.forEach((p, i) => {
      const g = svgEl('g', { class: 'ch-pt-g' });
      const dot = svgEl('circle', { cx: p.x, cy: p.y, r: 14, fill: '#fff', stroke: cPri, 'stroke-width': 6, class: 'ch-pt' });
      const val = svgEl('text', { x: p.x, y: p.y - 24, 'text-anchor': 'middle', class: 'ch-val' });
      val.textContent = `${items[i].value}${unit}`;
      const lbl = svgEl('text', { x: p.x, y: H - 24, 'text-anchor': 'middle', class: 'ch-lbl' });
      lbl.textContent = items[i].label;
      g.append(dot, val, lbl);
      g.addEventListener('click', () => select(i));
      svg.appendChild(g);
      shapeNodes.push(g);
    });
    stage.appendChild(svg);
    const len = path.getTotalLength ? path.getTotalLength() : 1600;
    path.style.setProperty('--len', len);
  }

  function animateLine() {
    stage.classList.remove('is-go');
    void stage.offsetWidth;
    stage.classList.add('is-go');
  }

  if (type === 'pie') buildPie();
  else if (type === 'line') buildLine();
  else buildBar();

  function playAnim() {
    if (type === 'pie') animatePie();
    else if (type === 'line') animateLine();
    else animateBar();
  }

  CW.onEnter(root, playAnim);
  CW.onReset(root, () => {
    activeIdx = -1;
    shapeNodes.forEach(n => n.classList.remove('is-active'));
    legendBtns.forEach(b => b.classList.remove('is-active'));
    detail.innerHTML = '<p class="ch-hint">点击图表中的任意一项，查看详细说明</p>';
    playAnim();
  });
  setTimeout(playAnim, 80);
});
