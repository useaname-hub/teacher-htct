# 交互组件库（P0）

所有组件依赖 `engine/engine.css`、`engine/engine.js` 以及 `components/common.css`、`components/common.js`。

引入顺序（已包含在 `new_project.py` 复制的 `lib/` 中）：
```html
<!-- <head> 内 -->
<link rel="stylesheet" href="lib/engine.css">
<link rel="stylesheet" href="lib/theme.css">
<link rel="stylesheet" href="lib/components/common.css">
<link rel="stylesheet" href="lib/components/<组件名>.css">

<!-- </body> 前 -->
<script src="lib/engine.js"></script>
<script src="lib/components/common.js"></script>
<script src="lib/components/<组件名>.js"></script>
```

---

## 组件清单

| 组件 | 文件名 | 适用场景 | 翻页笔默认行为 |
|---|---|---|---|
| **逐块揭示** | `reveal` | 导入悬念、遮罩猜图 | 需加 `data-stepper` 才逐块揭开 |
| **热区标注** | `hotspot` | 结构图认识（探索）/ 找一找检测 | 探索模式需加 `data-stepper` |
| **步骤动画** | `steps` | 过程、时间轴、实验步骤 | 默认接管（`data-stepper="off"` 关闭） |
| **选择题** | `quiz` | 单选、多选、判断即时检测 | 默认接管（`data-stepper="off"` 关闭） |
| **拖拽分类** | `drag-sort` | 概念对比、归类（支持拖拽+点选） | 不接管（直接点击/拖拽操作） |
| **课本翻页** | `book` | 重点概念、科学史故事（3D 翻页） | 默认接管（`data-stepper="off"` 关闭） |
| **动态图表** | `chart` | 数据呈现（柱状图/饼图/折线图） | 不接管（点击数据项高亮说明） |
| **双图对比** | `compare` | 简图 vs 实物图、实验前后对比 | 不接管（左右拖动滑块对比） |
| **翻转对比卡** | `flipcard` | 易混概念对比、名词释义 | 需加 `data-stepper` 才依次翻开 |
| **排序题** | `sort` | 过程顺序、时间轴排列检测 | 不接管（点击两项交换或拖拽） |
| **参数滑块** | `slider-sim` | 变量关系模拟、动态数值演示 | 不接管（拖动滑块实时响应） |
| **课堂小工具** | `tools` | 倒计时器 `timer` / 随机点名 `picker` | 不接管（点击按钮控制） |

> 公共快捷键：`R` 键可重置当前页的交互状态（所有组件均已接入 `CW.onReset`）。如需关闭提示音效，在 `<body>` 上加 `data-sound="off"`。

---

## 1. `reveal` 逐块揭示

```html
<div class="cw-reveal" data-component="reveal" data-grid="3x4" data-stepper style="height:640px">
  <img src="assets/mystery.png" alt="神秘图片">
</div>
```
- `data-grid`：网格行列数，如 `"2x3"`、`"3x4"`（默认 `3x4`）
- `data-labels`：色块文字，逗号分隔；填 `"none"` 则不显示文字；不填默认显示数字序号
- `data-order="random"`：按翻页笔逐块揭开时随机顺序
- `data-stepper`：加上后，→ / 翻页笔先逐块揭开再翻页

---

## 2. `hotspot` 热区标注

```html
<div class="cw-hotspot" data-component="hotspot" data-mode="explore">
  <div class="hs-stage">
    <img src="assets/plant-cell.png" alt="植物细胞">
    <button class="hs-point" style="left:32%; top:40%"
            data-title="细胞核" data-desc="含有遗传物质，控制细胞的生命活动"></button>
  </div>
</div>
```
- `data-mode`：`explore`（探索模式，默认）| `find`（找一找模式：依次提问，点对得分）
- `data-numbers="off"`：圆点不显示序号
- `data-panel="none"`：不显示右侧说明栏，改为圆点旁气泡（仅探索模式）
- `data-stepper`：加上后，探索模式支持用翻页笔依次打开圆点
- **坐标定位技巧**：预览时按住 `Shift` 点击图片任意位置，会自动复制 `left:xx%; top:xx%`。

---

## 3. `steps` 步骤动画

```html
<div class="cw-steps" data-component="steps" data-autoplay="3000">
  <div class="step" data-label="步骤一">……任意内容……</div>
  <div class="step" data-label="步骤二">……任意内容……</div>
</div>
```
- `data-nav="top|bottom"`：时间轴位置，默认 `top`
- `data-autoplay="3000"`：显示"▶ 播放"按钮，自动播放间隔（毫秒）
- `data-stepper="off"`：关闭翻页笔逐步推进（默认开启）

---

## 4. `quiz` 选择题 / 判断题

```html
<div class="cw-quiz" data-component="quiz">
  <div class="q" data-answer="B">
    <p class="q-stem">植物细胞中，控制物质进出的结构是？</p>
    <ol class="q-options">
      <li>细胞壁</li><li>细胞膜</li><li>细胞核</li><li>液泡</li>
    </ol>
    <p class="q-explain">细胞膜紧贴细胞壁内侧，能够控制物质的进出。</p>
  </div>
</div>
```
- 多选：`data-answer="A,C"`，出现"提交答案"按钮
- 判断：选项写 `<li>正确</li><li>错误</li>` 即可
- `data-retry="off"`：单选答错后不允许重选（默认允许重选直到选对）
- `.q` 上可加 `data-cols="1|2"` 强制选项列数

---

## 5. `drag-sort` 拖拽分类

```html
<div class="cw-drag-sort" data-component="drag-sort">
  <div class="ds-pool">
    <button class="ds-item" data-group="plant">细胞壁</button>
    <button class="ds-item" data-group="both">细胞核</button>
  </div>
  <div class="ds-zones">
    <div class="ds-zone" data-group="plant"><h3>植物细胞特有</h3></div>
    <div class="ds-zone" data-group="both"><h3>动植物细胞共有</h3></div>
  </div>
</div>
```
- 同时支持鼠标拖拽与"点击卡片 → 点击目标框"点选归类
- `data-check="instant|submit"`：`instant` 放入即校验（默认）；`submit` 全部放完后点按钮统一检查
- `data-shuffle="off"`：不打乱待选卡片顺序

---

## 6. `book` 课本翻页

```html
<div class="cw-book" data-component="book" data-bg="assets/book.jpg">
  <div class="bk-page"><h3>第一页</h3><p>内容……</p></div>
  <div class="bk-page"><h3>第二页</h3><p>内容……</p></div>
  <div class="bk-page"><h3>第三页</h3><p>内容……</p></div>
  <div class="bk-page"><h3>第四页</h3><p>内容……</p></div>
</div>
```
- 进场自动播放“从远到近、从侧面旋转到正面”的 3D 动效，随后自动配对书页进行 3D 翻页。
- `data-bg`（可选）：传入真实摊开书本图片路径作为基底；未传时使用默认精装书框。

---

## 7. `chart` 动态图表

```html
<div class="cw-chart" data-component="chart" data-type="bar" data-unit="%" data-title="标题">
  <div class="ch-item" data-label="蛋白质" data-value="50" data-desc="生命活动的主要承担者"></div>
  <div class="ch-item" data-label="脂质" data-value="15"></div>
</div>
```
- `data-type`：`bar`（柱状图，默认）| `pie`（环形/饼状图）| `line`（折线图）
- `data-donut="off"`：`pie` 模式下默认环形图，写 `off` 为实心饼图
- 进入页面自动播放生长/展开动画，点击任意柱条、扇区或数据点可高亮并显示 `data-desc` 说明。

---

## 8. `compare` 双图对比滑块

```html
<div class="cw-compare" data-component="compare" data-left="课本简图" data-right="显微实拍" style="height:680px">
  <img src="assets/diagram.png" alt="左图">
  <img src="assets/real.png" alt="右图">
</div>
```
- `data-start="50"`：初始分割线位置（0–100，默认 50）

---

## 9. `flipcard` 翻转对比卡

```html
<div class="cw-flipcards" data-component="flipcard" data-cols="3">
  <div class="fc-card">
    <div class="fc-front"><h3>线粒体</h3><p>点击查看功能</p></div>
    <div class="fc-back"><h3>动力车间</h3><p>进行呼吸作用，提供能量</p></div>
  </div>
</div>
```

---

## 10. `sort` 排序题

```html
<div class="cw-sort" data-component="sort" data-explain="口诀：擦、滴、撕、展、盖、染">
  <div class="sr-item">擦拭玻片</div>
  <div class="sr-item">滴加清水</div>
  <div class="sr-item">撕取表皮</div>
</div>
```
- HTML 中按**正确顺序**书写，页面加载时会自动打乱。

---

## 11. `slider-sim` 参数滑块模拟

```html
<div class="cw-slider-sim" data-component="slider-sim"
     data-label="光照强度" data-min="0" data-max="100" data-val="40" data-unit="%"
     data-states="0-20:光照过弱|21-75:光照充足|76-100:过强气孔关闭">
  <div class="ss-stage">
    <div class="ss-meter"><i></i></div>
    <p class="ss-readout">当前数值：<b data-bind="v">40</b>%</p>
  </div>
</div>
```

---

## 12. `tools` 课堂小工具

```html
<!-- 倒计时器 -->
<div class="cw-tools" data-component="tools" data-type="timer" data-seconds="180"></div>

<!-- 随机点名 -->
<div class="cw-tools" data-component="tools" data-type="picker" data-names="张三,李四,王五"></div>
```
