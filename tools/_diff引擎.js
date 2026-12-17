// 逐行 diff：线上 v0.5.33 engine vs 本机 engine，列出所有差异块的上下文
const fs = require('fs');
const A = fs.readFileSync('E:/安卓工程/tools/_rollback/engine.live.js', 'utf8').split('\n');
const B = fs.readFileSync('E:/安卓工程/engine.js', 'utf8').split('\n');
// LCS 太大，改用简易窗口对齐：先找两边相同的行做锚点
let i = 0, j = 0, shown = 0;
const out = [];
while (i < A.length && j < B.length && shown < 30) {
  if (A[i] === B[j]) { i++; j++; continue; }
  // 找下一个对齐锚点（最多看 400 行）
  let found = false;
  for (let d = 1; d < 400 && !found; d++) {
    if (A[i + d] === B[j]) { out.push({ type: 'del', line: i + 1, text: A[i] }); i += d; found = true; }
    else if (B[j + d] === A[i]) { out.push({ type: 'add', line: j + 1, text: B[j] }); j += d; found = true; }
  }
  if (!found) { out.push({ type: 'del', line: i + 1, text: A[i] }); i++; }
  // 每个差异块只取前 3 行
  if (out.length && shown >= 30) break;
  if (out.length > shown) shown = out.length;
}
console.log('差异块（前 30 行）:');
for (const o of out.slice(0, 30)) {
  console.log((o.type === 'del' ? '- 线上 ' : '+ 本机 ') + 'L' + o.line + ': ' + o.text.trim().slice(0, 130));
}
console.log('\n剩余行数 线上 ' + (A.length - i) + ' / 本机 ' + (B.length - j) + '（对齐点之后）');