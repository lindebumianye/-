// 0616b：比较 本地 server/index.js 与 备份 v0.5.58 server_index.js 的关键函数是否一致
const fs = require('fs');
const A = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const B = fs.readFileSync('E:/安卓工程/_定版备份_v0.5.58_20261216/server_index.js', 'utf8');
function seg(s, startMark, endMark) {
  const i = s.indexOf(startMark);
  if (i < 0) return null;
  const j = s.indexOf(endMark, i + startMark.length);
  if (j < 0) return null;
  return s.slice(i, j + endMark.length);
}
const parts = [
  ['settleRefining', 'function settleRefining(p) {', '\n}\n'],
  ['settleRefineJobs', 'function settleRefineJobs(p) {', '\n}\n'],
  ['craftPool', 'function craftPool(p) {', '\n}\n'],
  ['craftCheckItems', 'function craftCheckItems(p, items) {', '\n}\n'],
  ['craftDeduct', 'function craftDeduct(p, used) {', '\n}\n'],
  ['settleCraftJobs', 'function settleCraftJobs(p) {', '\n}\n'],
  ['gu_craft', "case 'gu_craft': {", "savePlayer(p); push(p); break;\n    }\n"],
  ['refine_start', "case 'refine_start': {", "push(p);\n      break;\n    }\n"],
  ['equip_set', "case 'equip_set': {", "savePlayer(p); push(p); break;\n    }\n"],
];
for (const [n, s, e] of parts) {
  const a = seg(A, s, e), b = seg(B, s, e);
  if (a === null || b === null) { console.log(n, 'MISSING', a === null ? 'A' : '', b === null ? 'B' : ''); continue; }
  console.log(n, a === b ? 'SAME len=' + a.length : 'DIFF  A=' + a.length + ' B=' + b.length);
  if (a !== b) {
    let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++;
    console.log('   first diff at', k, JSON.stringify(a.slice(k, k + 120)), ' ||| ', JSON.stringify(b.slice(k, k + 120)));
  }
}
console.log('sizes', A.length, B.length);