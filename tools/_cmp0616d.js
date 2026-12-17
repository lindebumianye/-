// 0616d：规范化 EOL 后比较 本地 A 与 备份 B 的关键函数
const fs = require('fs');
const norm = s => s.replace(/\r\n/g, '\n');
const A = norm(fs.readFileSync('E:/安卓工程/server/index.js', 'utf8'));
const B = norm(fs.readFileSync('E:/安卓工程/_定版备份_v0.5.58_20261216/server_index.js', 'utf8'));
console.log('CRLF in A raw?', /\r\n/.test(fs.readFileSync('E:/安卓工程/server/index.js', 'utf8')), ' in B?', /\r\n/.test(fs.readFileSync('E:/安卓工程/_定版备份_v0.5.58_20261216/server_index.js', 'utf8')));
console.log('CRLF in local client?', /\r\n/.test(fs.readFileSync('E:/安卓工程/server/client.html', 'utf8')), ' in online-pushed client?', /\r\n/.test(fs.readFileSync('E:/安卓工程/_本轮修正_20261216/推/client.html', 'utf8')));
function seg(s, startMark, endMark) {
  const i = s.indexOf(startMark); if (i < 0) return null;
  const j = s.indexOf(endMark, i + startMark.length); if (j < 0) return null;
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
  if (a === b) { console.log(n, 'SAME len=' + a.length); continue; }
  let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++;
  console.log(n, 'DIFF A=' + a.length + ' B=' + b.length, 'first@' + k);
  console.log('   A: ' + JSON.stringify(a.slice(Math.max(0, k - 40), k + 160)));
  console.log('   B: ' + JSON.stringify(b.slice(Math.max(0, k - 40), k + 160)));
}