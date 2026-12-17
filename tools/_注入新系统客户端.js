/* 把 tools/新系统客户端块.js 幂等注入 server/client.html（</body> 之前）
 * 用法：node tools\_注入新系统客户端.js [目标html]
 * 只改 server/client.html；app/src/main/assets/client.html 发版时才替换（本轮禁动）
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const target = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'server', 'client.html');
const block = fs.readFileSync(path.join(__dirname, '新系统客户端块.js'), 'utf8');
let s = fs.readFileSync(target, 'utf8');
const S = '/* === QM_NEW_SYS_JS_START ===', E = '/* === QM_NEW_SYS_JS_END === */';
const i = s.indexOf(S), j = s.indexOf(E);
if (i >= 0 && j >= 0 && j > i) {
  s = s.slice(0, i) + block + s.slice(j + E.length);
  console.log('已替换旧块 @', i);
} else {
  const k = s.lastIndexOf('</body>');
  if (k < 0) { console.log('找不到 </body>'); process.exit(1); }
  s = s.slice(0, k) + '\n<script id="qm-new-sys">\n' + block + '\n</script>\n' + s.slice(k);
  console.log('已注入新块 @', k);
}
fs.writeFileSync(target, s, 'utf8');
console.log('目标:', target, '大小', s.length);
/* 自检：语法用 new Function 不可行（含浏览器 API），至少检查标记与括号计数 */
const bi = s.indexOf(S), bj = s.indexOf(E);
const seg = s.slice(bi, bj);
let a = 0, b = 0; for (const ch of seg) { if (ch === '{') a++; else if (ch === '}') b++; }
console.log('块内 {} 计数', a, b, a === b ? 'OK' : 'MISMATCH');