// v0.5.44 规划：给「必需元素」补齐各档位材料（道痕阶梯），先只出计划不动数据
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const CRAFT = rd('server/自创蛊_运行时.json');
const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const MATS = CRAFT.材料, PROTOS = CRAFT.原型;
const normE = e => String(e == null ? '' : e).replace(/道$/, '');

// 1) 所有 1~5 转蛊用到的必需元素
const needElems = {};
CX.forEach(g => {
  const T = Number(g.转数) || 1; if (T > 5) return;
  const P = PROTOS[String(g.名称).trim()]; if (!P) return;
  (P['必需元素'] || []).map(normE).filter(e => e && e !== '通用').forEach(e => {
    needElems[e] = needElems[e] || { 蛊数: 0, 档位: {} };
    needElems[e].蛊数++; needElems[e].档位[T] = (needElems[e].档位[T] || 0) + 1;
  });
});

// 2) 每元素每档位现有材料（E≥3）
const inv = {};
Object.values(MATS).forEach(m => {
  const t = Number(m.T) || 1;
  Object.keys(m.E || {}).forEach(e => {
    if ((m.E[e] || 0) >= 3) { inv[e] = inv[e] || {}; (inv[e][t] = inv[e][t] || []).push(m.名称); }
  });
});

// 3) 缺口：档位 2~5 每档想要 ≥2 条（3 份同投也能过闸，但 2 条更稳）
const plan = [];
Object.keys(needElems).sort((a, b) => needElems[b].蛊数 - needElems[a].蛊数).forEach(e => {
  const have = inv[e] || {};
  const rows = [];
  for (let t = 2; t <= 5; t++) {
    const n = (have[t] || []).length;
    const want = needElems[e].档位[t] || 0;
    if (want > 0 && n < 2) rows.push(t + '转缺' + (2 - n) + '（需求蛊' + want + '只）');
  }
  if (rows.length) plan.push({ 元素: e, 现有: Object.keys(have).map(t => t + '转' + have[t].length).join('/'), 缺口: rows.join('，'), 底料: (have[Math.max(...Object.keys(have).map(Number))] || [])[0] || '' });
});
console.log('=== 需要补阶梯的元素（' + plan.length + ' 个） ===');
plan.forEach(p => console.log('  ' + p.元素 + '｜现有 ' + p.现有 + '｜' + p.缺口 + '｜底料 ' + p.底料));
const totalAdd = plan.reduce((s, p) => s + (p.缺口.match(/缺\d/g) || []).reduce((a, x) => a + Number(x.slice(1)), 0), 0);
console.log('\n预计新增材料条数：' + totalAdd);