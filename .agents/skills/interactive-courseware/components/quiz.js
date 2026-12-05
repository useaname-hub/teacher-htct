/* =========================================================
   组件：quiz 选择题（单选 / 多选 / 判断）
   即时反馈 + 解析；可连续多题
   用法：
   <div class="cw-quiz" data-component="quiz">
     <div class="q" data-answer="B">
       <p class="q-stem">植物细胞中，控制物质进出的结构是？</p>
       <ol class="q-options">
         <li>细胞壁</li><li>细胞膜</li><li>细胞核</li><li>液泡</li>
       </ol>
       <p class="q-explain">细胞膜具有选择透过性……</p>   （可选）
     </div>
     <div class="q" data-answer="A,C"> …… </div>          多选：答案用逗号分隔
     <div class="q" data-answer="B"> ……<ol class="q-options"><li>正确</li><li>错误</li></ol></div>  判断题
   </div>
   可选属性：
     .cw-quiz  data-retry="off"   单选答错后不能再选（默认可以重选，直到选对）
     .cw-quiz  data-stepper="off" 默认 → / 翻页笔：未作答时揭晓答案，已作答时进入下一题，最后一题后翻页
     .q        data-cols="1|2"    选项列数，默认：选项都很短时 2 列，否则 1 列
   ========================================================= */
CW.init('quiz', root => {
  const qs = Array.from(root.querySelectorAll(':scope > .q'));
  if (!qs.length) return;
  const L = 'ABCDEFGH';
  const retry = root.dataset.retry !== 'off';

  /* 头部：题号 + 进度点 */
  const head = CW.el('div', 'qz-head');
  head.innerHTML = `<span class="qz-no"></span><span class="qz-dots">${qs.map(() => '<i></i>').join('')}</span>`;
  root.prepend(head);
  const dots = Array.from(head.querySelectorAll('.qz-dots i'));
  if (qs.length === 1) head.querySelector('.qz-dots').hidden = true;

  /* 底部：按钮 */
  const foot = CW.el('div', 'qz-foot');
  const submitBtn = CW.el('button', 'cw-btn', '提交答案'); submitBtn.type = 'button';
  const nextBtn = CW.el('button', 'cw-btn', '下一题 →'); nextBtn.type = 'button';
  foot.append(submitBtn, nextBtn);
  root.appendChild(foot);

  const state = qs.map(q => {
    const ans = (q.dataset.answer || '').toUpperCase().split(/[,，\s]+/).filter(Boolean)
      .map(a => L.indexOf(a)).filter(i => i >= 0);
    const opts = Array.from(q.querySelectorAll('.q-options > li'));
    const multi = ans.length > 1 || q.dataset.multi !== undefined;
    const short = opts.every(o => o.textContent.trim().length <= 10);
    q.classList.add(`cols-${q.dataset.cols || (short && opts.length > 2 ? 2 : 1)}`);
    if (multi) {
      const tag = CW.el('span', 'qz-multi', '多选');
      const stem = q.querySelector('.q-stem');
      if (stem) stem.prepend(tag);
    }
    opts.forEach((o, i) => {
      const inner = o.innerHTML;
      o.innerHTML = `<b class="qz-letter">${L[i]}</b><span class="qz-text">${inner}</span><span class="qz-mark"></span>`;
      o.tabIndex = 0;
      o.addEventListener('click', () => choose(qs.indexOf(q), i));
    });
    return { q, ans, opts, multi, done: false, picked: new Set() };
  });

  let cur = 0;
  function show(i) {
    cur = i;
    qs.forEach((q, j) => q.classList.toggle('is-active', j === i));
    head.querySelector('.qz-no').textContent = qs.length > 1 ? `第 ${i + 1} / ${qs.length} 题` : '课堂检测';
    dots.forEach((d, j) => d.classList.toggle('is-current', j === i));
    refreshFoot();
  }
  function refreshFoot() {
    const s = state[cur];
    submitBtn.hidden = !(s.multi && !s.done);
    nextBtn.hidden = !(s.done && cur < qs.length - 1);
  }

  function choose(qi, oi) {
    const s = state[qi];
    if (s.done) return;
    const o = s.opts[oi];
    if (s.multi) { o.classList.toggle('is-picked'); s.picked.has(oi) ? s.picked.delete(oi) : s.picked.add(oi); return; }
    if (o.classList.contains('is-wrong')) return;
    if (s.ans.includes(oi)) {
      o.classList.add('is-right'); CW.play('ok'); finish(qi, true);
    } else {
      o.classList.add('is-wrong'); CW.play('no'); CW.shake(o);
      if (!retry) { finish(qi, false); }
    }
  }
  function submit() {
    const s = state[cur];
    if (s.done || !s.picked.size) { if (!s.picked.size) CW.shake(submitBtn); return; }
    const right = s.ans.length === s.picked.size && s.ans.every(a => s.picked.has(a));
    s.opts.forEach((o, i) => {
      const inAns = s.ans.includes(i), picked = s.picked.has(i);
      if (inAns && picked) o.classList.add('is-right');
      else if (!inAns && picked) o.classList.add('is-wrong');
      else if (inAns && !picked) o.classList.add('is-missed');
    });
    CW.play(right ? 'ok' : 'no');
    finish(cur, right);
  }
  function reveal() {
    const s = state[cur];
    s.opts.forEach((o, i) => { if (s.ans.includes(i)) o.classList.add(s.picked.has(i) || !s.multi ? 'is-right' : 'is-missed'); });
    finish(cur, false, true);
  }
  function finish(qi, right, revealed) {
    const s = state[qi];
    s.done = true;
    s.q.classList.add('is-done');
    s.opts.forEach((o, i) => { if (s.ans.includes(i) && !o.classList.contains('is-missed')) o.classList.add('is-right'); });
    dots[qi].classList.add(right ? 'is-right' : 'is-wrong');
    refreshFoot();
    if (qi === qs.length - 1 && state.every(x => x.done)) {
      setTimeout(() => { CW.play('done'); if (state.length > 1 || right) CW.confetti(); }, revealed ? 0 : 450);
    }
  }
  function reset() {
    state.forEach(s => {
      s.done = false; s.picked.clear(); s.q.classList.remove('is-done');
      s.opts.forEach(o => o.classList.remove('is-right', 'is-wrong', 'is-missed', 'is-picked'));
    });
    dots.forEach(d => d.classList.remove('is-right', 'is-wrong'));
    show(0);
  }

  submitBtn.addEventListener('click', submit);
  nextBtn.addEventListener('click', () => show(cur + 1));
  show(0);

  CW.stepper(root, {
    next() {
      const s = state[cur];
      if (!s.done) { if (s.multi && s.picked.size) submit(); else reveal(); return true; }
      if (cur < qs.length - 1) { show(cur + 1); return true; }
      return false;
    },
    prev() { if (cur > 0) { show(cur - 1); return true; } return false; },
  }, true);
  CW.onReset(root, reset);
});
