import type { Key } from './en';

/**
 * Simplified Chinese. Terms follow glossary.zh.ts; `npm run review-sheet`
 * writes the bilingual sheet a reviewer corrects against.
 */
export const zh: Record<Key, string> = {
  // Engine header and footer
  'app.title': 'Ulam',
  'app.subtitle': 'OEIS 数列可视化工具',
  'app.tagline': '绘制一个整数数列，然后测量图中有多少来自数字本身，有多少来自绘制方式。',
  'app.skip': '跳到可视化区域',
  'nav.pages': '页面',
  'nav.examples': '实例分析',
  'nav.about': '关于',
  'attribution.before': '数列数据来自 ',
  'attribution.oeis': 'The On-Line Encyclopedia of Integer Sequences（整数数列线上大全）',
  'attribution.middle': '®，© OEIS Foundation Inc.，依 ',
  'attribution.after': ' 许可使用。',
  'footer.contact': '联系：{email}',

  // Visualizer picker and families
  'viz.picker': '可视化方法',
  'viz.family.grid': '网格',
  'viz.family.trajectory': '轨迹',
  'viz.family.stats': '统计',
  'viz.family.basic': '基础',
  'explain.whatIs': '什么是{name}视图？',

  // Style controls
  'style.toggle': '样式',
  'style.real': '真实',
  'style.null': '零模型',
  'style.linked': '样式：联动',
  'style.split': '样式：分开',
  'style.linkedTitle': '让零模型使用自己的线条与颜色设置',
  'style.splitTitle': '用与真实数列相同的设置绘制零模型',

  // Null model
  'null.title': '零模型',
  'null.whatIs': '什么是零模型？',
  'null.explain1': '任何数列的图像同时也是绘制方法的图像。零模型是对照组：同一个数列，刻意破坏掉其中一样东西。如果某个特征之后仍然存在，它就不依赖于被破坏的那样东西；如果消失了，它就依赖。',
  'null.explain2': '当前显示的是{surrogate}替代序列。{long}',
  'null.explain3': '一个替代序列只是一个样本，单次抽样在两个方向上都可能误导。“重新洗牌”再抽一个作为第二意见。“参数扫描”会跑几百个，并报告真实数列落在整个分布中的位置——这才是值得引用的数字。',
  'null.permutation.name': '置换',
  'null.difference.name': '差分',
  'null.matched.name': '匹配随机',

  // Pinned-term readouts
  'pin.term': '已固定 {term}',
  'pin.sameTerm': '同一项',
  'pin.indexForIndex': '同一下标',
  'pin.realToNull': '已固定 {term} - 零模型中的{other}在 n = {n}',
  'pin.nullToReal': '已固定 n = {n} - 真实数列中的{other}在 n = {m}',
  'pin.inNullSame': '已固定于{surr}零模型 n = {n} - 真实数列中的同一项：{here}',
  'pin.inNullIndex': '已固定于{surr}零模型 n = {n} - 真实数列中的同一下标：{here}',
  'pin.hereSame': '已固定 {here} - {surr}零模型中的同一项在 n = {n}',
  'pin.hereIndex': '已固定 {here} - {surr}零模型不保留各项，显示 n = {n}',

  // Export bar
  'export.copyCitation': '复制引用',
  'export.copyLink': '复制链接',
  'export.showNumbers': '显示数字',
  'export.hideNumbers': '隐藏数字',
  'export.markEnds': '标记首尾',
  'export.endsHide': '隐藏首尾标记',
  'export.endsShow': '给第一项画圈、把最后一项填实，以便看出图从哪里开始、到哪里结束',
  'export.svgSaved': '已保存 {mb} MB 的 SVG，共 {n} 个元素。',
  'export.svgSlow': '元素超过几十万个后编辑器会变慢——减少项数或调低 Mod b 可以得到更小的文件。',
  'export.citationCopied': '引用已复制。',
  'export.citationFailed': '无法复制引用。',
  'export.linkCopied': '链接已复制——它能原样重现当前视图。',
  'export.linkFailed': '无法复制链接。',
  'draw.label': '绘制数列',
  'draw.title': '取消勾选即可加载并分析大数列而不必付出渲染的代价。数字、导出、统计量和参数扫描照常可用。',

  // Zoom
  'zoom.who.both': '，两个面板',
  'zoom.who.real': '，真实面板',
  'zoom.who.null': '，零模型面板',
  'zoom.out': '缩小{who}',
  'zoom.in': '放大{who}',
  'zoom.reset': '重置',
  'zoom.resetAria': '重置缩放与平移{who}',
  'panel.real': '真实',
  'panel.null': '零模型',
  'view.linked': '平移/缩放：联动',
  'view.split': '平移/缩放：分开',
  'view.linkedTitle': '让零模型可以单独缩放和平移',
  'view.splitTitle': '两个面板一起缩放和平移',

  // Sweep
  'sweep.button': '参数扫描……',
  'sweep.noParams': '这个可视化方法没有可供参数扫描的数值参数。',

  // Notices, errors, canvas text
  'notice.loadFirst': '请先加载一个数列。',
  'notice.addressBar': '地址栏现已指向这个精确视图。收藏它以便回来，或使用“复制链接”。',
  'notice.minTerms': '{name}至少需要 {min} 项才有意义（当前已加载 {loaded} 项）。',
  'error.render': '渲染失败：{msg}',
  'error.ensemble': '样本集计算失败：{msg}',
  'canvas.empty': '加载一个数列开始——试试左侧的预设。',
  'canvas.drawingOff': '绘制已关闭。',
  'canvas.loadedNoDraw': '已加载 {n} 项。数字、导出、统计量和参数扫描照常可用。',
  'canvas.ensembleFailed': '样本集计算失败——将自动重试。',
  'canvas.computing': '正在计算 {n} 个替代序列的样本集……',
  'canvas.rendering': '渲染中……',
  'canvas.tickToDraw': '勾选下方栏中的“绘制数列”即可绘制。',
  'canvas.realOver': '{identity} - 真实叠加在{surrogate}零模型上',
  'canvas.grey': '（灰色）',
  'canvas.aria': '{identity}的{name}。{long}',

  // Identity lines
  'identity.terms': '{who} · {n} 项',
  'identity.labelled': '{role} - {identity}',
  'identity.null': '{surrogate}零模型',
  'seq.pasted': '粘贴的数列',

  // Load panel
  'panel.bfile.loadUpTo': '加载至多 {n} 项（b 文件）',
};
