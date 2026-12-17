const fs = require('fs');
const e = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const L = e.split('\n');
for (const [name, idx] of [['REFINE_RECIPES', 30474], ['MAT_DROPS', 30475], ['MAT_SOURCES', 30599]]) {
  const line = L[idx];
  const m = line.match(/^\s*const (\w+) = (.*);\s*$/);
  console.log('\n==', name, 'line', idx + 1, '匹配', !!m, m && m[1], 'len', line.length);
  if (!m) continue;
  const obj = JSON.parse(m[2]);
  console.log(' 往返一致:', JSON.stringify(obj) === m[2], 'keys', Object.keys(obj).length);
  if (name === 'REFINE_RECIPES') {
    console.log(' HL001:', JSON.stringify(obj.HL001));
    console.log(' HL134:', JSON.stringify(obj.HL134));
  }
  if (name === 'MAT_DROPS') {
    console.log(' 云狸:', JSON.stringify(obj['云狸']));
    console.log(' 首领·云狸王:', JSON.stringify(obj['首领·云狸王']));
  }
  if (name === 'MAT_SOURCES') {
    console.log(' 四味keys:', Object.keys(obj).filter(k => k.includes('四味美酒')));
  }
}
// 检查 engine 中是否还有其它地方硬编码四味美酒 / 四味酒虫配方
for (const n of ['四味酒虫', '风酒吼蛊', '酸甜苦辣']) {
  const hits = [];
  L.forEach((l, i) => { if (l.includes(n)) hits.push((i + 1) + ':' + l.slice(0, 120)); });
  console.log('\n' + n + ' 行数', hits.length, hits.slice(0, 12).join(' || '));
}