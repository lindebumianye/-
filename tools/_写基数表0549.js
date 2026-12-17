// v0.5.49：固定配方基数表（可核对）
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const M = rt.材料, P = rt.原型, R = rt.配方;
const pool = Object.assign({}, M, P);
const CN = ['', '一', '二', '三', '四', '五'];
const c = {}, rng = { random: () => 0.5 };

function itemsOf(r) {
  const items = [];
  let bad = '';
  (r['输入蛊虫解析'] || []).forEach(x => { if (x['泛称']) bad = '泛称蛊'; items.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(n => items.push({ 名称: n, 数量: 1 }));
  (r['输入类别'] || []).forEach(cc => {
    bad = '类别投料';
    const cand = Object.keys(M).filter(n => M[n][cc['类别']] === true);
    if (cand.length) items.push({ 名称: cand[0], 数量: parseInt(cc['数量'] || 1, 10) });
  });
  items.forEach(it => { if (!M[it['名称']] && !P[it['名称']]) bad = bad || ('缺料 ' + it['名称']); });
  return { items, bad };
}

const rows = [];
Object.keys(R).forEach(id => {
  const r = R[id], tp = P[r['输出蛊虫']];
  if (!tp) { rows.push({ id, 状态: '无原型' }); return; }
  const { items, bad } = itemsOf(r);
  const d = A.refineDecision(r, items, M, P, tp, c, rng);
  rows.push({ id, r, tp, items, bad, d, fit: d['基数契合'] ? d['基数契合']['匹配度'] : null });
});
const done = rows.filter(x => x.fit !== null && x.r && x.tp);
const L = [];
L.push('# 固定配方 · 基数六维表（v0.5.49）');
L.push('');
L.push('这一版起，固定配方不只是「凑齐材料」，还要**把投料的六维对得上目标蛊**：对上（≥0.85）走基准成功率，0.70~0.85 原值，低于 0.70 打六折。');
L.push('下面是把目标蛊的 F／M／R／S 按投料重定档之后，真正能跑到 90% 以上的那批。');
L.push('');
L.push('| 编号 | 配方 | 目标蛊 | 转 | 成功率 | 基数匹配 | 投料 |');
L.push('|---|---|---|---|---|---|---|');
done.sort((a, b) => b.r['输出转数'] - a.r['输出转数'] || b.fit - a.fit).forEach(x => {
  L.push('| ' + x.id + ' | ' + x.r['配方名'] + ' | ' + x.r['输出蛊虫'] + ' | ' + CN[x.r['输出转数'] || 1] + ' | ' +
    Math.round(x.d['成功率'] * 100) + '% | ' + x.fit + ' | ' + x.items.map(i => i['名称'] + '×' + i['数量']).join('＋') + ' |');
});
L.push('');
L.push('共 ' + done.length + ' 条进入「基数契合」口径，成功率区间 ' +
  Math.round(Math.min(...done.map(x => x.d['成功率'])) * 100) + '%~' +
  Math.round(Math.max(...done.map(x => x.d['成功率'])) * 100) + '%。');
L.push('');
const noT = rows.filter(x => x.状态 === '无原型').length;
const badList = rows.filter(x => x.bad && x.状态 !== '无原型');
const lowFit = rows.filter(x => x.fit === null && !x.bad && x.状态 !== '无原型');
L.push('## 还没进这一口径的');
L.push('');
L.push('- 目标蛊无原型：**' + noT + ' 条**（地藏花四步、定仙游、招灾蛊等，等原型补上再说）');
L.push('- 输入里有未登记材料／泛称／类别投料：**' + badList.length + ' 条**（例如第二空窍线的「人窍」「柳石黄三两」、天元宝莲的「天然元泉」）');
L.push('- 元素闸门过不了或投料层级差太多：**' + lowFit.length + ' 条**（多数是魂道／鬼火那条线和跳僵分支，缺对应元素料）');
L.push('');
L.push('## 六维表本身怎么改的');
L.push('');
L.push('拿「横冲蛊＋直撞蛊＋狼筋＋猿王臂骨＋龙爪 → 横冲直撞蛊」举例：投料加权算出来是 F 4.2 / M 3 / R 3.2 / S 2 / 主元素力道 5，就把横冲直撞蛊的六维定成这组数，配方天然对上，匹配 0.913，成功率 91%。');
L.push('这样做的好处是：以后谁改了材料六维，配方的匹配度会立刻掉下来、成功率自动打折，不会出现「配方写着 95% 但实际投料完全不对」的情况。');
L.push('');
L.push('## 兽王眼的流派');
L.push('');
const eyes = Object.keys(M).filter(n => M[n].兽王眼);
const byEl = {};
eyes.forEach(n => { const k = Object.keys(M[n].E || {})[0]; (byEl[k] = byEl[k] || []).push(n + '(' + CN[M[n].T] + ')'); });
Object.keys(byEl).sort().forEach(k => L.push('- **' + k + '**：' + byEl[k].join('、')));
L.push('');
L.push('九眼酒虫要的是「任意九颗兽王眼」，九只流派不同也能炼，所以它不做六维对齐，固定 90%。');
fs.writeFileSync(W + '固定配方基数表.md', L.join('\n'), 'utf8');
console.log('固定配方基数表.md：' + done.length + ' 条入表；未入表 ' + (noT ? ('无原型 ' + noT + '；') : '') + (badList.length ? ('输入不全 ' + badList.length + '；') : '') + (lowFit.length ? ('闸门/层级 ' + lowFit.length) : ''));
done.forEach(x => console.log('  ' + x.id + ' ' + x.r['输出蛊虫'] + ' 匹配' + x.fit + ' → ' + Math.round(x.d['成功率'] * 100) + '%'));
