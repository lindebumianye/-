/* 重写材料来源文案：把 材料总表 的 转数/品相/来源 写进 engine.js 的 2W 生成块 + 材料获取方式.json
 * 用法：node tools\_重写材料来源.js [--write]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));

const MAT = rd('材料总表.json').材料;
const GRADE_WORD = { 1: '一转', 2: '二转', 3: '三转', 4: '四转', 5: '五转' };

function srcText(m) {
  const head = '【' + (GRADE_WORD[m.转数] || m.转数 + '转') + '·' + (m.品相 || '凡') + '】';
  const parts = [];
  (m.来源 || []).slice(0, 3).forEach(s => {
    if (s.点位 && s.怪) parts.push(s.点位 + '·' + s.怪 + (s.怪级 ? '（' + s.怪级 : '') + (s.概率 ? ' · ' + Math.round(s.概率 * 100) + '%）' : (s.怪级 ? '）' : '')));
    else if (s.点位) parts.push(s.点位 + (s.类型 === '五转深处' ? '（五转深处产出' + (s.概率 ? ' · ' + Math.round(s.概率 * 100) + '%' : '') + '）' : '（采集）'));
    else if (s.怪) parts.push('野怪掉落：' + s.怪);
  });
  if ((m.来源 || []).length > 3) parts.push('等 ' + m.来源.length + ' 处');
  if (m.商铺 && m.商铺.常驻) parts.push('商铺常驻 · 买价 ' + m.商铺.买价 + ' 元石');
  if (!parts.length) parts.push(m.来源状态 === '占位名·不入掉落' ? '占位材料（不入通用掉落池）' : '未知');
  return head + parts.join('；');
}

const map = {};
Object.values(MAT).forEach(m => { map[m.名称] = srcText(m); });

/* ---- 1) 重写 engine.js 的 2W 块 ---- */
const engPath = path.join(ROOT, 'engine.js');
let eng = fs.readFileSync(engPath, 'utf8');
const begin = eng.indexOf('/* === 2W_BEGIN');
const matAt = eng.indexOf('const MAT_SOURCES', begin);
const endAt = eng.indexOf('};', matAt);
if (begin < 0 || matAt < 0 || endAt < 0) {
  console.error('找不到 2W 块，终止'); process.exit(1);
}
const oldBlock = eng.slice(matAt, endAt + 2);
const json = JSON.stringify(map);
const newBlock = 'const MAT_SOURCES = ' + json + ';';
console.log('2W 块：' + oldBlock.length + ' → ' + newBlock.length + ' 字节，条目 ' + Object.keys(map).length);

/* 校验：新块能被 eval 成对象 */
let parsed = null;
try { parsed = eval('(' + json + ')'); } catch (e) { console.error('新 JSON 解析失败', e.message); process.exit(1); }
if (!parsed || Object.keys(parsed).length !== Object.keys(map).length) { console.error('条目数不一致'); process.exit(1); }

const out = eng.slice(0, matAt) + newBlock + eng.slice(endAt + 2);

/* ---- 2) 重写 材料获取方式.json ---- */
const srcDoc = rd('材料获取方式.json');
const known = Object.keys(map).length;
const unknown = Object.values(map).filter(v => /未知$/.test(v) || v.includes('；未知')).length;
const newSrc = {
  版本: '3a',
  说明: '材料详情弹窗「获取方式」唯一数据源；由 材料总表 生成，前缀为「转数·品相」。',
  统计: { 材料数: known, 有获取方式: known - unknown, 未知: unknown, 键数: known },
  获取方式: map
};
console.log('材料获取方式：' + Object.keys(srcDoc.获取方式).length + ' → ' + known + ' 条，未知 ' + unknown);

if (WRITE) {
  fs.writeFileSync(engPath, out, 'utf8');
  fs.writeFileSync(path.join(ROOT, '材料获取方式.json'), JSON.stringify(newSrc, null, 2) + '\n', 'utf8');
  console.log('已写盘：engine.js / 材料获取方式.json');
  console.log('样例：', Object.entries(map).slice(0, 3).map(([k, v]) => k + ' = ' + v).join(' | '));
} else {
  console.log('（未写盘，加 --write 落盘）');
  console.log('样例：', Object.entries(map).slice(0, 3).map(([k, v]) => k + ' = ' + v).join(' | '));
}