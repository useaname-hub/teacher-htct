/* =========================================================
   组件：flipcard 翻转对比卡
   点击卡片 3D 翻转查看背面解释/对比；适合易混概念、正反对比、名词释义
   用法：
   <div class="cw-flipcards" data-component="flipcard">
     <div class="fc-card">
       <div class="fc-front"><h3>线粒体</h3><p>点击查看功能</p></div>
       <div class="fc-back"><h3>动力车间</h3><p>进行呼吸作用，为生命活动提供能量</p></div>
     </div>
   </div>
   可选属性（写在 .cw-flipcards 上）：
     data-cols="2|3|4"   列数（默认按卡片数量自动排版，2/3/4 列）
     data-stepper        开启后，→ / 翻页笔 依次翻开未翻过的卡片
   ========================================================= */
CW.init('flipcard', root => {
  const cards = Array.from(root.querySelectorAll(':scope > .fc-card'));
  if (!cards.length) return;
  const cols = Number(root.dataset.cols) || (cards.length <= 2 ? 2 : cards.length === 4 ? 2 : 3);
  root.style.setProperty('--fc-cols', cols);

  cards.forEach(c => {
    const f = c.querySelector('.fc-front'), b = c.querySelector('.fc-back');
    if (!f || !b) return;
    const inner = CW.el('div', 'fc-inner');
    inner.append(f, b);
    c.appendChild(inner);
    c.tabIndex = 0;
    c.addEventListener('click', () => {
      c.classList.toggle('is-flipped');
      CW.play('pop');
    });
  });

  function reset() {
    cards.forEach(c => c.classList.remove('is-flipped'));
  }

  CW.stepper(root, {
    next() {
      const nextCard = cards.find(c => !c.classList.contains('is-flipped'));
      if (!nextCard) return false;
      nextCard.classList.add('is-flipped');
      CW.play('pop');
      return true;
    },
    prev() { return false; },
  }, false);
  CW.onReset(root, reset);
});
