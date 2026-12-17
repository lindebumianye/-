const fs = require('fs');
const T = JSON.parse(fs.readFileSync('E:/安卓工程/机制折价表.json', 'utf8'));
const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
const rows = [['机制（匹配）', '对象', '按', '折价比', '依据']];
for (const r of T['折价']) {
  const m = r.match;
  const name = m.name ? m.name.join(' / ') : (m.stat ? m.stat.join(' / ') : '');
  rows.push([m.type + (name ? ' : ' + name : ''), m.name ? '状态名' : (m.stat ? '属性名' : '按类型'), r['按'], String(r['系数']), r['依据'] || '']);
}
rows.push([]);
rows.push(['预算档', '单体', '群体', '', '']);
for (const k of Object.keys(T['预算'])) {
  if (!/^\d+$/.test(k)) continue;
  rows.push([k + ' 转', String(T['预算'][k]['单体']), String(T['预算'][k]['群体']), '', '']);
}
rows.push([]);
rows.push(['公式', T.meta['公式'], '', '', '']);
rows.push(['伤害下限', String(T['伤害下限']), '伤害上限', String(T['伤害上限']), '']);
rows.push(['版本', T.meta['版本'], '', '', '']);
const csv = '\uFEFF' + rows.map(r => r.map(q).join(',')).join('\r\n') + '\r\n';
fs.writeFileSync('E:/安卓工程/机制折价表.csv', csv, 'utf8');
console.log('写出 机制折价表.csv · ' + rows.length + ' 行 · ' + Buffer.byteLength(csv) + ' 字节');