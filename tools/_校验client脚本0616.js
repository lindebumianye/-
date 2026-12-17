// 0616h：把 client.html 里的内联 <script> 逐块做语法检查（vm.Script 编译），打印错误
const fs = require('fs'), vm = require('vm');
const file = process.argv[2];
const s = fs.readFileSync(file, 'utf8');
const re = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
let m, idx = 0, bad = 0, total = 0;
while ((m = re.exec(s))) {
  const attr = m[1] || '';
  if (/\bsrc\s*=/.test(attr)) continue;
  const code = m[2];
  if (!code.trim()) continue;
  total++;
  try { new vm.Script(code, { filename: 'inline_' + idx }); }
  catch (e) {
    bad++;
    console.log('  ✗ inline#' + idx + ' (' + attr.trim().slice(0, 40) + ') len=' + code.length + ' → ' + e.message);
  }
  idx++;
}
console.log(file + '  内联脚本 ' + total + ' 块，语法错误 ' + bad + ' 块');