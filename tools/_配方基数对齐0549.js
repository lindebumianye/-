// v0.5.49：固定配方基数对齐
// 思路：目标蛊的 F/M/R/S 与主元素按「配方投料算出来的向量」定档，让配方天然对上六维；
//      再按转数给成功率（1~2 转 95% / 3 转 93% / 4 转 91% / 5 转 90%），并挂 基数校验。
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');

const rt = rd('server/自创蛊_运行时.json');
const M = rt.材料, P = rt.原型, F = rt.配方;
const pool = Object.assign({}, M, P);
const RATE = { 1: 0.95, 2: 0.95, 3: 0.93, 4: 0.91, 5: 0.90 };
const r1 = x => Math.round(Number(x) * 10) / 10;

function itemsOf(r) {
  const items = [];
  let bad = false;
  (r['输入蛊虫解析'] || []).forEach(x => { if (x['泛称']) bad = true; items.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); });
  (r['输入材料'] || []).forEach(n => items.push({ 名称: n, 数量: 1 }));
  (r['输入类别'] || []).forEach(cc => {
    const cand = Object.keys(M).filter(n => M[n][cc['类别']] === true);
    bad = true; // 类别投料不做六维对齐（九眼酒虫这类本来就是杂投）
    if (cand.length) items.push({ 名称: cand[0], 数量: parseInt(cc['数量'] || 1, 10) });
  });
  items.forEach(it => { if (!M[it['名称']] && !P[it['名称']]) bad = true; });
  return { items, bad };
}
function effOf(items, tp) {
  const V = A.calcPoolVector(items, pool, {});
  if (!V) return null;
  const gate = A.elementGate(V, tp, {});
  const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
  return { V, gate, raw, eff: A.effectiveMatch(raw, gate, {}) };
}

const order = Object.keys(F).sort((a, b) => (Number(F[a]['输出转数']) || 1) - (Number(F[b]['输出转数']) || 1));
const log = [];
let aligned = 0, skipped = 0;
order.forEach(id => {
  const r = F[id];
  const tname = r['输出蛊虫'], tp = P[tname];
  const tier = Math.max(1, Math.min(5, Number(r['输出转数']) || 1));
  if (!tp) { skipped++; return; }
  if (/舍利/.test(tname) || /仙蛊/.test(tname) || /伪蛊/.test(tname) || tp['可产出'] === false) { skipped++; return; }
  const { items, bad } = itemsOf(r);
  if (!items.length) { skipped++; return; }
  if (bad) { skipped++; return; }
  const before = effOf(items, tp);
  if (!before || !before.gate['通过']) { skipped++; return; }
  if (Math.abs(Number(before.V.T) - Number(tp.T)) > 1.8) { skipped++; return; } // 投料层级与目标差太多（如 T7 料炼 4 转蛊），不硬对
  // 目标蛊按投料定档（先算一遍，达不到 0.85 就不落地）
  const V = before.V;
  const bak = { F: tp.F, M: tp.M, R: tp.R, S: tp.S, 主: tp['主元素'], 值: tp['主元素值'], 需: (tp['必需元素'] || []).slice(), 数: tp['元素需求数'] };
  tp.F = r1(V.F); tp.M = r1(V.M); tp.R = r1(V.R); tp.S = r1(V.S);
  tp['主元素'] = V['主元素']; tp['主元素值'] = r1(V['主元素值']);
  const need = (tp['必需元素'] || []).slice();
  if (need.indexOf(V['主元素']) < 0) need.push(V['主元素']);
  tp['必需元素'] = need.filter(e => e && e !== '通用');
  if (!tp['元素需求数'] || tp['元素需求数'] < tp['必需元素'].length) tp['元素需求数'] = tp['必需元素'].length;
  const after = effOf(items, tp);
  if (!after || after.eff < 0.85) {
    tp.F = bak.F; tp.M = bak.M; tp.R = bak.R; tp.S = bak.S;
    tp['主元素'] = bak.主; tp['主元素值'] = bak.值; tp['必需元素'] = bak.需; tp['元素需求数'] = bak.数;
    skipped++; return;
  }
  tp['基数依据'] = 'v0.5.49 按固定配方投料定档（配方：' + (r['配方名'] || id) + '）';
  r['成功率'] = RATE[tier];
  r['基数校验'] = { 阈值: 0.85, 加成: 0, 粗配系数: 0.6, 口径: '精配≥0.85 走基准成功率；0.70~0.85 打九折；<0.70 打六折' };
  aligned++;
  log.push({ id, 名: r['配方名'], 目标: tname, 转: tier, 前: before ? Math.round(before.eff * 1000) / 1000 : null, 后: after ? Math.round(after.eff * 1000) / 1000 : null, 率: r['成功率'], 投料: items.map(i => i['名称'] + '×' + i['数量']).join('＋') });
});

fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(rt, null, 2), 'utf8');
console.log('对齐 ' + aligned + ' 条，跳过 ' + skipped + ' 条');
log.sort((a, b) => b.后 - a.后).forEach(x => console.log(x.id + ' ' + x.名 + ' → ' + x.目标 + '（' + x.转 + '转）匹配 ' + x.前 + '→' + x.后 + ' 成功率 ' + x.率 + '｜' + x.投料));
const okCount = log.filter(x => x.后 >= 0.85).length;
console.log('\n匹配 ≥0.85：' + okCount + '/' + log.length);
fs.writeFileSync(W + 'tools/_配方基数对齐0549.json', JSON.stringify(log, null, 1), 'utf8');
