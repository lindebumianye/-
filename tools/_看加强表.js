const fs = require('fs');
const p = 'E:/安卓工程/蛊虫加强表.json';
const raw = fs.readFileSync(p, 'utf8');
const doc = JSON.parse(raw.replace(/^\uFEFF/, ''));
console.log('顶层键: ' + Object.keys(doc));
for (const k of Object.keys(doc)) {
  const v = doc[k];
  console.log('\n[' + k + '] ' + (Array.isArray(v) ? '数组 ' + v.length + ' 条' : typeof v));
}
// 找蛊的那层
const box = doc['蛊虫'] || doc['加强'] || doc['表'] || null;
if (box) {
  const keys = Object.keys(box);
  console.log('\n共 ' + keys.length + ' 条，前 3 条：');
  for (const k of keys.slice(0, 3)) console.log(JSON.stringify({ [k]: box[k] }, null, 1).slice(0, 700));
}
console.log('\n--- 原文前 600 字符 ---');
console.log(raw.slice(0, 600));