// v0.5.50 体检：把未对齐配方按「目标转数 / 是否有原型 / 缺什么材料」分组
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const mats = rt.材料, protos = rt.原型, R = rt.配方;
const c = {};

const rows = [];
const missMap = {};
Object.keys(R).forEach(id => {
  const r = R[id];
  const items = [], src = [];
  (r['输入蛊虫解析'] || []).forEach(x => { if (!x['泛称']) { items.push({ 名称: x.n, 数量: parseInt(x.q || 1, 10) }); src.push(x.n); } });
  (r['输入材料'] || []).forEach(n => { items.push({ 名称: n, 数量: 1 }); src.push(n); });
  (r['输入类别'] || []).forEach(cc => {
    const pool = Object.keys(mats).filter(n => mats[n][cc['类别']] === true);
    items.push({ 名称: pool[0], 数量: parseInt(cc['数量'] || 1, 10) });
  });
  const tp = protos[r['输出蛊虫']];
  const T = tp ? tp.T : (r['转数'] || null);
  const miss = [...new Set(items.filter(it => !mats[it['名称']] && !protos[it['名称']]).map(it => it['名称']))];
  let st = 'ok';
  if (!tp) st = '无原型';
  else if (miss.length) st = '缺料';
  else {
    const pool = Object.assign({}, mats, protos);
    const V = A.calcPoolVector(items, pool, c);
    if (!V) st = '不可计';
    else {
      const raw = 1 - A.vectorDistance(V, tp) / A.D_MAX;
      const eff = A.effectiveMatch(raw, A.elementGate(V, tp, c), c);
      st = eff >= 0.85 ? 'ok' : '低配';
      if (st === '低配') rows.push({ id, 名: r['配方名'], 目标: r['输出蛊虫'], T, 状态: st, 匹配: Math.round(eff * 1000) / 1000, 输入: items.map(i => i['名称'] + '×' + i['数量']).join('＋') });
    }
  }
  if (st !== 'ok' && st !== '低配') rows.push({ id, 名: r['配方名'], 目标: r['输出蛊虫'], T, 状态: st, 缺: miss, 输入: items.map(i => i['名称'] + '×' + i['数量']).join('＋'), 泛称: (r['输入蛊虫解析'] || []).filter(x => x['泛称']) });
  miss.forEach(n => { (missMap[n] = missMap[n] || []).push({ id, T, 目标: r['输出蛊虫'] }); });
});

const byT = {};
rows.forEach(r => { const k = (r.T || '?') + '|' + r.状态; byT[k] = (byT[k] || 0) + 1; });
console.log('== 未达 0.85 的配方 ' + rows.length + ' 条（按转数|状态） ==');
console.log(JSON.stringify(byT, null, 1));
const keep = rows.filter(r => r.T && r.T <= 5 && r.状态 !== '无原型');
console.log('\n== 本轮要补（T<=5 且有原型）' + keep.length + ' 条 ==');
keep.forEach(r => console.log(r.id + ' T' + r.T + ' ' + (r.状态 === '缺料' ? '缺:' + r.缺.join('/') : r.状态 + ' 匹配' + r.匹配) + ' | ' + r.名));
console.log('\n== 缺料清单（distinct） ==');
Object.keys(missMap).sort().forEach(n => {
  const L = missMap[n];
  const ts = [...new Set(L.map(x => x.T))].sort((a, b) => a - b);
  console.log(n + ' | T' + ts.join(',') + ' | ' + L.length + ' 处 | ' + [...new Set(L.map(x => x.目标))].slice(0, 4).join('、'));
});
fs.writeFileSync(W + 'tools/_未对齐0550.json', JSON.stringify({ rows, missMap }, null, 1), 'utf8');