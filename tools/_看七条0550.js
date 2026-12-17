// 看 7 条对不上的配方：投料元素构成 vs 目标
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const MT = rd('材料总表.json').材料;
const pool = Object.assign({}, rt.材料, rt.原型);
const elN = e => String(e || '').replace(/道$/, '');
['HL018', 'HL098', 'HL099', 'HL129', 'HL130', 'HL132', 'HL035'].forEach(id => {
  const r = rt.配方[id], tn = r['输出蛊虫'], tp = rt.原型[tn];
  const items = [];
  (r['输入蛊虫解析'] || []).forEach(x => items.push({ 名称: x.n, 数量: x.q || 1 }));
  (r['输入材料'] || []).forEach(n => { const m = String(n).match(/^(.*?)[×xX*](\d+)$/); items.push({ 名称: m ? m[1] : n, 数量: m ? +m[2] : 1 }); });
  const V = A.calcPoolVector(items, pool, {});
  const E = V.E || {};
  const top = Object.entries(E).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0] + x[1].toFixed(2)).join(' ');
  console.log('== ' + id + ' ' + tn + ' T' + tp.T + ' 主元素=' + tp['主元素'] + '(' + tp['主元素值'] + ') 必需=' + JSON.stringify(tp['必需元素']));
  console.log('   投料: ' + items.map(i => i.名称 + '×' + i.数量).join('＋'));
  console.log('   V: 主=' + V['主元素'] + V['主元素值'] + ' F' + V.F + ' M' + V.M + ' T' + V.T + ' R' + V.R + ' S' + V.S + ' | E: ' + top);
  const gap = (tp['必需元素'] || []).map(e => elN(e)).filter(e => (E[e] || 0) < 2);
  console.log('   缺(绝对2.0): ' + (gap.join('/') || '无'));
  // 该元素可用的 T≤目标T 材料
  const cands = Object.values(MT).filter(m => elN(m['主元素']) === elN(tp['主元素']) && Number(m['转数']) <= Number(tp.T) && m['可作材料'] !== false)
    .sort((a, b) => ((b.E || {})[elN(b['主元素'])] || 0) - ((a.E || {})[elN(a['主元素'])] || 0)).slice(0, 4);
  console.log('   可补同元素料: ' + cands.map(m => m.名称 + '(T' + m['转数'] + '/' + (m.E || {})[elN(m['主元素'])] + '/w' + Math.round(Number(m['转数']) * (1 + Number(m.R) * 0.2) * 10) / 10 + ')').join('、'));
});