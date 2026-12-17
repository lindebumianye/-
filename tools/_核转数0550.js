// 原型 T 与图鉴转数 / 配方输出转数 的一致性体检
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const rt = rd('server/自创蛊_运行时.json');
const codex = rd('修订图鉴数据.json');
const P = rt.原型, F = rt.配方;
const items = codex.蛊虫 || codex;
const CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
const turnOf = s => { const m = String(s || '').match(/([一二三四五六七八九十]|\d+)\s*转/); if (!m) return null; const k = m[1]; return CN[k] || parseInt(k, 10) || null; };
const codexT = {};
(Array.isArray(items) ? items : Object.values(items)).forEach(x => {
  const n = x.名称 || x.name || x.n; if (!n) return;
  codexT[n] = turnOf(x.转数 || x['转'] || x['等级'] || x['阶段'] || '');
});

// 1) 原型 vs 图鉴
const diffs = [];
Object.keys(P).forEach(n => {
  const a = Number(P[n].T), b = codexT[n];
  if (b && a !== b) diffs.push({ 名称: n, 原型: a, 图鉴: b });
});
console.log('原型 ' + Object.keys(P).length + '，图鉴能对上转数 ' + Object.keys(codexT).filter(n => codexT[n]).length);
console.log('原型T ≠ 图鉴转数：' + diffs.length + ' 条');
diffs.slice(0, 40).forEach(d => console.log('  ' + d.名称 + ' 原型T' + d.原型 + ' 图鉴' + d.图鉴 + '转'));

// 2) 配方输出转数 vs 原型
const bad2 = [];
Object.keys(F).forEach(id => {
  const r = F[id], n = r['输出蛊虫'], tp = P[n];
  const rt2 = Number(r['输出转数']) || null;
  if (tp && rt2 && Number(tp.T) !== rt2) bad2.push(id + ' ' + n + ' 配方' + rt2 + '转 原型T' + tp.T);
});
console.log('\n配方输出转数 ≠ 原型T：' + bad2.length + ' 条');
bad2.slice(0, 40).forEach(x => console.log('  ' + x));

// 3) 配方名里的 Tn 与输出转数
const bad3 = [];
Object.keys(F).forEach(id => {
  const r = F[id], m = String(r['配方名'] || '').match(/^T(\d)/);
  if (m && Number(r['输出转数']) !== Number(m[1])) bad3.push(id + ' ' + r['配方名'] + ' 输出转数=' + r['输出转数']);
});
console.log('\n配方名 Tn ≠ 输出转数：' + bad3.length);
bad3.slice(0, 30).forEach(x => console.log('  ' + x));