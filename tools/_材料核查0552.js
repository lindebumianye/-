// 材料无用性核查：来源 × 用途 × 转数 × 图鉴
const fs = require('fs');
const W = 'E:/安卓工程/';
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
const MATS = Object.keys(RT['材料']);
const MT = JSON.parse(fs.readFileSync(W + '历练点怪物表.json', 'utf8'));
const TBL = JSON.parse(fs.readFileSync(W + '材料总表.json', 'utf8'))['材料'];
const GUD = JSON.parse(fs.readFileSync(W + '材料图鉴.json', 'utf8'))['材料'];
const H = JSON.parse(fs.readFileSync(W + '材料获取方式.json', 'utf8'))['获取方式'];

/* 用途：固定配方材料 */
const usedInRecipe = {};
for (const id of Object.keys(RT['配方'])) {
  const r = RT['配方'][id];
  for (const m of (r['材料'] || [])) usedInRecipe[m] = (usedInRecipe[m] || []).concat(id);
}
/* 掉落：历练点怪物表所有 掉落 数组 */
const dropped = {};
for (const p of MT['历练点']) {
  for (const g of (p['普通怪'] || [])) for (const d of (g['掉落'] || [])) dropped[d] = (dropped[d] || []).concat(p['名称'] + '·' + g['名称']);
  if (p['首领']) for (const d of (p['首领']['掉落'] || [])) dropped[d] = (dropped[d] || []).concat(p['名称'] + '·' + p['首领']['名称']);
}
const rows = [];
for (const n of MATS) {
  const m = RT['材料'][n] || {};
  const t = TBL[n] || {};
  const shop = !!(t['商铺'] && t['商铺']['常驻']);
  const use = usedInRecipe[n] || null;
  const drop = dropped[n] || null;
  const gu = H[n] || '';
  let src = [];
  if (shop) src.push('商铺');
  if (drop) src.push('掉落');
  if (/采集|挖掘|拾取|垂钓/.test(gu)) src.push('采集');
  if (/任务|悬赏|奖励|宗门/.test(gu)) src.push('其他');
  rows.push({ n, T: m['T'] || t['转数'] || 0, src, use, drop, gu, 有图鉴: !!GUD[n] });
}
const dead = rows.filter(r => !r.src.length && !r.use);
const useNoSrc = rows.filter(r => r.use && !r.src.length);
const srcNoUse = rows.filter(r => r.src.length && !r.use);
const highT = rows.filter(r => r.T >= 6);
const noGud = rows.filter(r => !r['有图鉴']);
const unknownGet = rows.filter(r => !r.gu || r.gu.indexOf('未知') >= 0);
console.log('材料总数 ' + MATS.length);
console.log('死料（无来源且无配方用途）' + dead.length);
dead.slice(0, 60).forEach(r => console.log('  ✗ ' + r.n + ' T' + r.T + ' | ' + (r.gu || '无文案')));
console.log('有用途无来源 ' + useNoSrc.length);
useNoSrc.slice(0, 20).forEach(r => console.log('  ! ' + r.n + ' T' + r.T + ' 用于 ' + r.use.join(',')));
console.log('有来源无固定配方用途 ' + srcNoUse.length + '（可作自由炼制填料）');
console.log('六转及以上残留 ' + highT.length);
highT.forEach(r => console.log('  T' + r.T + ' ' + r.n));
console.log('图鉴缺条目 ' + noGud.length);
noGud.slice(0, 30).forEach(r => console.log('  ' + r.n));
console.log('获取文案缺失/未知 ' + unknownGet.length);
unknownGet.slice(0, 30).forEach(r => console.log('  ' + r.n + ' → ' + (r.gu || '空')));
/* 反向：配方引用但材料表没有 */
const miss = [];
for (const id of Object.keys(RT['配方'])) for (const m of (RT['配方'][id]['材料'] || [])) if (!RT['材料'][m]) miss.push(id + ':' + m);
console.log('配方引用但材料表缺失 ' + miss.length + (miss.length ? ' → ' + miss.join(' / ') : ''));
/* 报表落盘 */
const out = ['# 材料核查报告（v0.5.52）', '', '- 材料总数：' + MATS.length,
  '- 死料（无来源、无用途）：' + dead.length,
  '- 有用途无来源：' + useNoSrc.length,
  '- 有来源无固定配方用途：' + srcNoUse.length,
  '- 六转及以上残留：' + highT.length,
  '- 图鉴缺条目：' + noGud.length,
  '- 获取文案缺失/未知：' + unknownGet.length,
  '- 配方引用但材料表缺失：' + miss.length, ''];
out.push('## 死料明细');
dead.forEach(r => out.push('- ' + r.n + '（T' + r.T + '）' + (r.gu ? ' · 文案：' + r.gu : '')));
out.push('', '## 有用途无来源');
useNoSrc.forEach(r => out.push('- ' + r.n + '（T' + r.T + '）← ' + r.use.join('、')));
out.push('', '## 六转及以上');
highT.forEach(r => out.push('- ' + r.n + '（T' + r.T + '）'));
out.push('', '## 图鉴缺条目');
noGud.forEach(r => out.push('- ' + r.n));
fs.writeFileSync(W + '材料核查报告.md', out.join('\n') + '\n', 'utf8');
console.log('报告已写 材料核查报告.md');