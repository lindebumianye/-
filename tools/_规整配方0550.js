// v0.5.50 步骤1（修正版）：规整 145 条配方的输入为纯净名称数组
// 拆 ＋/、/／/，按「每个片段」解析 ×N，去 [新增] 标记、去 ??? 占位
// 同一名称在「输入蛊虫解析」和「输入材料」重复出现时只计一次
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const rt = rd('server/自创蛊_运行时.json');
const mats = rt.材料, protos = rt.原型, R = rt.配方;
const DRY = process.argv.includes('--dry');

const SEPS = /[＋+、，,／/]/;
const clean = s => String(s).replace(/\[新增\]|（新增）|\(新增\)/g, '').replace(/[（(]\s*[)）]/g, '').replace(/[×xX*]\s*\d+\s*$/, '').trim();
function parseList(str) {
  return String(str).split(SEPS).map(x => x.trim()).filter(Boolean).map(x => {
    const m = x.match(/[×xX*]\s*(\d+)\s*$/);
    return { n: clean(x), q: m ? parseInt(m[1], 10) : 1 };
  }).filter(x => x.n && !/^\?+$/.test(x.n));
}

const missing = {}, report = [];
let changed = 0;
Object.keys(R).forEach(id => {
  const r = R[id];
  const oMat = JSON.stringify(r['输入材料'] || []), oGu = JSON.stringify(r['输入蛊虫解析'] || []);

  const matMap = new Map();   // 材料（名称→数量）
  const guList = [];          // 蛊虫
  const addMat = (n, q) => matMap.set(n, (matMap.get(n) || 0) + q);

  // 1) 输入蛊虫解析
  (r['输入蛊虫解析'] || []).forEach(x => {
    const gq = parseInt(x.q || 1, 10);
    parseList(x.n).forEach((p, k) => {
      if (protos[p.n]) { guList.push({ n: p.n, q: p.q * gq, 泛称: !!x['泛称'] && parseList(x.n).length === 1, 转数原文: x['转数原文'] || '' }); return; }
      if (mats[p.n]) { addMat(p.n, p.q * gq); return; }          // 写错位置的已知材料
      if (/材料|若干|任意|同转/.test(p.n)) { guList.push({ n: p.n, q: p.q * gq, 泛称: true, 转数原文: x['转数原文'] || '' }); return; }
      if (/^[一二三四五六七八九十]转.*蛊$/.test(p.n) || /^(真元转换|血亲二人|同系|同类)/.test(p.n)) { guList.push({ n: p.n, q: p.q * gq, 泛称: true, 转数原文: x['转数原文'] || '' }); return; }
      guList.push({ n: p.n, q: p.q * gq, 泛称: false, 转数原文: x['转数原文'] || '' }); // 未知名字，留给缺料统计
    });
  });
  // 2) 输入材料（覆盖同名，不重复累加）
  (r['输入材料'] || []).forEach(s => parseList(s).forEach(p => { if (!matMap.has(p.n)) addMat(p.n, p.q); }));

  // 3) 蛊虫去重
  const guMerged = [];
  guList.forEach(g => { const i = guMerged.findIndex(x => x.n === g.n && x.泛称 === g.泛称); if (i >= 0) guMerged[i].q += g.q; else guMerged.push(g); });

  const newMat = [...matMap.entries()].map(([n, q]) => q > 1 ? n + '×' + q : n);
  const newGu = guMerged.map(g => { const o = { n: g.n, q: g.q, 泛称: g.泛称 }; if (g['转数原文']) o['转数原文'] = g['转数原文']; return o; });

  const all = [...matMap.keys(), ...guMerged.filter(g => !g.泛称).map(g => g.n)];
  [...new Set(all.filter(n => !mats[n] && !protos[n]))].forEach(n => { (missing[n] = missing[n] || []).push({ id, 目标: r['输出蛊虫'] }); });

  if (JSON.stringify(newMat) !== oMat || JSON.stringify(newGu) !== oGu) {
    changed++; r['输入材料'] = newMat; r['输入蛊虫解析'] = newGu;
    report.push(id + ' ' + r['配方名'] + ' | 料:' + newMat.join(',') + ' | 蛊:' + newGu.map(g => g.n + '×' + g.q + (g.泛称 ? '(泛)' : '')).join(','));
  }
});

const T = n => protos[n] ? protos[n].T : '-';
console.log('规整改动 ' + changed + ' / ' + Object.keys(R).length);
console.log('\n== 真实缺料 ' + Object.keys(missing).length + ' 种 ==');
Object.keys(missing).sort().forEach(n => console.log(n + ' | ' + missing[n].map(x => x.id + '(' + x.目标 + ' T' + T(x.目标) + ')').join(' ')));
fs.writeFileSync(W + 'tools/_规整报告0550.txt', report.join('\n') + '\n\n缺料:\n' + Object.keys(missing).sort().map(n => n + ' -> ' + missing[n].map(x => x.id + ' ' + x.目标 + ' T' + T(x.目标)).join(' / ')).join('\n'), 'utf8');
if (!DRY) { fs.writeFileSync(W + 'server/自创蛊_运行时.json', JSON.stringify(rt, null, 1), 'utf8'); console.log('已写回'); } else console.log('[dry]');