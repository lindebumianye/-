const fs = require('fs');
const PL = JSON.parse(fs.readFileSync('E:/安卓工程/tools/_引擎PLACES.json', 'utf8'));
const T = JSON.parse(fs.readFileSync('E:/安卓工程/历练点怪物表.json', 'utf8'));
const mapped = new Set((T.地点映射 || []).map(m => m.地图地点));
const names = Object.keys(PL);
console.log('引擎地点数', names.length, '| 已映射', mapped.size);
console.log('未挂怪表地点字段:', JSON.stringify(T['地图未挂怪表的地点']).slice(0, 800));
console.log('\n=== 未映射的地点 ===');
const rows = [];
for (const n of names) {
  const o = PL[n];
  const yg = o.遇怪 || {};
  const st = String(yg.状态 || '');
  const mons = String(yg.怪物 || '');
  const gap = /待配|未挂|暂无|空/.test(st + mons);
  if (!mapped.has(n)) rows.push([n, o.类别 || '', o.可进入, st.slice(0, 26), mons.slice(0, 30), gap ? '★' : '']);
}
rows.sort((a, b) => (b[5] ? 1 : 0) - (a[5] ? 1 : 0));
for (const r of rows) console.log(r.join(' | '));
console.log('\n未映射合计', rows.length, '其中标★', rows.filter(r => r[5]).length);